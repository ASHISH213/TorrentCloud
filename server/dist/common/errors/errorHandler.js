import { AppError } from './AppError.js';
import { logger } from '../logger/logger.js';
import { env } from '../../config/env.js';
export const globalErrorHandler = (err, req, res, 
// eslint-disable-next-line @typescript-eslint/no-unused-vars
next) => {
    if (err instanceof AppError) {
        logger.warn(`Operational Error [${err.statusCode}] (${err.errorCode}): ${err.message}`);
        res.status(err.statusCode).json({
            success: false,
            error: {
                code: err.errorCode,
                message: err.message,
            },
        });
        return;
    }
    // Unhandled internal server error
    logger.error('Unhandled System Error:', err);
    res.status(500).json({
        success: false,
        error: {
            code: 'INTERNAL_SERVER_ERROR',
            message: env.NODE_ENV === 'production' ? 'An internal server error occurred' : err.message,
        },
    });
};
