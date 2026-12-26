import { DataTypes, Model, Optional } from 'sequelize';
import { seq } from '../config/db';
import type { Product } from './product.model';

export interface CategoryAttributes {
  id: number;
  name: string;
  description: string;
}

export type CategoryCreationAttributes = Optional<CategoryAttributes, 'id'>;

export class Category
  extends Model<CategoryAttributes, CategoryCreationAttributes>
  implements CategoryAttributes
{
  public id!: number;
  public name!: string;
  public description!: string;

  public readonly products?: Product[];
}

Category.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false
    },
    name: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.STRING, allowNull: false }
  },
  {
    sequelize: seq,
    modelName: 'Category',
    tableName: 'categories',
    timestamps: false
  }
);

