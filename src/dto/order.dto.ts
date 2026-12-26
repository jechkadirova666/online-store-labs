import { Order } from '../models';
import { OrderItemDto } from './orderItem.dto';
import { UserDto } from './user.dto';

export class OrderDto {
  public id: number;
  public userId: number;
  public date: Date;
  public amount: number;
  public status: string;
  public user: UserDto | null;
  public items: OrderItemDto[];

  constructor(model: Order) {
    this.id = model.id;
    this.userId = model.userId;
    this.date = model.date;
    this.amount = Number(model.amount);
    this.status = model.status;
    this.user = model.user ? new UserDto(model.user) : null;
    this.items = (model.items ?? []).map((item) => new OrderItemDto(item));
  }
}

