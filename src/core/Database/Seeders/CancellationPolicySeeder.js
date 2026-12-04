import CancellationPolicy from '../../Models/CancellationPolicy.js';

const DEFAULT_CANCELLATION_POLICIES = [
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

export const seedCancellationPolicies = async () => {
    const operations = DEFAULT_CANCELLATION_POLICIES.map((preset) => {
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
                        isActive
                    }
                },
                upsert: true
            }
        };
    });

    const result = await CancellationPolicy.bulkWrite(operations);
    return {
        matched: result.matchedCount ?? 0,
        upserted: result.upsertedCount ?? 0
    };
};

export default seedCancellationPolicies;
