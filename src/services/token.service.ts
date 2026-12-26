import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';

const DEV_ACCESS_SECRET = 'dev-access-secret-change-me';
const DEV_RESET_SECRET = 'dev-reset-secret-change-me';

export interface TokenUser {
  id: number;
  email: string;
  role: string;
}

class TokenService {
  private accessSecret(): string {
    return process.env.PRIVATEKEY || DEV_ACCESS_SECRET;
  }

  private resetSecret(): string {
    return process.env.RESET_PASSWORD_KEY || DEV_RESET_SECRET;
  }

  public generateAccessToken(user: TokenUser): string {
    return jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      this.accessSecret(),
      {
        expiresIn: (process.env.JWT_EXPIRES_IN || '10h') as SignOptions['expiresIn']
      }
    );
  }

  public generateResetToken(user: TokenUser): string {
    return jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      this.resetSecret(),
      {
        expiresIn: (process.env.RESET_TOKEN_EXPIRES_IN || '1h') as SignOptions['expiresIn']
      }
    );
  }

  public verifyAccessToken(token: string): JwtPayload {
    const decoded = jwt.verify(token, this.accessSecret());
    if (typeof decoded === 'string') {
      throw new Error('Некорректный токен');
    }
    return decoded;
  }

  public verifyResetToken(token: string): JwtPayload {
    const decoded = jwt.verify(token, this.resetSecret());
    if (typeof decoded === 'string') {
      throw new Error('Некорректный токен');
    }
    return decoded;
  }
}

export default new TokenService();

