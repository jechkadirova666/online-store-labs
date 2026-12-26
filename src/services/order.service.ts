import { OrderAttributes } from '../models';
import orderRepository, { OrderItemInput } from '../repositories/order.repository';
import userRepository from '../repositories/user.repository';
import { OrderDto } from '../dto';
import { HttpError } from '../utils/httpError';
import {
  parseDate,
  parseId,
  parseInteger,
  parseNumber,
  requireId,
  requireString
} from '../utils/validation';
import { CurrentUser } from './user.service';

type OrderInput = Record<string, unknown>;

export interface OrderFiltersInput {
  userId?: unknown;
  status?: unknown;
}

class OrderService {
  public async getAll(
    currentUser: CurrentUser,
    filtersInput: OrderFiltersInput = {}
  ): Promise<OrderDto[]> {
    const filters: { userId?: number; status?: string } = {};

    if (currentUser.role === 'ADMIN') {
      if (filtersInput.userId !== undefined) {
        filters.userId = requireId(filtersInput.userId, 'userId');
      }
    } else {
      // A regular user sees only their own orders.
      filters.userId = currentUser.id;
    }

    if (typeof filtersInput.status === 'string' && filtersInput.status.trim()) {
      filters.status = filtersInput.status.trim();
    }

    const orders = await orderRepository.findAll(filters);
    return orders.map((order) => new OrderDto(order));
  }

  public async getById(idInput: unknown, currentUser: CurrentUser): Promise<OrderDto> {
    const id = parseId(idInput);
    const order = id === null ? null : await orderRepository.findById(id);
    if (!order) {
      throw new HttpError(404, 'Заказ не найден');
    }
    if (currentUser.role !== 'ADMIN' && order.userId !== currentUser.id) {
      throw new HttpError(403, 'У Вас нет прав на просмотр этого заказа');
    }
    return new OrderDto(order);
  }

  /**
   * Creates an order. Optional `items`: [{ productId, quantity }].
   * Price snapshots, total and stock changes are handled in one transaction.
   */
  public async create(currentUser: CurrentUser, input: OrderInput): Promise<OrderDto> {
    const isAdmin = currentUser.role === 'ADMIN';
    const userId =
      isAdmin && input.userId !== undefined
        ? requireId(input.userId, 'userId')
        : currentUser.id;

    const user = await userRepository.findById(userId);
    if (!user) {
      throw new HttpError(400, 'Пользователь не найден');
    }

    const rawItems = input.items;
    if (rawItems !== undefined && !Array.isArray(rawItems)) {
      throw new HttpError(400, 'Поле items должно быть массивом');
    }

    const items: OrderItemInput[] = [];
    for (const raw of Array.isArray(rawItems) ? rawItems : []) {
      if (!raw || typeof raw !== 'object') {
        throw new HttpError(400, 'Некорректная позиция заказа');
      }
      const item = raw as Record<string, unknown>;
      items.push({
        productId: requireId(item.productId, 'productId'),
        quantity:
          item.quantity === undefined ? 1 : parseInteger(item.quantity, 'quantity', 1)
      });
    }

    const date = input.date === undefined ? undefined : parseDate(input.date, 'date');
    const status =
      isAdmin && input.status !== undefined ? requireString(input.status, 'status') : 'NEW';
    const amountOverride =
      isAdmin && input.amount !== undefined
        ? parseNumber(input.amount, 'amount', 0)
        : undefined;

    const order = await orderRepository.createWithItems({
      userId,
      date,
      status,
      amountOverride,
      items
    });
    return new OrderDto(order);
  }

  /** Administrators only (route guard). */
  public async update(idInput: unknown, input: OrderInput): Promise<OrderDto> {
    const id = parseId(idInput);
    if (id === null) {
      throw new HttpError(404, 'Заказ не найден');
    }
    const existing = await orderRepository.findById(id);
    if (!existing) {
      throw new HttpError(404, 'Заказ не найден');
    }

    const updates: Partial<OrderAttributes> = {};
    if (input.userId !== undefined) {
      updates.userId = requireId(input.userId, 'userId');
      const user = await userRepository.findById(updates.userId);
      if (!user) {
        throw new HttpError(400, 'Пользователь не найден');
      }
    }
    if (input.date !== undefined) updates.date = parseDate(input.date, 'date');
    if (input.amount !== undefined) updates.amount = parseNumber(input.amount, 'amount', 0);
    if (input.status !== undefined) updates.status = requireString(input.status, 'status');

    if (Object.keys(updates).length === 0) {
      throw new HttpError(400, 'Нет полей для обновления');
    }

    const updated = await orderRepository.updateById(id, updates);
    if (!updated) {
      throw new HttpError(404, 'Заказ не найден');
    }
    const full = await orderRepository.findById(id);
    if (!full) {
      throw new HttpError(404, 'Заказ не найден');
    }
    return new OrderDto(full);
  }

  public async delete(idInput: unknown): Promise<void> {
    const id = parseId(idInput);
    const deleted = id === null ? null : await orderRepository.deleteById(id);
    if (!deleted) {
      throw new HttpError(404, 'Заказ не найден');
    }
  }
}

export default new OrderService();
