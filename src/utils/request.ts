import { Request } from 'express';
import { UploadedFile } from 'express-fileupload';

export function getBaseUrl(req: Request): string {
  const configured = process.env.API_URL && process.env.API_URL.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return `${req.protocol}://${req.get('host')}`;
}

export function getUploadedFile(
  req: Request,
  field: string
): UploadedFile | UploadedFile[] | undefined {
  if (!req.files) {
    return undefined;
  }
  return req.files[field];
}

