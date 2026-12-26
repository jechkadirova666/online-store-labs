import 'dotenv/config';

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { UploadedFile } from 'express-fileupload';
import { HttpError } from '../utils/httpError';

export type UploadInput = UploadedFile | UploadedFile[] | undefined | null;

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

class FileService {
  public readonly uploadsDir: string;
  public readonly maxUploadSize: number;

  constructor() {
    this.uploadsDir = path.resolve(
      process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads')
    );
    this.maxUploadSize = Number(process.env.MAX_UPLOAD_SIZE) || 5 * 1024 * 1024;
  }

  /**
   * Saves an uploaded image to the uploads directory.
   * Returns a public URL such as /uploads/product-....png, or null when no file was sent.
   */
  public async saveImage(file: UploadInput, prefix = 'image'): Promise<string | null> {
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
    if (!file.size || file.size > this.maxUploadSize) {
      throw new HttpError(
        413,
        `Размер изображения не должен превышать ${Math.round(this.maxUploadSize / 1024 / 1024)} МБ`
      );
    }

    fs.mkdirSync(this.uploadsDir, { recursive: true });
    const safePrefix = String(prefix).replace(/[^a-z0-9_-]/gi, '') || 'image';
    const filename = `${safePrefix}-${Date.now()}-${crypto.randomUUID()}${extension}`;
    await file.mv(path.join(this.uploadsDir, filename));
    return `/uploads/${filename}`;
  }

  /** Removes a previously uploaded file. Default images are never removed. */
  public removeFile(publicPath: string | null | undefined): void {
    if (typeof publicPath !== 'string' || !publicPath.startsWith('/uploads/')) {
      return;
    }
    const filename = path.basename(publicPath);
    if (!filename || filename.startsWith('default-')) {
      return;
    }
    fs.rmSync(path.join(this.uploadsDir, filename), { force: true });
  }
}

export default new FileService();
