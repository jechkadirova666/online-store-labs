const { Order, OrderItem, Product, User } = require('../models');
const { seq } = require('../config/db');
const { HttpError } = require('../utils/httpError');
const { SAFE_USER_ATTRIBUTES } = require('../utils/constants');
const {
  requireString,
  parseNumber,
  parseInteger,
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
      const isAdmin = req.user.role === 'ADMIN';
      const where = {};

      if (isAdmin) {
        if (req.query.userId !== undefined) {
          where.userId = requireId(req.query.userId, 'userId');
        }
      } else {
        // A regular user sees only their own orders.
        where.userId = req.user.id;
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
      if (req.user.role !== 'ADMIN' && order.userId !== req.user.id) {
        throw new HttpError(403, 'У Вас нет прав на просмотр этого заказа');
      }
      return res.json(order);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Creates an order. Optional `items`: [{ productId, quantity }].
   * Item prices are taken from the current product prices, the total is calculated
   * on the server, and stock is decreased inside one transaction.
   */
  async create(req, res, next) {
    try {
      const body = req.body || {};
      const isAdmin = req.user.role === 'ADMIN';
      const userId = isAdmin && body.userId !== undefined ? requireId(body.userId, 'userId') : req.user.id;
      await ensureUserExists(userId);

      const rawItems = body.items;
      if (rawItems !== undefined && !Array.isArray(rawItems)) {
        throw new HttpError(400, 'Поле items должно быть массивом');
      }
      const items = Array.isArray(rawItems) ? rawItems : [];

      const date = body.date === undefined ? undefined : parseDate(body.date, 'date');
      const status = isAdmin && body.status !== undefined ? requireString(body.status, 'status') : 'NEW';

      const orderId = await seq.transaction(async (transaction) => {
        const order = await Order.create(
          {
            userId,
            date,
            amount: 0,
            status
          },
          { transaction }
        );

        let total = 0;
        for (const rawItem of items) {
          if (!rawItem || typeof rawItem !== 'object') {
            throw new HttpError(400, 'Некорректная позиция заказа');
          }
          const productId = requireId(rawItem.productId, 'productId');
          const quantity =
            rawItem.quantity === undefined
              ? 1
              : parseInteger(rawItem.quantity, 'quantity', { min: 1 });

          const product = await Product.findByPk(productId, {
            transaction,
            lock: transaction.LOCK.UPDATE
          });
          if (!product) {
            throw new HttpError(400, `Товар ${productId} не найден`);
          }
          if (product.stockQuantity < quantity) {
            throw new HttpError(400, `Недостаточно товара «${product.name}» на складе`);
          }

          const price = Number(product.price);
          total += price * quantity;

          await OrderItem.create(
            {
              orderId: order.id,
              productId,
              priceAtATime: price,
              quantity
            },
            { transaction }
          );

          product.stockQuantity -= quantity;
          await product.save({ transaction });
        }

        let amount;
        if (items.length > 0) {
          amount = Math.round(total * 100) / 100;
        } else if (isAdmin && body.amount !== undefined) {
          amount = parseNumber(body.amount, 'amount', { min: 0 });
        } else {
          amount = 0;
        }

        await order.update({ amount }, { transaction });
        return order.id;
      });

      return res.status(201).json(await findOrder(orderId));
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
