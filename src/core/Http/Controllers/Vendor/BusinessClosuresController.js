import ClosureService from '@/core/Services/Vendor/ClosureService.js';
import BusinessService from '@/core/Services/Vendor/BusinessService.js';
import { HTTP_STATUS, RESPONSE_MESSAGES } from '@/core/Constants/index.js';
import Controller from '@/core/Controllers/Controller.js';
import { closurePayload } from '@/core/Helpers/businessHelper.js';

/**
 * BusinessClosuresController (Vendor Role) - Specialized management of
 * business shutdown periods and operational availability.
 */
class BusinessClosuresController extends Controller {

    // GET /vendor/business/closures
    async getClosures(req) {
        try {
            const userId = this.ensureAuth(req);
            const closures = await ClosureService.getClosurePeriods(userId);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.CLOSURE.FETCHED, closurePayload(closures));
        } catch (error) {
            return this.handleError(error, req, 'BusinessClosuresController:getClosures');
        }
    }

    // POST /vendor/business/closures
    async createClosurePeriods(req) {
        try {
            const userId = this.ensureAuth(req);
            const body = req.payload;
            const result = await ClosureService.addClosurePeriod(userId, body);
            return this.success(HTTP_STATUS.CREATED, RESPONSE_MESSAGES.CLOSURE.CREATEDs);
        } catch (error) {
            return this.handleError(error, req, 'BusinessClosuresController:createClosurePeriods');
        }
    }

    // PATCH /vendor/business/closures/:id
    async updateClosurePeriods(req, { params }) {
        try {
            const userId = this.ensureAuth(req);
            const { id } = this.ensureObjectId(params?.id);
            const body = req.payload;
            const result = await ClosureService.updateClosurePeriod(userId, id, body);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.CLOSURE.UPDATED, closurePayload(result));
        } catch (error) {
            return this.handleError(error, req, 'BusinessClosuresController:updateClosurePeriods');
        }
    }

    // DELETE /vendor/business/closures/:id
    async deleteClosurePeriods(req, { params }) {
        try {
            const userId = this.ensureAuth(req);
            const { id } = this.ensureObjectId(params?.id);
            await ClosureService.deleteClosurePeriod(userId, id);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.CLOSURE.DELETED);
        } catch (error) {
            return this.handleError(error, req, 'BusinessClosuresController:deleteClosurePeriods');
        }
    }
}

const businessClosuresController = new BusinessClosuresController();
export default businessClosuresController;
