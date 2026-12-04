import { jest } from '@jest/globals';
import CancellationPolicy from '@/core/Models/CancellationPolicy.js';
import { cleanDatabase, generateId } from '../../Helpers/testUtils.js';

jest.unstable_mockModule('@/core/Services/CacheService.js', () => ({
    default: {
        get: jest.fn().mockResolvedValue(null),
        set: jest.fn().mockResolvedValue(true),
        delete: jest.fn().mockResolvedValue(true),
        del: jest.fn().mockResolvedValue(true),
        deletePattern: jest.fn().mockResolvedValue(true)
    }
}));

const { default: CancellationPolicyService } = await import('@/core/Services/Admin/CancellationPolicyService.js');
const { default: CacheService } = await import('@/core/Services/CacheService.js');

describe('Admin CancellationPolicyService', () => {
    beforeEach(async () => {
        await cleanDatabase();
        jest.clearAllMocks();
        CacheService.get.mockResolvedValue(null);
    });

    it('should create a cancellation policy, enforce single default, and invalidate caches', async () => {
        const adminId = generateId();
        const first = await CancellationPolicyService.createPolicy({
            name: 'Balanced 7d',
            type: 'moderate',
            isDefault: true,
            rules: [
                { hoursBeforeStart: 168, refundPercentage: 100, label: '7+ days prior' }
            ]
        }, adminId);

        expect(first.slug).toBe('balanced-7d');
        expect(first.isDefault).toBe(true);
        expect(first.createdBy.toString()).toBe(adminId.toString());

        const second = await CancellationPolicyService.createPolicy({
            name: 'Flexible 24h',
            type: 'flexible',
            isDefault: true,
            rules: [
                { hoursBeforeStart: 24, refundPercentage: 100, label: '24+ hours prior' }
            ]
        }, adminId);

        const refreshedFirst = await CancellationPolicy.findById(first._id).lean();
        expect(refreshedFirst.isDefault).toBe(false);
        expect(second.isDefault).toBe(true);
        expect(CacheService.delete).toHaveBeenCalledWith('admin:cancellation-policies:all');
        expect(CacheService.deletePattern).toHaveBeenCalledWith('vendor:cancellation-policies:*');
    });

    it('should list active policies and return cached response when present', async () => {
        await CancellationPolicyService.createPolicy({
            name: 'Early Bird',
            type: 'strict',
            sortOrder: 1
        });

        const freshList = await CancellationPolicyService.listPolicies();
        expect(freshList).toHaveLength(1);
        expect(CacheService.set).toHaveBeenCalledWith('admin:cancellation-policies:all', freshList, 300);

        CacheService.get.mockResolvedValueOnce([{ name: 'Cached Policy' }]);
        const cachedList = await CancellationPolicyService.listPolicies();
        expect(cachedList).toEqual([{ name: 'Cached Policy' }]);
    });

    it('should update a policy and regenerate slug if name changed without explicit slug', async () => {
        const created = await CancellationPolicyService.createPolicy({
            name: 'Standard Policy',
            type: 'custom'
        });

        const updated = await CancellationPolicyService.updatePolicy(created._id.toString(), {
            name: 'Peak Season Policy',
            isActive: false
        });

        expect(updated.name).toBe('Peak Season Policy');
        expect(updated.slug).toBe('peak-season-policy');
        expect(updated.isActive).toBe(false);
    });

    it('should soft-delete custom policies and block deleting system preset policies', async () => {
        const custom = await CancellationPolicyService.createPolicy({
            name: 'Custom Promo',
            type: 'custom',
            isSystem: false
        });

        await CancellationPolicyService.deletePolicy(custom._id.toString());
        const deletedDoc = await CancellationPolicy.findById(custom._id).lean();
        expect(deletedDoc.deletedAt).not.toBeNull();
        expect(deletedDoc.isActive).toBe(false);

        const listAfterDelete = await CancellationPolicyService.listPolicies();
        expect(listAfterDelete).toHaveLength(0);

        await CancellationPolicyService.seedDefaultPolicies();
        const presets = await CancellationPolicyService.listPolicies();
        expect(presets).toHaveLength(4);

        const systemPreset = presets.find((p) => p.slug === 'moderate');
        expect(systemPreset.isDefault).toBe(true);
        expect(systemPreset.rules.map(r => r.hoursBeforeStart)).toEqual([360, 168, 72, 48, 24, 0]);
        expect(systemPreset.rules.map(r => r.refundPercentage)).toEqual([95, 75, 50, 25, 10, 0]);

        const flexiblePreset = presets.find((p) => p.slug === 'flexible');
        expect(flexiblePreset.rules.map(r => r.hoursBeforeStart)).toEqual([360, 168, 72, 48, 24, 0]);
        expect(flexiblePreset.rules.map(r => r.refundPercentage)).toEqual([100, 90, 80, 70, 50, 0]);

        const strictPreset = presets.find((p) => p.slug === 'strict');
        expect(strictPreset.freeCancellationHours).toBe(0);
        expect(strictPreset.rules.map(r => r.hoursBeforeStart)).toEqual([360, 168, 72, 48, 24, 0]);
        expect(strictPreset.rules.map(r => r.refundPercentage)).toEqual([80, 50, 25, 0, 0, 0]);

        await CancellationPolicyService.updatePolicy(strictPreset._id.toString(), { isActive: false });
        await CancellationPolicyService.seedDefaultPolicies();
        const strictAfterReseed = await CancellationPolicyService.getPolicyById(strictPreset._id.toString());
        expect(strictAfterReseed.isActive).toBe(false);

        await expect(CancellationPolicyService.deletePolicy(systemPreset._id.toString()))
            .rejects.toThrow('System preset policies cannot be deleted');
    });

    it('should throw 400 for invalid ObjectId and 404 for missing policy', async () => {
        await expect(CancellationPolicyService.getPolicyById('not-an-id'))
            .rejects.toThrow();

        await expect(CancellationPolicyService.getPolicyById(generateId().toString()))
            .rejects.toThrow();
    });
});
