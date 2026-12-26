require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const { Sequelize } = require('sequelize');

const dialect = (process.env.DB_DIALECT || 'sqlite').toLowerCase();
const logging = process.env.DB_LOGGING === 'true' ? console.log : false;
const commonOptions = {
  logging,
  define: {
    underscored: true,
    timestamps: false
  }
};

let seq;

if (dialect === 'sqlite') {
  const rawStorage = process.env.DB_STORAGE || path.join(__dirname, '..', '..', 'data', 'online-store.sqlite');
  const storage = rawStorage === ':memory:' ? rawStorage : path.resolve(rawStorage);

  if (storage !== ':memory:') {
    fs.mkdirSync(path.dirname(storage), { recursive: true });
  }

  seq = new Sequelize({
    dialect: 'sqlite',
    storage,
    ...commonOptions
  });
} else if (dialect === 'postgres') {
  seq = new Sequelize(
    process.env.DB_NAME || 'online_store',
    process.env.DB_USER || 'postgres',
    process.env.DB_PASSWORD || 'postgres',
    {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      dialect: 'postgres',
      ...commonOptions
    }
  );
} else {
  throw new Error(`Неподдерживаемый диалект БД: ${dialect}. Используйте sqlite или postgres.`);
}

module.exports = { seq, sequelize: seq };

