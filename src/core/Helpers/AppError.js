import { HTTP_STATUS } from '@/core/Constants/index.js';

class AppError extends Error {
    /**
     * @param {string} message - Human-readable error message
     * @param {number} [statusCode=HTTP_STATUS.INTERNAL_SERVER_ERROR] - HTTP status code
     * @param {*} [errors=null] - Optional field-level or structured error details
     */
    constructor(message, statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, errors = null) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        this.errors = errors;
        this.name = 'AppError';
        Error.captureStackTrace?.(this, this.constructor);
    }

    static badRequest(message = 'Bad Request', errors = null) {
        return new AppError(message, HTTP_STATUS.BAD_REQUEST, errors);
    }

    static unauthorized(message = 'Unauthorized') {
        return new AppError(message, HTTP_STATUS.UNAUTHORIZED);
    }

    static forbidden(message = 'Forbidden') {
        return new AppError(message, HTTP_STATUS.FORBIDDEN);
    }

    static notFound(message = 'Not Found') {
        return new AppError(message, HTTP_STATUS.NOT_FOUND);
    }

    static conflict(message = 'Conflict') {
        return new AppError(message, HTTP_STATUS.ALREADY_EXIST);
    }

    static internal(message = 'Internal Server Error') {
        return new AppError(message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }
}

export default AppError;