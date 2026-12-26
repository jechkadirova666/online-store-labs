const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { User } = require('../models');
const { HttpError } = require('../utils/httpError');
const { SAFE_USER_ATTRIBUTES } = require('../utils/constants');
const { requireString, parseBoolean, parseId } = require('../utils/validation');
const fileService = require('../services/fileService');
const mailService = require('../services/mailService');
const { signAccessToken, signResetToken, verifyResetToken } = require('../utils/tokens');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_ROUNDS = Number(process.env.BCRYPT_ROUNDS) || 10;
const DEFAULT_AVATAR = '/uploads/default-avatar.png';

function validateEmail(value) {
  const email = requireString(value, 'email').toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new HttpError(400, 'Некорректный email');
  }
  return email;
}

function requirePassword(value, field = 'password') {
  const password = requireString(value, field);
  if (password.length < 6) {
    throw new HttpError(400, 'Пароль должен содержать минимум 6 символов');
  }
  return password;
}

function getBaseUrl(req) {
  const configured = process.env.API_URL && process.env.API_URL.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return `${req.protocol}://${req.get('host')}`;
}

/** Removes secrets from a Sequelize user instance / plain object. */
function publicUser(user) {
  const plain = typeof user.get === 'function' ? user.get({ plain: true }) : { ...user };
  delete plain.password;
  delete plain.activationLink;
  delete plain.resetToken;
  return plain;
}

class UserController {
  // ==================== AUTHENTICATION ====================

  async registration(req, res, next) {
    let pendingAvatar = null;
    try {
      const body = req.body || {};
      const email = validateEmail(body.email);
      const password = requirePassword(body.password);
      const first_name = requireString(body.first_name, 'first_name');
      const last_name = requireString(body.last_name, 'last_name');

      const candidate = await User.findOne({ where: { email } });
      if (candidate) {
        throw new HttpError(409, 'Пользователь с таким email уже зарегистрирован');
      }

      const avatarFile = req.files && req.files.avatar;
      if (avatarFile) {
        pendingAvatar = await fileService.saveImage(avatarFile, 'avatar');
      }

      const activationLink = crypto.randomUUID();
      const user = await User.create({
        email,
        password: await bcrypt.hash(password, BCRYPT_ROUNDS),
        first_name,
        last_name,
        avatar: pendingAvatar || DEFAULT_AVATAR,
        role: 'USER',
        activationLink,
        activated: false
      });
      pendingAvatar = null; // the file now belongs to the user

      const activationUrl = `${getBaseUrl(req)}/api/users/activate/${activationLink}`;
      try {
        await mailService.sendActivationLink(user.email, activationUrl);
      } catch (mailError) {
        // Registration must not fail if the mail server is temporarily unavailable.
        console.error('Не удалось отправить письмо активации:', mailError);
      }

      return res.status(201).json({
        token: signAccessToken(user),
        user: publicUser(user)
      });
    } catch (error) {
      if (pendingAvatar) {
        fileService.removeFile(pendingAvatar);
      }
      return next(error);
    }
  }

  async login(req, res, next) {
    try {
      const body = req.body || {};
      const email = validateEmail(body.email);
      const password = requireString(body.password, 'password');

      const user = await User.findOne({ where: { email } });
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

      return res.json({
        token: signAccessToken(user),
        user: publicUser(user)
      });
    } catch (error) {
      return next(error);
    }
  }

  async activate(req, res, next) {
    try {
      const link = req.params.link;
      const user = await User.findOne({ where: { activationLink: link } });
      if (!user) {
        throw new HttpError(400, 'Некорректная ссылка активации');
      }

      if (!user.activated) {
        user.activated = true;
        await user.save();
      }

      return res.json(publicUser(user));
    } catch (error) {
      return next(error);
    }
  }

  async forgotPassword(req, res, next) {
    try {
      const email = validateEmail((req.body || {}).email);
      const user = await User.findOne({ where: { email } });
      if (!user) {
        throw new HttpError(404, 'Пользователь с таким email не зарегистрирован');
      }

      const resetToken = signResetToken(user);
      user.resetToken = resetToken;
      await user.save();

      const clientUrl = process.env.CLIENT_URL && process.env.CLIENT_URL.trim();
      const resetLink = clientUrl
        ? `${clientUrl.replace(/\/+$/, '')}/reset-password/${resetToken}`
        : `${getBaseUrl(req)}/api/users/reset-password/${resetToken}`;

      try {
        await mailService.sendPasswordRecoveryLink(user.email, resetLink);
      } catch (mailError) {
        console.error('Не удалось отправить письмо восстановления пароля:', mailError);
      }

      return res.json({ message: 'Ссылка для восстановления пароля отправлена на email' });
    } catch (error) {
      return next(error);
    }
  }

