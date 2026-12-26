import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { UserAttributes } from '../models';
import userRepository from '../repositories/user.repository';
import { UserDto } from '../dto';
import { HttpError } from '../utils/httpError';
import { parseBoolean, parseId, requireString } from '../utils/validation';
import { DEFAULT_AVATAR } from '../utils/constants';
import fileService, { UploadInput } from './file.service';
import mailService from './mail.service';
import tokenService from './token.service';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface CurrentUser {
  id: number;
  email: string;
  role: string;
}

type UserInput = Record<string, unknown>;

export interface RegistrationInput {
  email: unknown;
  password: unknown;
  first_name: unknown;
  last_name: unknown;
  avatarFile?: UploadInput;
  baseUrl: string;
}

class UserService {
  private readonly rounds: number;

  constructor() {
    this.rounds = Number(process.env.BCRYPT_ROUNDS) || 10;
  }

  private validateEmail(value: unknown): string {
    const email = requireString(value, 'email').toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      throw new HttpError(400, 'Некорректный email');
    }
    return email;
  }

  private requirePassword(value: unknown, field = 'password'): string {
    const password = requireString(value, field);
    if (password.length < 6) {
      throw new HttpError(400, 'Пароль должен содержать минимум 6 символов');
    }
    return password;
  }

  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.rounds);
  }

  public async registration(input: RegistrationInput): Promise<{ token: string; user: UserDto }> {
    let pendingAvatar: string | null = null;

    try {
      const email = this.validateEmail(input.email);
      const password = this.requirePassword(input.password);
      const first_name = requireString(input.first_name, 'first_name');
      const last_name = requireString(input.last_name, 'last_name');

      const candidate = await userRepository.findByEmail(email);
      if (candidate) {
        throw new HttpError(409, 'Пользователь с таким email уже зарегистрирован');
      }

      if (input.avatarFile) {
        pendingAvatar = await fileService.saveImage(input.avatarFile, 'avatar');
      }

      const activationLink = crypto.randomUUID();
      const user = await userRepository.create({
        email,
        password: await this.hashPassword(password),
        first_name,
        last_name,
        avatar: pendingAvatar || DEFAULT_AVATAR,
        role: 'USER',
        activationLink,
        activated: false
      });
      pendingAvatar = null; // the file now belongs to the user

      const activationUrl = `${input.baseUrl}/api/users/activate/${activationLink}`;
      try {
        await mailService.sendActivationLink(user.email, activationUrl);
      } catch (mailError) {
        // Registration must not fail if the mail server is temporarily unavailable.
        console.error('Не удалось отправить письмо активации:', mailError);
      }

      return {
        token: tokenService.generateAccessToken(user),
        user: new UserDto(user)
      };
    } catch (error) {
      if (pendingAvatar) {
        fileService.removeFile(pendingAvatar);
      }
      throw error;
    }
  }

  public async login(input: UserInput): Promise<{ token: string; user: UserDto }> {
    const email = this.validateEmail(input.email);
    const password = requireString(input.password, 'password');

    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new HttpError(401, 'Пользователь с таким email не зарегистрирован!');
    }

    const isPasswordEquals = await bcrypt.compare(password, user.password);
    if (!isPasswordEquals) {
      throw new HttpError(401, 'Вы ввели неверный пароль');
    }

    if (!user.activated) {
      throw new HttpError(403, 'Аккаунт не активирован. Перейдите по ссылке из письма.');
    }

    return {
      token: tokenService.generateAccessToken(user),
      user: new UserDto(user)
    };
  }

  public async activate(link: string): Promise<UserDto> {
    const user = await userRepository.activateByLink(link);
    if (!user) {
      throw new HttpError(400, 'Некорректная ссылка активации');
    }
    return new UserDto(user);
  }

  public async forgotPassword(emailInput: unknown, baseUrl: string): Promise<string> {
    const email = this.validateEmail(emailInput);
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new HttpError(404, 'Пользователь с таким email не зарегистрирован');
    }

    const resetToken = tokenService.generateResetToken(user);
    await userRepository.updateResetToken(email, resetToken);

    const clientUrl = process.env.CLIENT_URL && process.env.CLIENT_URL.trim();
    const resetLink = clientUrl
      ? `${clientUrl.replace(/\/+$/, '')}/reset-password/${resetToken}`
      : `${baseUrl}/api/users/reset-password/${resetToken}`;

    try {
      await mailService.sendPasswordRecoveryLink(user.email, resetLink);
    } catch (mailError) {
      console.error('Не удалось отправить письмо восстановления пароля:', mailError);
    }

    return 'Ссылка для восстановления пароля отправлена на email';
  }

  public async resetPassword(token: string, passwordInput: unknown): Promise<string> {
    const password = this.requirePassword(passwordInput);

    let decodedId: number | null = null;
    try {
      const decoded = tokenService.verifyResetToken(token);
      decodedId = typeof decoded.id === 'number' ? decoded.id : Number(decoded.id);
      if (!Number.isInteger(decodedId) || decodedId <= 0) {
        decodedId = null;
      }
    } catch (verifyError) {
      throw new HttpError(400, 'Полученный токен не валиден или истёк');
    }

    const user = decodedId === null ? null : await userRepository.findById(decodedId);
    if (!user || !user.resetToken || user.resetToken !== token) {
      throw new HttpError(400, 'Полученный токен не валиден');
    }

    await userRepository.updatePasswordByResetToken(token, await this.hashPassword(password));
    return 'Пароль успешно изменён!';
  }

  public async getAll(): Promise<UserDto[]> {
    const users = await userRepository.findAll();
    return users.map((user) => new UserDto(user));
  }

  public async getById(idInput: unknown, currentUser: CurrentUser): Promise<UserDto> {
    const id = parseId(idInput);
    const user = id === null ? null : await userRepository.findByIdSafe(id);
    if (!user) {
      throw new HttpError(404, 'Пользователь не найден');
    }
    if (currentUser.role !== 'ADMIN' && currentUser.id !== user.id) {
      throw new HttpError(403, 'У Вас нет прав на просмотр этого пользователя');
    }
    return new UserDto(user);
  }

  /** Administrator creates a user directly (without e-mail activation by default). */
  public async createUser(input: UserInput): Promise<UserDto> {
    const email = this.validateEmail(input.email);
    const password = this.requirePassword(input.password);

    const candidate = await userRepository.findByEmail(email);
    if (candidate) {
      throw new HttpError(409, 'Пользователь с таким email уже зарегистрирован');
    }

    const user = await userRepository.create({
      email,
      password: await this.hashPassword(password),
      first_name: requireString(input.first_name, 'first_name'),
      last_name: requireString(input.last_name, 'last_name'),
      avatar: input.avatar === undefined ? DEFAULT_AVATAR : requireString(input.avatar, 'avatar'),
      role: input.role === undefined ? 'USER' : requireString(input.role, 'role'),
      activationLink: crypto.randomUUID(),
      activated: input.activated === undefined ? true : parseBoolean(input.activated, 'activated')
    });

    return new UserDto(user);
  }

  public async updateUser(
    idInput: unknown,
    input: UserInput,
    currentUser: CurrentUser
  ): Promise<UserDto> {
    const id = parseId(idInput);
    const user = id === null ? null : await userRepository.findById(id);
    if (!user) {
      throw new HttpError(404, 'Пользователь не найден');
    }

    const isAdmin = currentUser.role === 'ADMIN';
    if (!isAdmin && currentUser.id !== user.id) {
      throw new HttpError(403, 'Недостаточно прав для изменения этого пользователя');
    }

    const updates: Partial<UserAttributes> = {};

    if (input.email !== undefined) {
      updates.email = this.validateEmail(input.email);
    }
    if (input.password !== undefined) {
      updates.password = await this.hashPassword(this.requirePassword(input.password));
    }
    for (const field of ['first_name', 'last_name', 'avatar'] as const) {
      if (input[field] !== undefined) {
        updates[field] = requireString(input[field], field);
      }
    }

    if (input.role !== undefined || input.activated !== undefined) {
      if (!isAdmin) {
        throw new HttpError(403, 'Изменять роль и статус активации может только администратор');
      }
      if (input.role !== undefined) {
        updates.role = requireString(input.role, 'role');
      }
      if (input.activated !== undefined) {
        updates.activated = parseBoolean(input.activated, 'activated');
      }
    }

    if (Object.keys(updates).length === 0) {
      throw new HttpError(400, 'Нет полей для обновления');
    }

    const oldAvatar = user.avatar;
    const updated = await userRepository.updateById(user.id, updates);
    if (!updated) {
      throw new HttpError(404, 'Пользователь не найден');
    }

    if (updates.avatar !== undefined && updates.avatar !== oldAvatar) {
      fileService.removeFile(oldAvatar);
    }

    return new UserDto(updated);
  }

  public async deleteUser(idInput: unknown): Promise<void> {
    const id = parseId(idInput);
    const deleted = id === null ? null : await userRepository.deleteById(id);
    if (!deleted) {
      throw new HttpError(404, 'Пользователь не найден');
    }
    fileService.removeFile(deleted.avatar);
  }

  public async uploadAvatar(userId: number, file: UploadInput): Promise<UserDto> {
    if (!file) {
      throw new HttpError(400, 'Загрузите файл в поле avatar');
    }

    const user = await userRepository.findById(userId);
    if (!user) {
      throw new HttpError(404, 'Пользователь не найден');
    }

    let pendingAvatar: string | null = null;
    try {
      const oldAvatar = user.avatar;
      pendingAvatar = await fileService.saveImage(file, 'avatar');
      if (!pendingAvatar) {
        throw new HttpError(400, 'Загрузите файл в поле avatar');
      }

      const updated = await userRepository.updateById(userId, { avatar: pendingAvatar });
      pendingAvatar = null;

      if (!updated) {
        throw new HttpError(404, 'Пользователь не найден');
      }

      fileService.removeFile(oldAvatar);
      return new UserDto(updated);
    } catch (error) {
      if (pendingAvatar) {
        fileService.removeFile(pendingAvatar);
      }
      throw error;
    }
  }
}

export default new UserService();
