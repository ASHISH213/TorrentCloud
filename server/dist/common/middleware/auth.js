import { verifyAccessToken } from '../../modules/auth/jwt.js';
import { AppError } from '../errors/AppError.js';
export const authenticateToken = (req, _res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw AppError.unauthorized('Access token is missing or malformed', 'NO_TOKEN');
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = verifyAccessToken(token);
        req.user = decoded;
        next();
    }
    catch (error) {
        throw AppError.unauthorized('Invalid or expired access token', 'TOKEN_EXPIRED');
    }
};
export const authorizeRoles = (...roles) => {
    return (req, _res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            throw AppError.forbidden('Insufficient permissions for this operation', 'FORBIDDEN');
        }
        next();
    };
};
