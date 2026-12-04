import mongoose from 'mongoose';
import CancellationPolicy from '@/core/Models/CancellationPolicy.js';
import { RESPONSE_MESSAGES, HTTP_STATUS } from '@/core/Constants/index.js';
import CacheService from '@/core/Services/CacheService.js';
import AppError from '@/core/Helpers/AppError.js';
import { slugify } from '@/core/Helpers/stringUtils.js';
import { getCancellationPoliciesBy, getCancellationPolicyBy } from '@/core/Helpers/queryHelpers.js';

const CACHE_KEY_ALL = 'admin:cancellation-policies:all';

const DEFAULT_PRESET_POLICIES = [
    {
        name: 'Flexible',
        slug: 'flexible',
        type: 'flexible',
        summary: '100% at 15d+, 90% at 7d+, 80% at 72h, 70% at 48h, 50% at 24h, 0% under 24h.',
        description: 'Customer-friendly policy with gradual deductions closer to travel: 100% refund at 15d+, 90% at 7d+, 80% at 72h, 70% at 48h, 50% at 24h, and 0% within 24 hours. Statutory weather or safety suspensions remain eligible for full refund.',
        isRefundable: true,
        isPlatformFeeRefundable: false,
        freeCancellationHours: 360,
        rules: [
            { hoursBeforeStart: 360, refundPercentage: 100, deductionFee: 0, label: '15d+ (360+ hours) before start' },
            { hoursBeforeStart: 168, refundPercentage: 90, deductionFee: 0, label: '7d+ (168–359 hours) before start' },
            { hoursBeforeStart: 72, refundPercentage: 80, deductionFee: 0, label: '72h to 7d before start' },
            { hoursBeforeStart: 48, refundPercentage: 70, deductionFee: 0, label: '48h to 72h before start' },
            { hoursBeforeStart: 24, refundPercentage: 50, deductionFee: 0, label: '24h to 48h before start' },
            { hoursBeforeStart: 0, refundPercentage: 0, deductionFee: 0, label: 'Less than 24h before start' }
        ],
        isSystem: true,
        isDefault: false,
        sortOrder: 1,
        isActive: true
    },
    {
        name: 'Moderate',
        slug: 'moderate',
        type: 'moderate',
        summary: '95% at 15d+, 75% at 7d+, 50% at 72h, 25% at 48h, 10% at 24h, 0% under 24h.',
        description: 'Standard balanced Tripdhara policy: 95% refund at 15d+, 75% at 7d+, 50% at 72h, 25% at 48h, 10% at 24h, and non-refundable within 24 hours.',
        isRefundable: true,
        isPlatformFeeRefundable: false,
        freeCancellationHours: 0,
        rules: [
            { hoursBeforeStart: 360, refundPercentage: 95, deductionFee: 0, label: '15d+ (360+ hours) before start' },
            { hoursBeforeStart: 168, refundPercentage: 75, deductionFee: 0, label: '7d+ (168–359 hours) before start' },
            { hoursBeforeStart: 72, refundPercentage: 50, deductionFee: 0, label: '72h to 7d before start' },
            { hoursBeforeStart: 48, refundPercentage: 25, deductionFee: 0, label: '48h to 72h before start' },
            { hoursBeforeStart: 24, refundPercentage: 10, deductionFee: 0, label: '24h to 48h before start' },
            { hoursBeforeStart: 0, refundPercentage: 0, deductionFee: 0, label: 'Less than 24h before start' }
        ],
        isSystem: true,
        isDefault: true,
        sortOrder: 2,
        isActive: true
    },
    {
        name: 'Strict',
        slug: 'strict',
        type: 'strict',
        summary: '80% at 15d+, 50% at 7d+, 25% at 72h, 0% at 48h/24h/under 24h.',
        description: 'Designed for multi-day mountain treks, Chardham tours, and peak-season bookings with advance permit commitments. 80% refund at 15d+, 50% at 7d+, 25% at 72h+, and 0% within 48 hours.',
        isRefundable: true,
        isPlatformFeeRefundable: false,
        freeCancellationHours: 0,
        rules: [
            { hoursBeforeStart: 360, refundPercentage: 80, deductionFee: 0, label: '15d+ (360+ hours) before start' },
            { hoursBeforeStart: 168, refundPercentage: 50, deductionFee: 0, label: '7d+ (168–359 hours) before start' },
            { hoursBeforeStart: 72, refundPercentage: 25, deductionFee: 0, label: '72h to 7d before start' },
            { hoursBeforeStart: 48, refundPercentage: 0, deductionFee: 0, label: '48h to 72h before start' },
            { hoursBeforeStart: 24, refundPercentage: 0, deductionFee: 0, label: '24h to 48h before start' },
            { hoursBeforeStart: 0, refundPercentage: 0, deductionFee: 0, label: 'Less than 24h before start' }
        ],
        isSystem: true,
        isDefault: false,
        sortOrder: 3,
        isActive: true
    },
    {
        name: 'Non-Refundable',
        slug: 'non-refundable',
        type: 'non_refundable',
        summary: '0% refund after booking confirmation (except statutory force majeure).',
        description: 'Applies to discounted, last-minute, or non-transferable permit packages. Bookings cannot be refunded once confirmed, except during official government road closures or weather red alerts.',
        isRefundable: false,
        isPlatformFeeRefundable: false,
        freeCancellationHours: 0,
        rules: [],
        isSystem: true,
        isDefault: false,
        sortOrder: 4,
        isActive: true
    }
];

