import BusinessService from '@/core/Services/Vendor/BusinessService.js';
import { getBusinessById, getBusinessByUserId, getBusinessByIdAndUserId } from '@/core/Helpers/queryHelpers.js';
import { HTTP_STATUS, RESPONSE_MESSAGES, STATUS } from '@/core/Constants/index.js';
import { handleFormDataImageUpload } from '@/core/Helpers/cloudinary.js';
import { businessAuthResponse, businessDetailsFormat } from '@/core/Helpers/businessHelper.js';
import { userBusinessProfileById } from '@/core/Helpers/userProfileHelper.js';
import Controller from '@/core/Controllers/Controller.js';
import BusinessEvents from '@/events/BusinessEvents.js';
import { NOTIFICATION } from '@/core/Constants/notification.js';
import { getLogger } from '@/core/Lib/logger';

/**
 * BusinessController (Vendor Role) - Specialized management of
 * Core Business Identity and Platform Availability status.
 */
class BusinessController extends Controller {

    /**
     * Private Helper: Prepare request payload & process optional profile image upload (DRY)
     */
    async _prepareProfileBody(req) {
        const body = req.payload || {};
        const profileImage = await handleFormDataImageUpload(req.formDataBody, 'profile_image', `vendor_profiles/${req.user.id}`);
        if (profileImage) body.profileImage = profileImage;
        return body;
    }

    // GET /vendor/business/profile
    async getProfile(req) {
        try {
            const userId = this.ensureAuth(req);
            const user = await userBusinessProfileById(userId);
            if (!user) return this.error(HTTP_STATUS.NOT_FOUND, RESPONSE_MESSAGES.USER.NOT_FOUND);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.VENDOR.FETCHED, user);
        } catch (error) {
            getLogger().error({ err: error }, 'Get Business Profile Error');
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
        }
    }

    // POST /vendor/business/profile/create
    async createProfile(req) {
        try {
            const userId = this.ensureAuth(req);
            const body = req.payload;
            // const existingProfile = await getBusinessByUserId(userId);
            // if (existingProfile) return this.error(HTTP_STATUS.ALREADY_EXIST, RESPONSE_MESSAGES.VENDOR.PROFILE_ALREADY_EXISTS);
            const result = await BusinessService.syncBusinessProfile(userId, body);
            if (result.email) await BusinessEvents.emitAsync(NOTIFICATION.KEY.BUSINESS.PROFILE_CREATED, { identifier: result.email, details: result });
            return this.success(HTTP_STATUS.CREATED, RESPONSE_MESSAGES.VENDOR.PROFILE_INITIATED, result);
        } catch (error) {
            getLogger().error({ err: error }, 'Create Business Profile Error');
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
        }
    }

    // PATCH /vendor/business/profile/update/:id
    async updateProfile(req) {
        try {
            const body = req.payload;
            const userId = this.ensureAuth(req);
            const result = await BusinessService.syncBusinessProfile(userId, body);
            if (!result) return this.error(HTTP_STATUS.NOT_FOUND, RESPONSE_MESSAGES.VENDOR.NOT_FOUND);
            if (result.email) await BusinessEvents.emitAsync(NOTIFICATION.KEY.BUSINESS.PROFILE_UPDATED, { identifier: result.email, details: result });
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.VENDOR.PROFILE_UPDATED, result);
        } catch (error) {
            getLogger().error({ err: error }, 'Update Business Profile Error');
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
        }
    }

    // PATCH /vendor/business/profile/deactivate/:id
    // PATCH /vendor/business/profile/activate/:id
    async updateBusinessProfileStatus(req, { params }) {
        try {
            const userId = this.ensureAuth(req);
            const { status } = req.payload;
            if (![STATUS.ACTIVE, STATUS.INACTIVE].includes(status)) return this.error(HTTP_STATUS.BAD_REQUEST, RESPONSE_MESSAGES.VENDOR.INVALID_STATUS);
            const result = await BusinessService.updateBusinessStatus(userId, params?.id, status);
            if (!result) return this.error(HTTP_STATUS.NOT_FOUND, RESPONSE_MESSAGES.VENDOR.NOT_FOUND);
            const statusType = result?.businessProfile?.status === STATUS.ACTIVE ? NOTIFICATION.KEY.BUSINESS.PROFILE_ACTIVATED : NOTIFICATION.KEY.BUSINESS.PROFILE_DEACTIVATED;
            if (statusType && result.email) {
                await BusinessEvents.emitAsync(statusType, { identifier: result.email, details: result });
            }
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.VENDOR.STATUS_UPDATED);
        } catch (error) {
            getLogger().error({ err: error }, 'Update Business Profile Status Error');
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
        }
    }

    // DELETE /vendor/business/profile/delete/:id
    async deleteProfile(req, { params }) {
        try {
            const userId = this.ensureAuth(req);
            const result = await BusinessService.removeBusinessProfile(userId, params?.id);
            if (!result) return this.error(HTTP_STATUS.NOT_FOUND, RESPONSE_MESSAGES.VENDOR.NOT_FOUND);
            if (result.email) await BusinessEvents.emitAsync(NOTIFICATION.KEY.BUSINESS.PROFILE_DELETED, { identifier: result.email, details: result });
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.VENDOR.PROFILE_DELETED);
        } catch (error) {
            getLogger().error({ err: error }, 'Delete Business Profile Status Error');
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
        }
    }

    // PATCH /vendor/business/profile/status/:id
    async updateOperatingStatus(req, { params }) {
        try {
            const body = req.payload;
            const businessId = params.id;
            const userId = this.ensureAuth(req);
            const isOperating = body.isOperating === true || body.isOperating === 'true';
            const result = await BusinessService.toggleOperatingStatus(userId, isOperating, businessId);
            if (!result) return this.error(HTTP_STATUS.NOT_FOUND, RESPONSE_MESSAGES.VENDOR.NOT_FOUND);

            if (result.email) await BusinessEvents.emitAsync(NOTIFICATION.KEY.BUSINESS.OPERATING_STATUS_UPDATED, { identifier: result.email, details: result });
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.VENDOR.OPERATING_STATUS_UPDATED);
        } catch (error) {
            getLogger().error({ err: error }, 'Update Business Profile Operational Status Error');
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
        }
    }
}

const businessController = new BusinessController();
export default businessController;
