import { jest } from '@jest/globals';

jest.unstable_mockModule('@/core/Models/CancellationPolicy.js', () => ({
    default: { bulkWrite: jest.fn() }
}));

const { default: seedCancellationPolicies } = await import('@/core/Database/Seeders/CancellationPolicySeeder.js');
const { default: CancellationPolicy } = await import('@/core/Models/CancellationPolicy.js');

describe('Industry Standard: CancellationPolicySeeder Logic', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('[Success] should seed default cancellation policy presets via bulkWrite', async () => {
        CancellationPolicy.bulkWrite.mockResolvedValue({ matchedCount: 0, upsertedCount: 4 });

        const result = await seedCancellationPolicies();

        expect(CancellationPolicy.bulkWrite).toHaveBeenCalledTimes(1);
        const ops = CancellationPolicy.bulkWrite.mock.calls[0][0];
        expect(ops).toHaveLength(4);
        expect(result.upserted).toBe(4);
    });

    it('[Failure] should throw error when bulkWrite fails', async () => {
        CancellationPolicy.bulkWrite.mockRejectedValue(new Error('BulkWrite Error'));
        await expect(seedCancellationPolicies()).rejects.toThrow('BulkWrite Error');
    });
});
