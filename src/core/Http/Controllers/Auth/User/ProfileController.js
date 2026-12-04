import User from '@/core/Models/User.js';
import { BaseAuthService, UserAuthService, UserProfileService } from '@/core/Services/Auth/index.js';
import { HTTP_STATUS, RESPONSE_MESSAGES, STATUS } from '@/core/Constants/index.js';
import { uploadToCloudinary } from '@/core/Helpers/cloudinary.js';
import { getBusinessById, getBusinessByUserId, getPackageBy, getUserById, updateById, itemsFormate, transformAuthResponse, userAuthResponse, itemBusinessPayload } from '@/core/Helpers/index.js';
import Controller from '@/core/Controllers/Controller.js';
import UserEvents from '@/core/Events/UserEvents.js';

import CacheService from '@/core/Services/CacheService.js';
import SOSService from '@/core/Services/General/SOSService.js';
import { getLogger } from '@/core/Lib/logger.js';
import { NOTIFICATION } from '@/core/Constants/notification.js';

class ProfileController extends Controller {

    async getProfile(req) {
        try {
            const userId = req.user.id;
            const user = await getUserById(userId);
            if (!user) return this.error(HTTP_STATUS.NOT_FOUND, RESPONSE_MESSAGES.USER.NOT_FOUND);
            const result = await userAuthResponse(user);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.SUCCESS.FETCHED, result);
        } catch (error) {
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
        }
    }

    async toggleAccountStatus(req) {
        try {
            const { status } = req.payload;
            if (typeof status !== 'boolean') return this.error(HTTP_STATUS.BAD_REQUEST, RESPONSE_MESSAGES.ERROR.INVALID_REQUEST);

            const user = await getUserById(req.user.id, 'status isVerified');
            if (!user) return this.error(HTTP_STATUS.NOT_FOUND, RESPONSE_MESSAGES.ERROR.NOT_FOUND);
            if ([STATUS.BLOCKED, STATUS.SUSPENDED, STATUS.DELETED].includes(user.status)) return this.error(HTTP_STATUS.FORBIDDEN, RESPONSE_MESSAGES.ERROR.FORBIDDEN);

            const newStatus = status ? (user.isVerified ? STATUS.ACTIVE : STATUS.PENDING) : STATUS.INACTIVE;
            await updateById(User, req.user.id, { status: newStatus });

            try {
                await CacheService.del(`user:profile:${req.user.id}`);
                await CacheService.del(`user:profile:full:${req.user.id}`);
                await CacheService.del(`user:profile:check:${req.user.id}`);
            } catch (cacheError) {
                getLogger().warn({ err: cacheError, userId: req.user.id }, '[ProfileController:toggleStatus] Cache invalidation failed');
            }
            const message = newStatus === STATUS.ACTIVE ? RESPONSE_MESSAGES.AUTH.ACTIVATED : (newStatus === STATUS.INACTIVE ? RESPONSE_MESSAGES.AUTH.DEACTIVATED : RESPONSE_MESSAGES.SUCCESS.UPDATED);
            return this.success(HTTP_STATUS.OK, message);
        } catch (error) {
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, error.message);
        }
    }

    async updateProfile(req) {
        try {
            const body = req.payload;
            const allowedFields = ['name', 'phone', 'gender', 'dateOfBirth', 'bloodGroup', 'designation', 'bio', 'website', 'socialLinks', 'emergencyContacts', 'address', 'preferences', 'profileImage', 'expertise', 'medicalConditions', 'experience'];
            const updates = {};
            Object.keys(body).forEach(key => {
                if (allowedFields.includes(key) && body[key] !== undefined) updates[key] = body[key];
            });

            // 3. Emergency contacts normalization
            if (updates.emergencyContacts && !Array.isArray(updates.emergencyContacts)) updates.emergencyContacts = [updates.emergencyContacts];
            if (typeof updates.expertise === 'string') updates.expertise = updates.expertise.split(',').map(item => item.trim()).filter(Boolean);
            if (typeof updates.medicalConditions === 'string') updates.medicalConditions = updates.medicalConditions.split(',').map(item => item.trim()).filter(Boolean);
            if (updates.experience !== undefined) updates.experience = Number(updates.experience) || 0;

            // 5. Notifications boolean normalization
            if (updates.preferences?.notifications) {
                updates.preferences = {
                    ...updates.preferences,
                    notifications: Object.fromEntries(
                        Object.entries(updates.preferences.notifications).map(([key, val]) => [key, [true, 'true', '1', 1].includes(val)])
                    )
                };
            }

            // 6. Delegate profile update to BaseAuthService for standardized response payload & Redis caching
            const updatedProfile = await BaseAuthService.updateUserProfile(req.user.id, updates);
            if (updatedProfile?.email) await UserEvents.emitAsync(NOTIFICATION.KEY.USER.PROFILE.UPDATED, { identifier: updatedProfile.email, details: updatedProfile });
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.USER.UPDATED);
        } catch (error) {
            if (error?.isOperational) return this.error(error.statusCode, error.message);
            getLogger().error({ err: error, userId: req.user?.id }, '[ProfileController:updateProfile] Error');
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
        }
    }

    async updateProfileImage(req) {
        try {
            const file = req.payload?.profileImage;
            if (!file) return this.error(HTTP_STATUS.BAD_REQUEST, RESPONSE_MESSAGES.VALIDATION.REQUIRED_FIELDS);

            const result = await uploadToCloudinary(file, `profile/${req.user.id}`);
            const responseData = await BaseAuthService.updateUserProfile(req.user.id, { profileImage: result.url });
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.VENDOR.PERSONAL_AVATAR_UPDATED, responseData);
        } catch (error) {
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
        }
    }

    async getVendorProfile(req, { params }) {
        try {
            const userId = req.user.id;
            const vendorId = params.userId;
            const business = await getBusinessByUserId(vendorId);
            if (!business) return this.error(HTTP_STATUS.NOT_FOUND, RESPONSE_MESSAGES.VENDOR.NOT_FOUND);
            const businessId = business._id.toString();
            const categories = business.category;
            const packages = await getPackageBy({ vendor: businessId }) || {};
            const items = await itemsFormate(packages, categories, userId);
            const responseData = {
                ...itemBusinessPayload(business),
                items
            };
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.VENDOR.FETCHED, responseData);
        } catch (error) {
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
        }
    }

    async getBusinessProfile(req, { params }) {
        try {
            const userId = req.user.id;
            const businessId = params.businessId;
            const business = await getBusinessById(businessId);
            if (!business) return this.error(HTTP_STATUS.NOT_FOUND, RESPONSE_MESSAGES.VENDOR.NOT_FOUND);
            const categories = business.category;
            const packages = await getPackageBy({ vendor: businessId }) || {};
            const items = await itemsFormate(packages, categories, userId);
            const responseData = {
                ...itemBusinessPayload(business),
                items
            };
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.VENDOR.FETCHED, responseData);
        } catch (error) {
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
        }
    }

    async upgradeToVendor(req) {
        try {
            if (!req.user?.id) return this.error(HTTP_STATUS.UNAUTHORIZED, RESPONSE_MESSAGES.AUTH.UNAUTHORIZED);
            const result = await UserAuthService.upgradeToVendor(req.user.id);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.AUTH.UPGRADED, result);
        } catch (error) {
            return this.error(HTTP_STATUS.BAD_REQUEST, error.message);
        }
    }

    async downgradeToTraveller(req) {
        try {
            if (!req.user?.id) return this.error(HTTP_STATUS.UNAUTHORIZED, RESPONSE_MESSAGES.AUTH.UNAUTHORIZED);
            const result = await UserAuthService.downgradeToTraveller(req.user.id);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.AUTH.DOWNGRADED, result);
        } catch (error) {
            return this.error(HTTP_STATUS.BAD_REQUEST, error.message);
        }
    }

    async updateEmergencyContacts(req) {
        try {
            const user = req.user;
            if (!user) return this.error(HTTP_STATUS.UNAUTHORIZED, RESPONSE_MESSAGES.AUTH.UNAUTHORIZED);

            const body = req.payload || {};

            let emergencyContacts = null;
            if (Array.isArray(body.emergencyContacts)) emergencyContacts = body.emergencyContacts;
            else if (Array.isArray(body.emergencyContact)) emergencyContacts = body.emergencyContact;

            if (!emergencyContacts) return this.error(HTTP_STATUS.BAD_REQUEST, 'emergencyContacts must be an array.');
            await SOSService.updateEmergencyContacts(user.id, emergencyContacts);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.SOS.CONTACTS_UPDATED);
        } catch (error) {
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
        }
    }

    async triggerSOS(req) {
        try {
            const location = req.payload;
            const alert = await SOSService.triggerSOS(req.user.id, location);
            return this.success(HTTP_STATUS.CREATED, RESPONSE_MESSAGES.SOS.ALERT_TRIGGERED, alert);
        } catch (error) {
            return this.error(HTTP_STATUS.INTERNAL_SERVER_ERROR, RESPONSE_MESSAGES.ERROR.SERVER_ERROR);
        }
    }

    async checkProfile(req) {
        try {
            const userId = this.ensureAuth(req);
            const result = await UserProfileService.checkProfile(userId);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.VENDOR.FETCHED, result);
        } catch (error) {
            return this.handleError(error, req, 'ProfileController:checkProfile');
        }
    }
}

const profileController = new ProfileController();
export default profileController;
