const { DataTypes } = require('sequelize');
const { seq } = require('../config/db');

const Review = seq.define(
  'Review',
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
    text: {
      type: DataTypes.STRING,
      allowNull: false
    }
  },
  {
    tableName: 'reviews',
    modelName: 'Review',
    timestamps: false
  }
);

module.exports = Review;

