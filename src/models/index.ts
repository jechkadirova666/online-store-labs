import { User } from './user.model';
import { Category } from './category.model';
import { Product } from './product.model';
import { Review } from './review.model';
import { Order } from './order.model';
import { OrderItem } from './orderItem.model';

// ============ ASSOCIATIONS (schema from the laboratory document) ============
Category.hasMany(Product, {
  foreignKey: 'categoryId',
  as: 'products',
  onDelete: 'SET NULL',
  onUpdate: 'CASCADE'
});
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

Product.hasMany(Review, {
  foreignKey: 'productId',
  as: 'reviews',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});
Review.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

User.hasMany(Review, {
  foreignKey: 'userId',
  as: 'reviews',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});
Review.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(Order, {
  foreignKey: 'userId',
  as: 'orders',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});
Order.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Order.hasMany(OrderItem, {
  foreignKey: 'orderId',
  as: 'items',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});
OrderItem.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

Product.hasMany(OrderItem, {
  foreignKey: 'productId',
  as: 'orderItems',
  onDelete: 'SET NULL',
  onUpdate: 'CASCADE'
});
OrderItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

export { User, Category, Product, Review, Order, OrderItem };
export type {
  UserAttributes,
  UserCreationAttributes
} from './user.model';
export type { CategoryAttributes, CategoryCreationAttributes } from './category.model';
export type { ProductAttributes, ProductCreationAttributes } from './product.model';
export type { ReviewAttributes, ReviewCreationAttributes } from './review.model';
export type { OrderAttributes, OrderCreationAttributes } from './order.model';
export type { OrderItemAttributes, OrderItemCreationAttributes } from './orderItem.model';
