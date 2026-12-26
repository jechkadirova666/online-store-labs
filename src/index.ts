import 'dotenv/config';

import app from './app';
import { seq } from './config/db';
import './models';

const PORT = Number(process.env.PORT) || 3000;

async function start(): Promise<void> {
  try {
    await seq.authenticate();
    // Tables are created from Sequelize models (no manual SQL).
    await seq.sync();
    app.listen(PORT, () => {
      console.log(`Online Store API запущен: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Не удалось запустить сервер:', error);
    process.exitCode = 1;
  }
}

void start();
