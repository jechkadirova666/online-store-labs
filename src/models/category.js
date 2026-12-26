const { DataTypes } = require('sequelize');
const { seq } = require('../config/db');

const Category = seq.define(
  'Category',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.STRING,
      allowNull: false
    }
  },
  {
    tableName: 'categories',
    modelName: 'Category',
    timestamps: false
  }
);

module.exports = Category;

