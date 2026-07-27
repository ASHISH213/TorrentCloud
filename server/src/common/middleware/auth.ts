import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, TokenPayload } from '../../modules/auth/jwt.js';
import { AppError } from '../errors/AppError.js';

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

export const authenticateToken = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw AppError.unauthorized('Access token is missing or malformed', 'NO_TOKEN');
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyAccessToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    throw AppError.unauthorized('Invalid or expired access token', 'TOKEN_EXPIRED');
  }
};

export const authorizeRoles = (...roles: Array<'user' | 'admin'>) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw AppError.forbidden('Insufficient permissions for this operation', 'FORBIDDEN');
    }
    next();
  };
};
