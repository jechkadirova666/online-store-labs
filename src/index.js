require('dotenv').config();

const app = require('./app');
const { seq } = require('./config/db');
require('./models');

const PORT = Number(process.env.PORT) || 3000;

async function start() {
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

start();
