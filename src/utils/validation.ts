import { HttpError } from './httpError';

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function requireString(value: unknown, field: string): string {
  if (!isNonEmptyString(value)) {
    throw new HttpError(400, `Поле ${field} должно быть непустой строкой`);
  }
  return value.trim();
}

export function parseNumber(value: unknown, field: string, min = -Infinity): number {
  if (!(typeof value === 'number' || typeof value === 'string') || String(value).trim() === '') {
    throw new HttpError(400, `Поле ${field} должно быть числом`);
  }

  const number = typeof value === 'number' ? value : Number(value.trim());
  if (!Number.isFinite(number) || number < min) {
    throw new HttpError(400, `Поле ${field} должно быть числом не меньше ${min}`);
  }
  return number;
}

export function parseOptionalNumber(
  value: unknown,
  field: string,
  min = -Infinity
): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  return parseNumber(value, field, min);
}

export function parseInteger(value: unknown, field: string, min = 0): number {
  const number = parseNumber(value, field, min);
  if (!Number.isInteger(number)) {
    throw new HttpError(400, `Поле ${field} должно быть целым числом`);
  }
  return number;
}

export function parseOptionalInteger(
  value: unknown,
  field: string,
  min = 0
): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  return parseInteger(value, field, min);
}

export function parseId(value: unknown): number | null {
  const id = typeof value === 'number' ? value : Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function requireId(value: unknown, field: string): number {
  const id = parseId(value);
  if (id === null) {
    throw new HttpError(400, `Поле ${field} должно быть положительным целым числом`);
  }
  return id;
}

export function parseBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') {
    throw new HttpError(400, `Поле ${field} должно быть boolean`);
  }
  return value;
}

export function parseDate(value: unknown, field: string): Date {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    throw new HttpError(400, `Поле ${field} должно быть корректной датой`);
  }
  return date;
}

