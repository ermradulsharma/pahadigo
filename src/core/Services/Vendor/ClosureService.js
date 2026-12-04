import VendorClosure from '@/core/Models/VendorClosure.js';
import Vendor from '@/core/Models/Vendor.js';
import { RESPONSE_MESSAGES } from '@/core/Constants/index.js';
import CacheService from '@/core/Services/CacheService.js';
import AppError from '@/core/Errors/AppError.js';
import { getBusinessByUserId, getVendorClosuresBy, getVendorClosureBy, updateById, getBusinessBy } from '@/core/Helpers/queryHelpers.js';

class ClosureService {
    async invalidateVendorCaches(userId, vendorId = null) {
        await CacheService.del('admin:vendors:all');
        await CacheService.del('admin:dashboard:stats');
        if (userId) {
            await CacheService.del(`admin:vendors:${userId}`);
            await CacheService.del(`user:profile:${userId}`);
        }
        if (vendorId) {
            await CacheService.del(`admin:vendors:${vendorId}`);
        }
    }

    async getClosurePeriods(userId) {
        return await getVendorClosuresBy({ user: userId, isActive: true }, 'vendor startDate endDate reason isActive');
    }

    async addClosurePeriod(userId, data) {
        const business = await getBusinessBy({ user: userId, deletedAt: null });
        if (!business) throw AppError.notFound(RESPONSE_MESSAGES.VENDOR.NOT_FOUND);
        const businessId = business._id.toString();
        const closure = await VendorClosure.create({
            vendor: businessId,
            user: userId,
            startDate: data.startDate,
            endDate: data.endDate,
            reason: data.reason,
            isActive: true
        });

        await this.invalidateVendorCaches(userId, business._id);
        return closure;
    }

    async updateClosurePeriod(userId, closureId, updateData) {
        const existing = await getVendorClosureBy({ _id: closureId, user: userId }, '', null, { lean: false });
        if (!existing) throw AppError.notFound(RESPONSE_MESSAGES.CLOSURE.NOT_FOUND);

        if (updateData.startDate) existing.startDate = updateData.startDate;
        if (updateData.endDate) existing.endDate = updateData.endDate;
        if (updateData.reason) existing.reason = updateData.reason;
        if (updateData.isActive) existing.isActive = updateData.isActive;

        const saved = await existing.save();
        await this.invalidateVendorCaches(userId, saved.vendor);
        return saved;
    }

    async deleteClosurePeriod(userId, closureId) {
        const res = await VendorClosure.findOneAndDelete({ _id: closureId, user: userId });
        if (!res) throw AppError.notFound(RESPONSE_MESSAGES.CLOSURE.NOT_FOUND);
        await this.invalidateVendorCaches(userId, res.vendor);
        return res;
    }
}

export default new ClosureService();
