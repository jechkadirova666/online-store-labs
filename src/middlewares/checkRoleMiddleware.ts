import { NextFunction, Request, RequestHandler, Response } from 'express';
import { HttpError } from '../utils/httpError';
import tokenService from '../services/token.service';

/**
 * JWT guard. checkRole('ADMIN') allows only administrators,
 * checkRole('USER', 'ADMIN') allows any authenticated user.
 */
export function checkRole(...roles: string[]): RequestHandler {
  const allowedRoles = roles.flat();

  return function (req: Request, res: Response, next: NextFunction): void {
    if (req.method === 'OPTIONS') {
      next();
      return;
    }

    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        throw new HttpError(401, 'Пользователь не авторизован!');
      }

      const [scheme, token] = authHeader.split(' ');
      if (String(scheme).toLowerCase() !== 'bearer' || !token) {
        throw new HttpError(401, 'Пользователь не авторизован!');
      }

      let decoded;
      try {
        decoded = tokenService.verifyAccessToken(token);
      } catch (error) {
        throw new HttpError(401, 'Пользователь не авторизован!');
      }

      if (!decoded || typeof decoded !== 'object' || decoded.id === undefined) {
        throw new HttpError(401, 'Пользователь не авторизован!');
      }

      req.user = {
        ...decoded,
        id: Number(decoded.id),
        email: String(decoded.email),
        role: String(decoded.role)
      };

      if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
        throw new HttpError(403, 'У Вас нет прав на это действие');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

export const authMiddleware: RequestHandler = checkRole();

