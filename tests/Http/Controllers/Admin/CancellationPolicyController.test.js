import { jest } from '@jest/globals';
import { HTTP_STATUS } from '@/core/Constants/index.js';
import { cleanDatabase, generateId } from '../../../Helpers/testUtils.js';

const { default: CancellationPolicyController } = await import('@/core/Http/Controllers/Admin/CancellationPolicyController.js');

const createControllerReq = ({ payload = undefined, jsonBody = null, user = null } = {}) => ({
    requestId: 'test-req-1',
    user,
    payload,
    json: async () => jsonBody
});

describe('Admin CancellationPolicyController', () => {
    beforeEach(async () => {
        await cleanDatabase();
        jest.clearAllMocks();
    });

    it('should create, list, fetch by id, update, and delete a cancellation policy', async () => {
        const adminId = generateId().toString();

        const createRes = await CancellationPolicyController.create(createControllerReq({
            user: { id: adminId, role: 'admin' },
            payload: {
                name: 'Himalayan Flex',
                type: 'flexible',
                summary: '100% refund up to 48 hours before start',
                isRefundable: true,
                freeCancellationHours: 48,
                rules: [{ hoursBeforeStart: 48, refundPercentage: 100, deductionFee: 0, label: '48+ hours' }]
            }
        }));
        const createdJson = await createRes.json();
        expect(createRes.status).toBe(HTTP_STATUS.CREATED);
        expect(createdJson.success).toBe(true);
        const policyId = createdJson.data.policy._id;

        const listRes = await CancellationPolicyController.getAll(createControllerReq());
        const listJson = await listRes.json();
        expect(listRes.status).toBe(HTTP_STATUS.OK);
        expect(listJson.data.policies).toHaveLength(1);

        const getRes = await CancellationPolicyController.getById(createControllerReq(), { params: { id: policyId } });
        const getJson = await getRes.json();
        expect(getRes.status).toBe(HTTP_STATUS.OK);
        expect(getJson.data.policy.name).toBe('Himalayan Flex');

        const updateRes = await CancellationPolicyController.update(createControllerReq({
            payload: { name: 'Himalayan Flex Plus', isActive: false }
        }), { params: { id: policyId } });
        const updateJson = await updateRes.json();
        expect(updateRes.status).toBe(HTTP_STATUS.OK);
        expect(updateJson.data.policy.slug).toBe('himalayan-flex-plus');
        expect(updateJson.data.policy.isActive).toBe(false);

        const deleteRes = await CancellationPolicyController.delete(createControllerReq(), { params: { id: policyId } });
        expect(deleteRes.status).toBe(HTTP_STATUS.OK);
    });

    it('should return 400 when name fails Zod validation and 409 on duplicate slug', async () => {
        const invalidRes = await CancellationPolicyController.create(createControllerReq({
            jsonBody: { name: 'A' }
        }));
        expect(invalidRes.status).toBe(HTTP_STATUS.BAD_REQUEST);

        await CancellationPolicyController.create(createControllerReq({
            payload: { name: 'Moderate Tier', type: 'moderate' }
        }));
        const duplicateRes = await CancellationPolicyController.create(createControllerReq({
            payload: { name: 'Moderate Tier', type: 'moderate' }
        }));
        expect(duplicateRes.status).toBe(HTTP_STATUS.ALREADY_EXIST);
    });

    it('should seed default presets via seed endpoint', async () => {
        const res = await CancellationPolicyController.seed(createControllerReq({
            user: { id: generateId().toString(), role: 'admin' }
        }));
        const json = await res.json();
        expect(res.status).toBe(HTTP_STATUS.OK);
        expect(json.data.result.upserted).toBe(4);
    });
});
