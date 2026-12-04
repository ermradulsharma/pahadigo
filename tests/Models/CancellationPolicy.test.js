import CancellationPolicy from '@/models/CancellationPolicy.js';
import Package from '@/models/Package.js';
import { cleanDatabase, generateId } from '../Helpers/testUtils.js';

describe('Industry Standard: CancellationPolicy Data Structure', () => {
    beforeEach(async () => {
        await cleanDatabase();
    });

    it('[Success] should create an admin cancellation policy with sorted refund rules', async () => {
        const policy = await CancellationPolicy.create({
            name: 'Moderate Cancellation',
            type: 'moderate',
            summary: 'Free cancellation up to 7 days prior, 50% up to 48 hours.',
            freeCancellationHours: 168,
            isSystem: true,
            rules: [
                { hoursBeforeStart: 48, refundPercentage: 50, label: '48h to 7 days before' },
                { hoursBeforeStart: 168, refundPercentage: 100, label: 'More than 7 days before' },
                { hoursBeforeStart: 0, refundPercentage: 0, label: 'Less than 48 hours before' }
            ]
        });

        expect(policy).toBeDefined();
        expect(policy.slug).toBe('moderate-cancellation');
        expect(policy.isRefundable).toBe(true);
        expect(policy.rules.map(r => r.hoursBeforeStart)).toEqual([168, 48, 0]);
    });

    it('[Success] should clear rules when policy is non-refundable', async () => {
        const policy = await CancellationPolicy.create({
            name: 'Non-Refundable Saver',
            type: 'non_refundable',
            isRefundable: false,
            freeCancellationHours: 24,
            rules: [{ hoursBeforeStart: 24, refundPercentage: 50 }]
        });

        expect(policy.isRefundable).toBe(false);
        expect(policy.freeCancellationHours).toBe(0);
        expect(policy.rules).toHaveLength(0);
    });

    it('[Success] should enforce unique slug across cancellation policies', async () => {
        await CancellationPolicy.init();

        const first = await CancellationPolicy.create({
            name: 'Weekend Special',
            type: 'custom'
        });
        expect(first.slug).toBe('weekend-special');

        let err;
        try {
            await CancellationPolicy.create({ name: 'Weekend Special', type: 'custom' });
        } catch (e) {
            err = e;
        }
        expect(err).toBeDefined();
        expect(err.code).toBe(11000);
    });

    it('[Failure] should reject invalid type enum and out-of-range refundPercentage', async () => {
        const invalidPolicy = new CancellationPolicy({
            name: 'Invalid Policy',
            type: 'invalid_tier',
            rules: [{ hoursBeforeStart: 24, refundPercentage: 150 }]
        });

        let err;
        try {
            await invalidPolicy.validate();
        } catch (e) {
            err = e;
        }

        expect(err).toBeDefined();
        expect(err.errors.type).toBeDefined();
        expect(err.errors['rules.0.refundPercentage']).toBeDefined();
    });

    it('[Integration] should allow different vendors to choose different policies per package item', async () => {
        const flexible = await CancellationPolicy.create({
            name: 'Flexible',
            type: 'flexible',
            freeCancellationHours: 24,
            rules: [{ hoursBeforeStart: 24, refundPercentage: 100 }]
        });

        const strict = await CancellationPolicy.create({
            name: 'Strict',
            type: 'strict',
            freeCancellationHours: 360,
            rules: [{ hoursBeforeStart: 360, refundPercentage: 100 }]
        });

        const pkg = await Package.create({
            user: generateId(),
            vendor: generateId(),
            homestay: [{
                title: 'Mountain View Cottage',
                slug: 'mountain-view-cottage',
                policies: {
                    cancellationPolicy: [{
                        id: flexible._id,
                        name: flexible.name,
                        slug: flexible.slug
                    }],
                    customCancellationPolicy: 'Free cancellation up to 24 hours before check-in'
                }
            }],
            trekking: [{
                title: 'Kedarkantha Trek',
                slug: 'kedarkantha-trek',
                policies: {
                    cancellationPolicy: [{
                        id: strict._id,
                        name: strict.name,
                        slug: strict.slug
                    }]
                }
            }]
        });

        expect(pkg.homestay[0].policies.cancellationPolicy[0].id.toString()).toBe(flexible._id.toString());
        expect(pkg.trekking[0].policies.cancellationPolicy[0].id.toString()).toBe(strict._id.toString());
    });
});
