import { WhereOptions } from 'sequelize';
import {
  Order,
  OrderItem,
  OrderItemAttributes,
  OrderItemCreationAttributes,
  Product
} from '../models';

export interface OrderItemFilters {
  orderId?: number;
  productId?: number;
}

function buildInclude(ownerUserId?: number) {
  const orderInclude =
    ownerUserId === undefined
      ? { model: Order, as: 'order' }
      : { model: Order, as: 'order', where: { userId: ownerUserId }, required: true };
  return [orderInclude, { model: Product, as: 'product' }];
}

class OrderItemRepository {
  /**
   * ownerUserId is passed for non-admin users: only items of their own orders are returned.
   */
  async findAll(
    filters: OrderItemFilters = {},
    ownerUserId?: number
  ): Promise<OrderItem[]> {
    const where: WhereOptions<OrderItemAttributes> = {};
    if (filters.orderId !== undefined) {
      where.orderId = filters.orderId;
    }
    if (filters.productId !== undefined) {
      where.productId = filters.productId;
    }

    return OrderItem.findAll({
      where,
      include: buildInclude(ownerUserId),
      order: [['id', 'ASC']]
    });
  }

  async findById(id: number, ownerUserId?: number): Promise<OrderItem | null> {
    return OrderItem.findByPk(id, { include: buildInclude(ownerUserId) });
  }

  async create(data: OrderItemCreationAttributes): Promise<OrderItem> {
    return OrderItem.create(data);
  }

  async updateById(
    id: number,
    data: Partial<OrderItemAttributes>
  ): Promise<OrderItem | null> {
    const item = await OrderItem.findByPk(id);
    if (!item) {
      return null;
    }
    await item.update(data);
    return item;
  }

  async deleteById(id: number): Promise<OrderItem | null> {
    const item = await OrderItem.findByPk(id);
    if (!item) {
      return null;
    }
    await item.destroy();
    return item;
  }
}

export default new OrderItemRepository();
