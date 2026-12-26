const User = require('./user');
const Category = require('./category');
const Product = require('./product');
const Review = require('./review');
const Order = require('./order');
const OrderItem = require('./orderItem');

// ============ ASSOCIATIONS (schema from Express laboratory 2) ============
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

module.exports = { User, Category, Product, Review, Order, OrderItem };

