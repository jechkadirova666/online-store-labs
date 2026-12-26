import { DataTypes, Model, Optional } from 'sequelize';
import { seq } from '../config/db';
import type { Product } from './product.model';
import type { User } from './user.model';

export interface ReviewAttributes {
  id: number;
  productId: number;
  userId: number;
  text: string;
}

export type ReviewCreationAttributes = Optional<ReviewAttributes, 'id'>;

export class Review
  extends Model<ReviewAttributes, ReviewCreationAttributes>
  implements ReviewAttributes
{
  public id!: number;
  public productId!: number;
  public userId!: number;
  public text!: string;

  public product?: Product;
  public user?: User;
}

Review.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'product_id'
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'user_id'
    },
    text: { type: DataTypes.STRING, allowNull: false }
  },
  {
    sequelize: seq,
    modelName: 'Review',
    tableName: 'reviews',
    timestamps: false
  }
);

