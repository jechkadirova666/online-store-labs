const { HttpError } = require('../utils/httpError');
const { verifyAccessToken } = require('../utils/tokens');

/**
 * JWT guard. checkRole('ADMIN') allows only administrators,
 * checkRole('USER', 'ADMIN') allows any authenticated user.
 */
function checkRole(...roles) {
  const allowedRoles = roles.flat();

  return function (req, res, next) {
    if (req.method === 'OPTIONS') {
      return next();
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
        decoded = verifyAccessToken(token);
      } catch (error) {
        throw new HttpError(401, 'Пользователь не авторизован!');
      }

      if (!decoded || typeof decoded !== 'object') {
        throw new HttpError(401, 'Пользователь не авторизован!');
      }

      req.user = {
        id: Number(decoded.id),
        email: String(decoded.email),
        role: String(decoded.role)
      };

      if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
        throw new HttpError(403, 'У Вас нет прав на это действие');
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

const authMiddleware = checkRole();

module.exports = { checkRole, authMiddleware };

