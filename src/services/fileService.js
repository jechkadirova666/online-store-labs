require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { HttpError } = require('../utils/httpError');

const uploadsDir = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'));
const MAX_UPLOAD_SIZE = Number(process.env.MAX_UPLOAD_SIZE) || 5 * 1024 * 1024;

const MIME_EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

class FileService {
  constructor() {
    this.uploadsDir = uploadsDir;
    this.maxUploadSize = MAX_UPLOAD_SIZE;
  }

  /**
   * Saves an uploaded image (express-fileupload object) to the uploads directory.
   * Returns a public URL such as /uploads/product-....png.
   */
  async saveImage(file, prefix = 'image') {
    if (!file) {
      return null;
    }
    if (Array.isArray(file)) {
      throw new HttpError(400, 'Можно загрузить только один файл');
    }

    const extension = MIME_EXTENSIONS[String(file.mimetype || '').toLowerCase()];
    if (!extension) {
      throw new HttpError(400, 'Допустимы только изображения: JPEG, PNG, WEBP, GIF');
    }
    if (!file.size || file.size > MAX_UPLOAD_SIZE) {
      throw new HttpError(
        413,
        `Размер изображения не должен превышать ${Math.round(MAX_UPLOAD_SIZE / 1024 / 1024)} МБ`
      );
    }

    fs.mkdirSync(uploadsDir, { recursive: true });
    const safePrefix = String(prefix).replace(/[^a-z0-9_-]/gi, '') || 'image';
    const filename = `${safePrefix}-${Date.now()}-${crypto.randomUUID()}${extension}`;
    await file.mv(path.join(uploadsDir, filename));
    return `/uploads/${filename}`;
  }

  /** Removes a previously uploaded file. Default images are never removed. */
  removeFile(publicPath) {
    if (typeof publicPath !== 'string' || !publicPath.startsWith('/uploads/')) {
      return;
    }
    const filename = path.basename(publicPath);
    if (!filename || filename.startsWith('default-')) {
      return;
    }
    fs.rmSync(path.join(uploadsDir, filename), { force: true });
  }
}

module.exports = new FileService();

