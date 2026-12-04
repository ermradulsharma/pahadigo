import CancellationPolicyService from '@/core/Services/Admin/CancellationPolicyService.js';
import { HTTP_STATUS, RESPONSE_MESSAGES } from '@/core/Constants/index.js';
import Controller from '@/core/Controllers/Controller.js';
import { schemas, validate } from '@/core/Helpers/validation.js';
import AppError from '@/core/Helpers/AppError.js';
import { getLogger } from '@/core/Lib/logger.js';

/**
 * CancellationPolicyController (Admin Role)
 * Manages selectable cancellation policies that vendors attach when creating package items.
 */
class CancellationPolicyController extends Controller {

    _handleError(error, req, context = 'CancellationPolicyController') {
        if (error?.code === 11000) {
            return this.error(HTTP_STATUS.ALREADY_EXIST, RESPONSE_MESSAGES.ERROR.ALREADY_EXISTS);
        }
        if (error instanceof AppError || error?.isOperational) {
            return this.error(error.statusCode, error.message);
        }
        getLogger(req?.requestId).error({ err: error }, `[${context}] Unexpected error`);
        return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
    }

    async _resolvePayload(req, schema) {
        if (req.payload !== undefined) return req.payload;
        const rawBody = await req.json();
        const { success, data, error } = validate(schema, rawBody);
        if (!success) throw new AppError(error, HTTP_STATUS.BAD_REQUEST);
        return data;
    }

    // GET /admin/cancellation-policies
    async getAll(req) {
        try {
            const policies = await CancellationPolicyService.listPolicies();
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.POLICY.FETCHED, { policies });
        } catch (error) {
            return this._handleError(error, req, 'getAll');
        }
    }

    // GET /admin/cancellation-policies/:id
    async getById(req, { params } = {}) {
        try {
            const id = params?.id;
            if (!id) return this.error(HTTP_STATUS.BAD_REQUEST, RESPONSE_MESSAGES.VALIDATION.ID_REQUIRED);
            const policy = await CancellationPolicyService.getPolicyById(id);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.POLICY.FETCHED, { policy });
        } catch (error) {
            return this._handleError(error, req, 'getById');
        }
    }

    // POST /admin/cancellation-policies
    async create(req) {
        try {
            const data = await this._resolvePayload(req, schemas.cancellationPolicy);
            const adminUserId = req.user?.id || null;
            const policy = await CancellationPolicyService.createPolicy(data, adminUserId);
            return this.success(HTTP_STATUS.CREATED, RESPONSE_MESSAGES.POLICY.CREATED, { policy });
        } catch (error) {
            return this._handleError(error, req, 'create');
        }
    }

    // PUT & PATCH /admin/cancellation-policies/:id
    async update(req, { params } = {}) {
        try {
            const id = params?.id;
            if (!id) return this.error(HTTP_STATUS.BAD_REQUEST, RESPONSE_MESSAGES.VALIDATION.ID_REQUIRED);
            const data = await this._resolvePayload(req, schemas.cancellationPolicyUpdate);
            const policy = await CancellationPolicyService.updatePolicy(id, data);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.POLICY.UPDATED, { policy });
        } catch (error) {
            return this._handleError(error, req, 'update');
        }
    }

    // DELETE /admin/cancellation-policies/:id
    async delete(req, { params } = {}) {
        try {
            const id = params?.id;
            if (!id) return this.error(HTTP_STATUS.BAD_REQUEST, RESPONSE_MESSAGES.VALIDATION.ID_REQUIRED);
            await CancellationPolicyService.deletePolicy(id);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.POLICY.DELETED);
        } catch (error) {
            return this._handleError(error, req, 'delete');
        }
    }

    // POST /admin/cancellation-policies/seed
    async seed(req) {
        try {
            const adminUserId = req.user?.id || null;
            const result = await CancellationPolicyService.seedDefaultPolicies(adminUserId);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.SUCCESS.SEED, { result });
        } catch (error) {
            return this._handleError(error, req, 'seed');
        }
    }
}

const cancellationPolicyController = new CancellationPolicyController();
export default cancellationPolicyController;
