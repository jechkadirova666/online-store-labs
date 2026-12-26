require('dotenv').config();

const express = require('express');
const cors = require('cors');
const apiRouter = require('./routes');
const { notFound, errorHandler } = require('./middlewares/errorMiddleware');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    name: 'Online Store API',
    laboratory: 'Express laboratory 2 (Sequelize models and CRUD)',
    resources: ['products', 'users', 'categories', 'reviews', 'orders', 'order-items']
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', apiRouter);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
