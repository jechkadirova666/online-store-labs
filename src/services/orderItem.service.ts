import { OrderItemAttributes } from '../models';
import orderItemRepository from '../repositories/orderItem.repository';
import orderRepository from '../repositories/order.repository';
import productRepository from '../repositories/product.repository';
import { OrderItemDto } from '../dto';
import { HttpError } from '../utils/httpError';
import {
  parseId,
  parseInteger,
  parseNumber,
  requireId
} from '../utils/validation';
import { CurrentUser } from './user.service';

type OrderItemInput = Record<string, unknown>;

export interface OrderItemFiltersInput {
  orderId?: unknown;
  productId?: unknown;
}

class OrderItemService {
  private async findDto(id: number): Promise<OrderItemDto> {
    const item = await orderItemRepository.findById(id);
    if (!item) {
      throw new HttpError(404, 'Позиция заказа не найдена');
    }
    return new OrderItemDto(item);
  }

  public async getAll(
    currentUser: CurrentUser,
    filtersInput: OrderItemFiltersInput = {}
  ): Promise<OrderItemDto[]> {
    const orderId =
      filtersInput.orderId === undefined ? undefined : requireId(filtersInput.orderId, 'orderId');
    const productId =
      filtersInput.productId === undefined
        ? undefined
        : requireId(filtersInput.productId, 'productId');
    const ownerUserId = currentUser.role === 'ADMIN' ? undefined : currentUser.id;

    const items = await orderItemRepository.findAll({ orderId, productId }, ownerUserId);
    return items.map((item) => new OrderItemDto(item));
  }

  public async getById(idInput: unknown, currentUser: CurrentUser): Promise<OrderItemDto> {
    const id = parseId(idInput);
    const ownerUserId = currentUser.role === 'ADMIN' ? undefined : currentUser.id;
    const item = id === null ? null : await orderItemRepository.findById(id, ownerUserId);
    if (!item) {
      throw new HttpError(404, 'Позиция заказа не найдена');
    }
    return new OrderItemDto(item);
  }

  /** Direct CRUD of order items is available to administrators only (route guard). */
  public async create(input: OrderItemInput): Promise<OrderItemDto> {
    const orderId = requireId(input.orderId, 'orderId');
    const productId = requireId(input.productId, 'productId');

    const [order, product] = await Promise.all([
      orderRepository.findById(orderId),
      productRepository.findById(productId)
    ]);
    if (!order) {
      throw new HttpError(400, 'Заказ не найден');
    }
    if (!product) {
      throw new HttpError(400, 'Товар не найден');
    }

    const priceAtATime =
      input.priceAtATime === undefined
        ? Number(product.price)
        : parseNumber(input.priceAtATime, 'priceAtATime', 0);
    const quantity =
      input.quantity === undefined ? 1 : parseInteger(input.quantity, 'quantity', 1);

    const item = await orderItemRepository.create({
      orderId,
      productId,
      priceAtATime,
      quantity
    });
    return this.findDto(item.id);
  }

  public async update(idInput: unknown, input: OrderItemInput): Promise<OrderItemDto> {
    const id = parseId(idInput);
    if (id === null) {
      throw new HttpError(404, 'Позиция заказа не найдена');
    }
    const existing = await orderItemRepository.findById(id);
    if (!existing) {
      throw new HttpError(404, 'Позиция заказа не найдена');
    }

    const updates: Partial<OrderItemAttributes> = {};
    if (input.orderId !== undefined) updates.orderId = requireId(input.orderId, 'orderId');
    if (input.productId !== undefined) updates.productId = requireId(input.productId, 'productId');
    if (input.priceAtATime !== undefined) {
      updates.priceAtATime = parseNumber(input.priceAtATime, 'priceAtATime', 0);
    }
    if (input.quantity !== undefined) {
      updates.quantity = parseInteger(input.quantity, 'quantity', 1);
    }
    if (Object.keys(updates).length === 0) {
      throw new HttpError(400, 'Нет полей для обновления');
    }

    const orderId = updates.orderId ?? existing.orderId;
    const productId = updates.productId ?? existing.productId;
    const [order, product] = await Promise.all([
      orderRepository.findById(orderId),
      productId === null ? Promise.resolve(null) : productRepository.findById(productId)
    ]);
    if (!order) {
      throw new HttpError(400, 'Заказ не найден');
    }
    if (!product) {
      throw new HttpError(400, 'Товар не найден');
    }

    const updated = await orderItemRepository.updateById(id, updates);
    if (!updated) {
      throw new HttpError(404, 'Позиция заказа не найдена');
    }
    return this.findDto(updated.id);
  }

  public async delete(idInput: unknown): Promise<void> {
    const id = parseId(idInput);
    const deleted = id === null ? null : await orderItemRepository.deleteById(id);
    if (!deleted) {
      throw new HttpError(404, 'Позиция заказа не найдена');
    }
  }
}

export default new OrderItemService();
