import { successResponse, errorResponse, paginatedResponse } from '@/core/Helpers/response.js';
import AppError from '@/core/Helpers/AppError.js';
import { HTTP_STATUS, RESPONSE_MESSAGES } from '@/core/Constants/index.js';
import { getLogger } from '@/core/Lib/logger.js';
import { toObjectId } from '@/core/Helpers/objectId.js';

/**
 * Base Controller class for providing standardized response methods
 * to all extending controllers in the system.
 */
class Controller {
    /**
     * Validates that the request has an authenticated user context
     * @param {Object} req - The HTTP Request object
     * @returns {String|null} User ID if authenticated, null otherwise
     */
    ensureAuth(req) {
        if (!toObjectId(req?.user?.id)) throw AppError.unauthorized(RESPONSE_MESSAGES.AUTH.UNAUTHORIZED);
        return req.user.id;
    }

    ensureObjectId(id, message = RESPONSE_MESSAGES.ID.INVALID) {
        const objectId = toObjectId(id);
        if (!objectId) throw AppError.badRequest(message);
        return { id, objectId };
    }

    /**
     * Send a standardized success response
     */
    success(status, message, data = null, headers = {}) {
        return successResponse(status, message, data, headers);
    }

    /**
     * Send a standardized paginated success response (data: array, pagination: object at root level)
     */
    paginatedSuccess(status, message, items = [], pagination = {}, headers = {}) {
        return paginatedResponse(status, message, items, pagination, headers);
    }

    /**
     * Send a standardized error response
     */
    error(status, message, errors = null, headers = {}) {
        return errorResponse(status, message, errors, headers);
    }

    throwError(status, message, errors = null) {
        throw new AppError(message, status, errors);
    }

    handleError(error, req, context = 'Controller') {
        if (error?.isOperational) return this.error(error.statusCode, error.message, error.errors);
        getLogger(req?.requestId).error({ err: error }, `[${context}] Unexpected error`);
        return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
    }
}

export default Controller;
