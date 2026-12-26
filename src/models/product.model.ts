import { DataTypes, Model, Optional } from 'sequelize';
import { seq } from '../config/db';
import type { Category } from './category.model';
import type { OrderItem } from './orderItem.model';
import type { Review } from './review.model';

export interface ProductAttributes {
  id: number;
  name: string;
  image: string;
  description: string;
  price: number;
  categoryId: number | null;
  stockQuantity: number;
}

export type ProductCreationAttributes = Optional<
  ProductAttributes,
  'id' | 'image' | 'categoryId' | 'stockQuantity'
>;

export class Product
  extends Model<ProductAttributes, ProductCreationAttributes>
  implements ProductAttributes
{
  public id!: number;
  public name!: string;
  public image!: string;
  public description!: string;
  public price!: number;
  public categoryId!: number | null;
  public stockQuantity!: number;

  public category?: Category | null;
  public reviews?: Review[];
  public orderItems?: OrderItem[];
}

Product.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false
    },
    name: { type: DataTypes.STRING, allowNull: false },
    image: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: '/uploads/default-product.png'
    },
    description: { type: DataTypes.STRING, allowNull: false },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    categoryId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'category_id'
    },
    stockQuantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: 'stock_quantity'
    }
  },
  {
    sequelize: seq,
    modelName: 'Product',
    tableName: 'products',
    timestamps: false
  }
);

