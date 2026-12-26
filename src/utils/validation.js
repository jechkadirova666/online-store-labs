const { HttpError } = require('./httpError');

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function requireString(value, field) {
  if (!isNonEmptyString(value)) {
    throw new HttpError(400, `Поле ${field} должно быть непустой строкой`);
  }
  return value.trim();
}

function parseNumber(value, field, { min = -Infinity, required = true } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) {
      throw new HttpError(400, `Поле ${field} обязательно и должно быть числом`);
    }
    return undefined;
  }

  const number = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(number) || number < min) {
    throw new HttpError(400, `Поле ${field} должно быть числом не меньше ${min}`);
  }
  return number;
}

function parseInteger(value, field, { min = 0, required = true } = {}) {
  const number = parseNumber(value, field, { min, required });
  if (number === undefined) {
    return undefined;
  }
  if (!Number.isInteger(number)) {
    throw new HttpError(400, `Поле ${field} должно быть целым числом`);
  }
  return number;
}

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function requireId(value, field) {
  const id = parseId(value);
  if (id === null) {
    throw new HttpError(400, `Поле ${field} должно быть положительным целым числом`);
  }
  return id;
}

function parseBoolean(value, field) {
  if (typeof value !== 'boolean') {
    throw new HttpError(400, `Поле ${field} должно быть boolean`);
  }
  return value;
}

function parseDate(value, field) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new HttpError(400, `Поле ${field} должно быть корректной датой`);
  }
  return date;
}

module.exports = {
  isNonEmptyString,
  requireString,
  parseNumber,
  parseInteger,
  parseId,
  requireId,
  parseBoolean,
  parseDate
};

