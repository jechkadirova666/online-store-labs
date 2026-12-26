import { User, UserAttributes, UserCreationAttributes } from '../models';
import { SAFE_USER_ATTRIBUTES } from '../utils/constants';

class UserRepository {
  async findAll(): Promise<User[]> {
    return User.findAll({
      attributes: SAFE_USER_ATTRIBUTES,
      order: [['id', 'ASC']]
    });
  }

  async findById(id: number): Promise<User | null> {
    return User.findByPk(id);
  }

  async findByIdSafe(id: number): Promise<User | null> {
    return User.findByPk(id, { attributes: SAFE_USER_ATTRIBUTES });
  }

  async findByEmail(email: string): Promise<User | null> {
    return User.findOne({ where: { email } });
  }

  async findByActivationLink(link: string): Promise<User | null> {
    return User.findOne({ where: { activationLink: link } });
  }

  async create(data: UserCreationAttributes): Promise<User> {
    return User.create(data);
  }

  async updateById(id: number, data: Partial<UserAttributes>): Promise<User | null> {
    const user = await User.findByPk(id);
    if (!user) {
      return null;
    }
    await user.update(data);
    return user;
  }

  async deleteById(id: number): Promise<User | null> {
    const user = await User.findByPk(id);
    if (!user) {
      return null;
    }
    await user.destroy();
    return user;
  }

  /** Activates the user found by activation link. */
  async activateByLink(link: string): Promise<User | null> {
    const user = await this.findByActivationLink(link);
    if (!user) {
      return null;
    }
    if (!user.activated) {
      user.activated = true;
      await user.save();
    }
    return user;
  }

  async updateResetToken(email: string, token: string | null): Promise<User | null> {
    const user = await this.findByEmail(email);
    if (!user) {
      return null;
    }
    user.resetToken = token;
    await user.save();
    return user;
  }

  async updatePasswordByResetToken(
    token: string,
    hashedPassword: string
  ): Promise<User | null> {
    const user = await User.findOne({ where: { resetToken: token } });
    if (!user) {
      return null;
    }
    user.password = hashedPassword;
    user.resetToken = null;
    await user.save();
    return user;
  }
}

export default new UserRepository();

