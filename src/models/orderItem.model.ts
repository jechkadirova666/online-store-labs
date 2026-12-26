import { DataTypes, Model, Optional } from 'sequelize';
import { seq } from '../config/db';
import type { Order } from './order.model';
import type { Product } from './product.model';

export interface OrderItemAttributes {
  id: number;
  orderId: number;
  productId: number | null;
  priceAtATime: number;
  quantity: number;
}

export type OrderItemCreationAttributes = Optional<
  OrderItemAttributes,
  'id' | 'productId' | 'quantity'
>;

export class OrderItem
  extends Model<OrderItemAttributes, OrderItemCreationAttributes>
  implements OrderItemAttributes
{
  public id!: number;
  public orderId!: number;
  public productId!: number | null;
  public priceAtATime!: number;
  public quantity!: number;

  public order?: Order;
  public product?: Product | null;
}

OrderItem.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'order_id'
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'product_id'
    },
    priceAtATime: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      field: 'price_at_a_time'
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    }
  },
  {
    sequelize: seq,
    modelName: 'OrderItem',
    tableName: 'order_items',
    timestamps: false
  }
);

