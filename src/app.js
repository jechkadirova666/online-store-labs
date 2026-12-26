const express = require('express');
const productRouter = require('./routes/productRouter');

const app = express();

app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    name: 'Online Store API',
    laboratory: 'Express laboratory 1-1 (in-memory CRUD)',
    endpoints: ['GET /api/products', 'POST /api/products', 'GET /api/products/:id', 'PUT /api/products/:id', 'DELETE /api/products/:id']
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/products', productRouter);

app.use((req, res) => {
  res.status(404).json({ message: 'Маршрут не найден' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Некорректный JSON в теле запроса' });
  }
  console.error(err);
  return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
});

module.exports = app;

