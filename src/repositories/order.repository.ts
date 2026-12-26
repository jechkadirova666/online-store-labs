import { WhereOptions } from 'sequelize';
import { seq } from '../config/db';
import {
  Order,
  OrderAttributes,
  OrderItem,
  Product,
  User
} from '../models';
import { HttpError } from '../utils/httpError';
import { SAFE_USER_ATTRIBUTES } from '../utils/constants';

export interface OrderFilters {
  userId?: number;
  status?: string;
}

export interface OrderItemInput {
  productId: number;
  quantity: number;
}

export interface CreateOrderData {
  userId: number;
  date?: Date;
  status: string;
  amountOverride?: number;
  items: OrderItemInput[];
}

const includeOrder = [
  { model: User, as: 'user', attributes: SAFE_USER_ATTRIBUTES },
  {
    model: OrderItem,
    as: 'items',
    include: [{ model: Product, as: 'product' }]
  }
];

class OrderRepository {
  async findAll(filters: OrderFilters = {}): Promise<Order[]> {
    const where: WhereOptions<OrderAttributes> = {};
    if (filters.userId !== undefined) {
      where.userId = filters.userId;
    }
    if (filters.status) {
      where.status = filters.status;
    }

    return Order.findAll({
      where,
      include: includeOrder,
      order: [['id', 'ASC']]
    });
  }

  async findById(id: number): Promise<Order | null> {
    return Order.findByPk(id, { include: includeOrder });
  }

  /**
   * Creates an order with items in a single DB transaction:
   * priceAtATime is fixed to the current product price, the total is calculated,
   * stock is checked and decreased, and everything is rolled back on any error.
   */
  async createWithItems(data: CreateOrderData): Promise<Order> {
    return seq.transaction(async (transaction) => {
      const order = await Order.create(
        {
          userId: data.userId,
          date: data.date,
          amount: 0,
          status: data.status
        },
        { transaction }
      );

      let total = 0;

      for (const item of data.items) {
        const product = await Product.findByPk(item.productId, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });

        if (!product) {
          throw new HttpError(400, `Товар ${item.productId} не найден`);
        }
        if (product.stockQuantity < item.quantity) {
          throw new HttpError(400, `Недостаточно товара «${product.name}» на складе`);
        }

        const price = Number(product.price);
        total += price * item.quantity;

        await OrderItem.create(
          {
            orderId: order.id,
            productId: item.productId,
            priceAtATime: price,
            quantity: item.quantity
          },
          { transaction }
        );

        product.stockQuantity -= item.quantity;
        await product.save({ transaction });
      }

      let amount: number;
      if (data.items.length > 0) {
        amount = Math.round(total * 100) / 100;
      } else if (data.amountOverride !== undefined) {
        amount = data.amountOverride;
      } else {
        amount = 0;
      }

      await order.update({ amount }, { transaction });

      const created = await Order.findByPk(order.id, {
        include: includeOrder,
        transaction
      });
      if (!created) {
        throw new HttpError(500, 'Не удалось получить созданный заказ');
      }
      return created;
    });
  }

  async updateById(id: number, data: Partial<OrderAttributes>): Promise<Order | null> {
    const order = await Order.findByPk(id);
    if (!order) {
      return null;
    }
    await order.update(data);
    return order;
  }

  async deleteById(id: number): Promise<Order | null> {
    const order = await Order.findByPk(id);
    if (!order) {
      return null;
    }
    await order.destroy();
    return order;
  }
}

export default new OrderRepository();
