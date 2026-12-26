import { OrderItem } from '../models';
import { ProductDto } from './product.dto';

export class OrderItemDto {
  public id: number;
  public orderId: number;
  public productId: number | null;
  public priceAtATime: number;
  public quantity: number;
  public product: ProductDto | null;

  constructor(model: OrderItem) {
    this.id = model.id;
    this.orderId = model.orderId;
    this.productId = model.productId ?? null;
    this.priceAtATime = Number(model.priceAtATime);
    this.quantity = model.quantity;
    this.product = model.product ? new ProductDto(model.product) : null;
  }
}