  async resetPassword(req, res, next) {
    try {
      const { token } = req.params;
      const password = requirePassword((req.body || {}).password);

      let decoded;
      try {
        decoded = verifyResetToken(token);
      } catch (verifyError) {
        throw new HttpError(400, 'Полученный токен не валиден или истёк');
      }

      const user = decoded && typeof decoded === 'object' ? await User.findByPk(decoded.id) : null;
      if (!user || !user.resetToken || user.resetToken !== token) {
        throw new HttpError(400, 'Полученный токен не валиден');
      }

      user.password = await bcrypt.hash(password, BCRYPT_ROUNDS);
      user.resetToken = null;
      await user.save();

      return res.json({ message: 'Пароль успешно изменён!' });
    } catch (error) {
      return next(error);
    }
  }

  async check(req, res) {
    return res.json({ message: 'All correct!', user: req.user });
  }

  // ==================== AVATAR UPLOAD ====================

  async uploadAvatar(req, res, next) {
    let pendingAvatar = null;
    try {
      const avatarFile = req.files && req.files.avatar;
      if (!avatarFile) {
        throw new HttpError(400, 'Загрузите файл в поле avatar');
      }

      const user = await User.findByPk(req.user.id);
      if (!user) {
        throw new HttpError(404, 'Пользователь не найден');
      }

      const oldAvatar = user.avatar;
      pendingAvatar = await fileService.saveImage(avatarFile, 'avatar');
      user.avatar = pendingAvatar;
      await user.save();

      if (oldAvatar && oldAvatar !== pendingAvatar) {
        fileService.removeFile(oldAvatar);
      }
      pendingAvatar = null;

      return res.json(publicUser(user));
    } catch (error) {
      if (pendingAvatar) {
        fileService.removeFile(pendingAvatar);
      }
      return next(error);
    }
  }

  // ==================== CRUD ====================

  async getAll(req, res, next) {
    try {
      const users = await User.findAll({
        attributes: SAFE_USER_ATTRIBUTES,
        order: [['id', 'ASC']]
      });
      return res.json(users);
    } catch (error) {
      return next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const user = id === null ? null : await User.findByPk(id, { attributes: SAFE_USER_ATTRIBUTES });
      if (!user) {
        throw new HttpError(404, 'Пользователь не найден');
      }
      if (req.user.role !== 'ADMIN' && req.user.id !== user.id) {
        throw new HttpError(403, 'У Вас нет прав на просмотр этого пользователя');
      }
      return res.json(user);
    } catch (error) {
      return next(error);
    }
  }

  async create(req, res, next) {
    try {
      const body = req.body || {};
      const email = validateEmail(body.email);
      const password = requirePassword(body.password);

      const candidate = await User.findOne({ where: { email } });
      if (candidate) {
        throw new HttpError(409, 'Пользователь с таким email уже зарегистрирован');
      }

      const user = await User.create({
        email,
        password: await bcrypt.hash(password, BCRYPT_ROUNDS),
        first_name: requireString(body.first_name, 'first_name'),
        last_name: requireString(body.last_name, 'last_name'),
        avatar: body.avatar === undefined ? DEFAULT_AVATAR : requireString(body.avatar, 'avatar'),
        role: body.role === undefined ? 'USER' : requireString(body.role, 'role'),
        activationLink: crypto.randomUUID(),
        activated: body.activated === undefined ? true : parseBoolean(body.activated, 'activated')
      });

      return res.status(201).json(publicUser(user));
    } catch (error) {
      return next(error);
    }
  }

  async update(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const user = id === null ? null : await User.findByPk(id);
      if (!user) {
        throw new HttpError(404, 'Пользователь не найден');
      }

      const isAdmin = req.user.role === 'ADMIN';
      if (!isAdmin && req.user.id !== user.id) {
        throw new HttpError(403, 'Недостаточно прав для изменения этого пользователя');
      }

      const body = req.body || {};
      const updates = {};

      if (body.email !== undefined) {
        updates.email = validateEmail(body.email);
      }
      if (body.password !== undefined) {
        updates.password = await bcrypt.hash(requirePassword(body.password), BCRYPT_ROUNDS);
      }
      for (const field of ['first_name', 'last_name', 'avatar']) {
        if (body[field] !== undefined) {
          updates[field] = requireString(body[field], field);
        }
      }

      if (body.role !== undefined || body.activated !== undefined) {
        if (!isAdmin) {
          throw new HttpError(403, 'Изменять роль и статус активации может только администратор');
        }
        if (body.role !== undefined) updates.role = requireString(body.role, 'role');
        if (body.activated !== undefined) updates.activated = parseBoolean(body.activated, 'activated');
      }

      if (Object.keys(updates).length === 0) {
        throw new HttpError(400, 'Нет полей для обновления');
      }

      const oldAvatar = user.avatar;
      await user.update(updates);
      if (updates.avatar !== undefined && updates.avatar !== oldAvatar) {
        fileService.removeFile(oldAvatar);
      }

      return res.json(publicUser(user));
    } catch (error) {
      return next(error);
    }
  }

  async delete(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const user = id === null ? null : await User.findByPk(id);
      if (!user) {
        throw new HttpError(404, 'Пользователь не найден');
      }

      const avatar = user.avatar;
      await user.destroy();
      fileService.removeFile(avatar);
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new UserController();
