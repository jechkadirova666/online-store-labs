import { DataTypes, Model, Optional } from 'sequelize';
import { seq } from '../config/db';
import type { OrderItem } from './orderItem.model';
import type { User } from './user.model';

export interface OrderAttributes {
  id: number;
  userId: number;
  date: Date;
  amount: number;
  status: string;
}

export type OrderCreationAttributes = Optional<
  OrderAttributes,
  'id' | 'date' | 'amount' | 'status'
>;

export class Order
  extends Model<OrderAttributes, OrderCreationAttributes>
  implements OrderAttributes
{
  public id!: number;
  public userId!: number;
  public date!: Date;
  public amount!: number;
  public status!: string;

  public user?: User;
  public items?: OrderItem[];
}

Order.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'user_id'
    },
    date: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'NEW'
    }
  },
  {
    sequelize: seq,
    modelName: 'Order',
    tableName: 'orders',
    timestamps: false
  }
);

