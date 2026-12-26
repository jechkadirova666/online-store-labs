require('dotenv').config();

const express = require('express');
const cors = require('cors');
const fileUpload = require('express-fileupload');
const apiRouter = require('./routes');
const { notFound, errorHandler } = require('./middlewares/errorMiddleware');
const fileService = require('./services/fileService');

const app = express();

app.use(cors());
app.use(express.json());
app.use(
  fileUpload({
    limits: { fileSize: fileService.maxUploadSize },
    abortOnLimit: true,
    safeFileNames: true,
    preserveExtension: 10
  })
);
app.use('/uploads', express.static(fileService.uploadsDir, { dotfiles: 'deny', index: false }));

app.get('/', (req, res) => {
  res.json({
    name: 'Online Store API',
    laboratory: 'Express laboratory 3 (uploads, JWT auth, e-mail activation)',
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
