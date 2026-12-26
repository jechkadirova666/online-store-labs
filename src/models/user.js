const { DataTypes } = require('sequelize');
const { seq } = require('../config/db');

const User = seq.define(
  'User',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false
    },
    first_name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    last_name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    avatar: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: '/uploads/default-avatar.png'
    },
    role: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'USER'
    },
    activationLink: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: '',
      field: 'activationLink'
    },
    activated: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    resetToken: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: null,
      field: 'resetToken'
    }
  },
  {
    tableName: 'users',
    modelName: 'User',
    timestamps: false
  }
);

module.exports = User;
