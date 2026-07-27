export class AppError extends Error {
    statusCode;
    isOperational;
    errorCode;
    constructor(message, statusCode = 500, errorCode = 'INTERNAL_ERROR', isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.errorCode = errorCode;
        this.isOperational = isOperational;
        Object.setPrototypeOf(this, new.target.prototype);
        Error.captureStackTrace(this, this.constructor);
    }
    static badRequest(message, errorCode = 'BAD_REQUEST') {
        return new AppError(message, 400, errorCode);
    }
    static unauthorized(message = 'Unauthorized access', errorCode = 'UNAUTHORIZED') {
        return new AppError(message, 401, errorCode);
    }
    static forbidden(message = 'Forbidden action', errorCode = 'FORBIDDEN') {
        return new AppError(message, 403, errorCode);
    }
    static notFound(message = 'Resource not found', errorCode = 'NOT_FOUND') {
        return new AppError(message, 404, errorCode);
    }
    static conflict(message, errorCode = 'CONFLICT') {
        return new AppError(message, 409, errorCode);
    }
}
