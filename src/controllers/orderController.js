const { Order, OrderItem, Product, User } = require('../models');
const { HttpError } = require('../utils/httpError');
const { SAFE_USER_ATTRIBUTES } = require('../utils/constants');
const {
  requireString,
  parseNumber,
  parseDate,
  parseId,
  requireId
} = require('../utils/validation');

const includeOrder = [
  { model: User, as: 'user', attributes: SAFE_USER_ATTRIBUTES },
  {
    model: OrderItem,
    as: 'items',
    include: [{ model: Product, as: 'product' }]
  }
];

async function ensureUserExists(userId) {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new HttpError(400, 'Пользователь не найден');
  }
}

async function findOrder(id) {
  return Order.findByPk(id, { include: includeOrder });
}

class OrderController {
  async getAll(req, res, next) {
    try {
      const where = {};
      if (req.query.userId !== undefined) {
        where.userId = requireId(req.query.userId, 'userId');
      }
      if (typeof req.query.status === 'string' && req.query.status.trim()) {
        where.status = req.query.status.trim();
      }

      const orders = await Order.findAll({ where, include: includeOrder, order: [['id', 'ASC']] });
      return res.json(orders);
    } catch (error) {
      return next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const order = id === null ? null : await findOrder(id);
      if (!order) {
        throw new HttpError(404, 'Заказ не найден');
      }
      return res.json(order);
    } catch (error) {
      return next(error);
    }
  }

  async create(req, res, next) {
    try {
      const body = req.body || {};
      const userId = requireId(body.userId, 'userId');
      await ensureUserExists(userId);

      const order = await Order.create({
        userId,
        date: body.date === undefined ? undefined : parseDate(body.date, 'date'),
        amount: body.amount === undefined ? 0 : parseNumber(body.amount, 'amount', { min: 0 }),
        status: body.status === undefined ? 'NEW' : requireString(body.status, 'status')
      });
      return res.status(201).json(await findOrder(order.id));
    } catch (error) {
      return next(error);
    }
  }

  async update(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const order = id === null ? null : await Order.findByPk(id);
      if (!order) {
        throw new HttpError(404, 'Заказ не найден');
      }

      const body = req.body || {};
      const updates = {};
      if (body.userId !== undefined) {
        updates.userId = requireId(body.userId, 'userId');
        await ensureUserExists(updates.userId);
      }
      if (body.date !== undefined) updates.date = parseDate(body.date, 'date');
      if (body.amount !== undefined) updates.amount = parseNumber(body.amount, 'amount', { min: 0 });
      if (body.status !== undefined) updates.status = requireString(body.status, 'status');

      if (Object.keys(updates).length === 0) {
        throw new HttpError(400, 'Нет полей для обновления');
      }

      await order.update(updates);
      return res.json(await findOrder(order.id));
    } catch (error) {
      return next(error);
    }
  }

  async delete(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const order = id === null ? null : await Order.findByPk(id);
      if (!order) {
        throw new HttpError(404, 'Заказ не найден');
      }
      await order.destroy();
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new OrderController();

