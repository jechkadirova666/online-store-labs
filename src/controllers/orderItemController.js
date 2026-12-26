const { OrderItem, Order, Product } = require('../models');
const { HttpError } = require('../utils/httpError');
const {
  parseNumber,
  parseInteger,
  parseId,
  requireId
} = require('../utils/validation');

function includeOrderItem(isAdmin, userId) {
  return [
    isAdmin
      ? { model: Order, as: 'order' }
      : { model: Order, as: 'order', where: { userId }, required: true },
    { model: Product, as: 'product' }
  ];
}

async function ensureOrderItemRefs(orderId, productId) {
  const [order, product] = await Promise.all([Order.findByPk(orderId), Product.findByPk(productId)]);
  if (!order) {
    throw new HttpError(400, 'Заказ не найден');
  }
  if (!product) {
    throw new HttpError(400, 'Товар не найден');
  }
  return { order, product };
}

class OrderItemController {
  async getAll(req, res, next) {
    try {
      const isAdmin = req.user.role === 'ADMIN';
      const where = {};
      if (req.query.orderId !== undefined) {
        where.orderId = requireId(req.query.orderId, 'orderId');
      }
      if (req.query.productId !== undefined) {
        where.productId = requireId(req.query.productId, 'productId');
      }

      const items = await OrderItem.findAll({
        where,
        include: includeOrderItem(isAdmin, req.user.id),
        order: [['id', 'ASC']]
      });
      return res.json(items);
    } catch (error) {
      return next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const isAdmin = req.user.role === 'ADMIN';
      const item =
        id === null ? null : await OrderItem.findByPk(id, { include: includeOrderItem(isAdmin, req.user.id) });
      if (!item) {
        throw new HttpError(404, 'Позиция заказа не найдена');
      }
      return res.json(item);
    } catch (error) {
      return next(error);
    }
  }

  async create(req, res, next) {
    try {
      const body = req.body || {};
      const orderId = requireId(body.orderId, 'orderId');
      const productId = requireId(body.productId, 'productId');
      const { product } = await ensureOrderItemRefs(orderId, productId);

      const item = await OrderItem.create({
        orderId,
        productId,
        priceAtATime:
          body.priceAtATime === undefined
            ? Number(product.price)
            : parseNumber(body.priceAtATime, 'priceAtATime', { min: 0 }),
        quantity: body.quantity === undefined ? 1 : parseInteger(body.quantity, 'quantity', { min: 1 })
      });
      return res.status(201).json(
        await OrderItem.findByPk(item.id, { include: includeOrderItem(true) })
      );
    } catch (error) {
      return next(error);
    }
  }

  async update(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const item = id === null ? null : await OrderItem.findByPk(id);
      if (!item) {
        throw new HttpError(404, 'Позиция заказа не найдена');
      }

      const body = req.body || {};
      const updates = {};
      if (body.orderId !== undefined) updates.orderId = requireId(body.orderId, 'orderId');
      if (body.productId !== undefined) updates.productId = requireId(body.productId, 'productId');
      if (body.priceAtATime !== undefined) {
        updates.priceAtATime = parseNumber(body.priceAtATime, 'priceAtATime', { min: 0 });
      }
      if (body.quantity !== undefined) updates.quantity = parseInteger(body.quantity, 'quantity', { min: 1 });

      if (Object.keys(updates).length === 0) {
        throw new HttpError(400, 'Нет полей для обновления');
      }

      await ensureOrderItemRefs(updates.orderId ?? item.orderId, updates.productId ?? item.productId);
      await item.update(updates);
      return res.json(await OrderItem.findByPk(item.id, { include: includeOrderItem(true) }));
    } catch (error) {
      return next(error);
    }
  }

  async delete(req, res, next) {
    try {
      const id = parseId(req.params.id);
      const item = id === null ? null : await OrderItem.findByPk(id);
      if (!item) {
        throw new HttpError(404, 'Позиция заказа не найдена');
      }
      await item.destroy();
      return res.status(204).end();
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new OrderItemController();