/**
 * CancellationPolicyService (Admin Role)
 * Manages admin-created cancellation policies that vendors freely choose per package item.
 */
class CancellationPolicyService {

    async _invalidateCaches() {
        await CacheService.delete(CACHE_KEY_ALL);
        await CacheService.deletePattern('vendor:cancellation-policies:*');
    }

    _assertValidId(id) {
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            throw AppError.badRequest(RESPONSE_MESSAGES.VALIDATION.INVALID_ID);
        }
    }

    async listPolicies() {
        const cached = await CacheService.get(CACHE_KEY_ALL);
        if (cached) return cached;

        const policies = await getCancellationPoliciesBy(
            { deletedAt: null },
            '',
            null,
            { sortOrder: 1, createdAt: -1 }
        );

        await CacheService.set(CACHE_KEY_ALL, policies, 300);
        return policies;
    }

    async getPolicyById(id) {
        this._assertValidId(id);
        const policy = await getCancellationPolicyBy({ _id: id, deletedAt: null });
        if (!policy) throw AppError.notFound(RESPONSE_MESSAGES.POLICY.NOT_FOUND);
        return policy;
    }

    async createPolicy(data, adminUserId = null) {
        const normalizedSlug = data.slug
            ? slugify(data.slug).replace(/^-+|-+$/g, '')
            : slugify(data.name).replace(/^-+|-+$/g, '');

        if (!normalizedSlug) {
            throw AppError.badRequest(RESPONSE_MESSAGES.VALIDATION.REQUIRED_FIELDS);
        }

        const existing = await getCancellationPolicyBy({ slug: normalizedSlug });
        if (existing && !existing.deletedAt) {
            throw new AppError(RESPONSE_MESSAGES.ERROR.ALREADY_EXISTS, HTTP_STATUS.ALREADY_EXIST);
        }

        if (data.isDefault) {
            await CancellationPolicy.updateMany(
                { deletedAt: null, isDefault: true },
                { $set: { isDefault: false } }
            );
        }

        const payload = {
            ...data,
            slug: normalizedSlug,
            createdBy: adminUserId || null,
            deletedAt: null
        };

        let policy;
        if (existing && existing.deletedAt) {
            // Revive soft-deleted policy cleanly without violating unique slug index
            const restored = await CancellationPolicy.findById(existing._id);
            Object.assign(restored, payload);
            await restored.save();
            policy = restored;
        } else {
            policy = await CancellationPolicy.create(payload);
        }

        await this._invalidateCaches();
        return policy.toObject ? policy.toObject() : policy;
    }

    async updatePolicy(id, data) {
        this._assertValidId(id);
        const policy = await CancellationPolicy.findOne({ _id: id, deletedAt: null });
        if (!policy) throw AppError.notFound(RESPONSE_MESSAGES.POLICY.NOT_FOUND);

        if (data.isDefault === true) {
            await CancellationPolicy.updateMany(
                { _id: { $ne: policy._id }, deletedAt: null, isDefault: true },
                { $set: { isDefault: false } }
            );
        }

        Object.assign(policy, data);
        if (data.name && !data.slug) {
            policy.slug = slugify(data.name).replace(/^-+|-+$/g, '');
        } else if (data.slug) {
            policy.slug = slugify(data.slug).replace(/^-+|-+$/g, '');
        }

        await policy.save();
        await this._invalidateCaches();
        return policy.toObject ? policy.toObject() : policy;
    }

    async deletePolicy(id) {
        this._assertValidId(id);
        const policy = await CancellationPolicy.findOne({ _id: id, deletedAt: null });
        if (!policy) throw AppError.notFound(RESPONSE_MESSAGES.POLICY.NOT_FOUND);

        if (policy.isSystem) {
            throw AppError.badRequest('System preset policies cannot be deleted; deactivate it instead.');
        }

        policy.deletedAt = new Date();
        policy.isActive = false;
        policy.isDefault = false;
        await policy.save();

        await this._invalidateCaches();
        return policy.toObject ? policy.toObject() : policy;
    }

    async seedDefaultPolicies(adminUserId = null) {
        const operations = DEFAULT_PRESET_POLICIES.map(preset => {
            const { isDefault, isActive, ...templateFields } = preset;
            return {
                updateOne: {
                    filter: { slug: preset.slug },
                    update: {
                        $set: {
                            ...templateFields,
                            deletedAt: null
                        },
                        $setOnInsert: {
                            isDefault,
                            isActive,
                            createdBy: adminUserId || null
                        }
                    },
                    upsert: true
                }
            };
        });

        const result = await CancellationPolicy.bulkWrite(operations);
        await this._invalidateCaches();
        return {
            matched: result.matchedCount ?? 0,
            upserted: result.upsertedCount ?? 0
        };
    }
}

export default new CancellationPolicyService();
