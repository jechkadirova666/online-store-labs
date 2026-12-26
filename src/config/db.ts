import 'dotenv/config';

import fs from 'node:fs';
import path from 'node:path';
import { Options, Sequelize } from 'sequelize';

const dialect = (process.env.DB_DIALECT || 'sqlite').toLowerCase();
const logging = process.env.DB_LOGGING === 'true' ? console.log : false;

const commonOptions: Options = {
  logging,
  define: {
    underscored: true,
    timestamps: false
  }
};

let seq: Sequelize;

if (dialect === 'sqlite') {
  const rawStorage =
    process.env.DB_STORAGE || path.join(__dirname, '..', '..', 'data', 'online-store.sqlite');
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

export { seq };
export default seq;
