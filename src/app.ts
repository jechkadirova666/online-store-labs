import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import fileUpload from 'express-fileupload';
import apiRouter from './routes';
import { notFound, errorHandler } from './middlewares/errorMiddleware';
import fileService from './services/file.service';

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
    laboratory: 'TypeScript migration + clean architecture',
    resources: ['products', 'users', 'categories', 'reviews', 'orders', 'order-items']
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', apiRouter);

app.use(notFound);
app.use(errorHandler);

export default app;

