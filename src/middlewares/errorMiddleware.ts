import { NextFunction, Request, Response } from 'express';

interface ErrorLike {
  status?: number;
  name?: string;
  message?: string;
  code?: string;
  errors?: { message: string }[];
}

export function notFound(req: Request, res: Response): Response {
  return res.status(404).json({ message: 'Маршрут не найден' });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): Response {
  const error = err as ErrorLike;

  if (
    err instanceof SyntaxError &&
    (err as SyntaxError & { status?: number }).status === 400 &&
    'body' in err
  ) {
    return res.status(400).json({ message: 'Некорректный JSON в теле запроса' });
  }

  if (
    error.status === 413 ||
    error.code === 'LIMIT_FILE_SIZE' ||
    /file size limit|too large/i.test(String(error.message || ''))
  ) {
    return res.status(413).json({ message: 'Файл слишком большой' });
  }

  if (error.name === 'SequelizeValidationError') {
    return res.status(400).json({
      message: 'Ошибка валидации',
      errors: (error.errors ?? []).map((e) => e.message)
    });
  }

  if (error.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({
      message: 'Запись с такими данными уже существует',
      errors: (error.errors ?? []).map((e) => e.message)
    });
  }

  if (error.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(400).json({ message: 'Связанная запись не существует' });
  }

  const status = Number.isInteger(error.status) ? Number(error.status) : 500;
  if (status >= 500) {
    console.error(err);
  }

  return res.status(status).json({
    message: status >= 500 ? 'Внутренняя ошибка сервера' : error.message
  });
}

