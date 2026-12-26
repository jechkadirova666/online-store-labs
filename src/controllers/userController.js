const { User } = require('../models');
const { HttpError } = require('../utils/httpError');
const { SAFE_USER_ATTRIBUTES } = require('../utils/constants');
const { requireString, parseBoolean, parseId } = require('../utils/validation');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(value) {
  const email = requireString(value, 'email').toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new HttpError(400, 'Некорректный email');
  }
  return email;
}

class UserController {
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
      return res.json(user);
    } catch (error) {
      return next(error);
    }
  }

  async create(req, res, next) {
    try {
      const body = req.body || {};
      const email = validateEmail(body.email);
      const password = requireString(body.password, 'password');
      if (password.length < 6) {
        throw new HttpError(400, 'Пароль должен содержать минимум 6 символов');
      }

      const user = await User.create({
        email,
        password,
        first_name: requireString(body.first_name, 'first_name'),
        last_name: requireString(body.last_name, 'last_name'),
        avatar: body.avatar === undefined ? undefined : requireString(body.avatar, 'avatar'),
        role: body.role === undefined ? undefined : requireString(body.role, 'role'),
        activated: body.activated === undefined ? undefined : parseBoolean(body.activated, 'activated')
      });

      return res.status(201).json(await User.findByPk(user.id, { attributes: SAFE_USER_ATTRIBUTES }));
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

      const body = req.body || {};
      const updates = {};

      if (body.email !== undefined) {
        updates.email = validateEmail(body.email);
      }
      if (body.password !== undefined) {
        updates.password = requireString(body.password, 'password');
        if (updates.password.length < 6) {
          throw new HttpError(400, 'Пароль должен содержать минимум 6 символов');
        }
      }
      for (const field of ['first_name', 'last_name', 'avatar', 'role']) {
        if (body[field] !== undefined) {
          updates[field] = requireString(body[field], field);
        }
      }
      if (body.activated !== undefined) {
        updates.activated = parseBoolean(body.activated, 'activated');
      }

      if (Object.keys(updates).length === 0) {
        throw new HttpError(400, 'Нет полей для обновления');
      }

      await user.update(updates);
      return res.json(await User.findByPk(user.id, { attributes: SAFE_USER_ATTRIBUTES }));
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
      await user.destroy();
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new UserController();

