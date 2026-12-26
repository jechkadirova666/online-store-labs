const { DataTypes } = require('sequelize');
const { seq } = require('../config/db');

const OrderItem = seq.define(
  'OrderItem',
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
    tableName: 'order_items',
    modelName: 'OrderItem',
    timestamps: false
  }
);

module.exports = OrderItem;

