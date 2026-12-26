import { DataTypes, Model, Optional } from 'sequelize';
import { seq } from '../config/db';
import type { Order } from './order.model';
import type { Review } from './review.model';

export interface UserAttributes {
  id: number;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  avatar: string;
  role: string;
  activationLink: string;
  activated: boolean;
  resetToken: string | null;
}

export type UserCreationAttributes = Optional<
  UserAttributes,
  'id' | 'avatar' | 'role' | 'activationLink' | 'activated' | 'resetToken'
>;

export class User
  extends Model<UserAttributes, UserCreationAttributes>
  implements UserAttributes
{
  public id!: number;
  public email!: string;
  public password!: string;
  public first_name!: string;
  public last_name!: string;
  public avatar!: string;
  public role!: string;
  public activationLink!: string;
  public activated!: boolean;
  public resetToken!: string | null;

  // Populated only when the corresponding include is used.
  public readonly reviews?: Review[];
  public readonly orders?: Order[];
}

User.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false
    },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    password: { type: DataTypes.STRING, allowNull: false },
    first_name: { type: DataTypes.STRING, allowNull: false },
    last_name: { type: DataTypes.STRING, allowNull: false },
    avatar: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: '/uploads/default-avatar.png'
    },
    role: { type: DataTypes.STRING, allowNull: false, defaultValue: 'USER' },
    activationLink: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: '',
      field: 'activationLink'
    },
    activated: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    resetToken: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
      field: 'resetToken'
    }
  },
  {
    sequelize: seq,
    modelName: 'User',
    tableName: 'users',
    timestamps: false
  }
);

