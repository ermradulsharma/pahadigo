import { PAYMENT_STATUS } from '@/core/Constants/index.js';

/**
 * Calculates real-time refundable amount for a booking based on its snapshotted cancellation policy
 * (or legacy >7d 100%, 48h-7d 50%, <48h 0% fallback).
 * - Only paid bookings are eligible for refund.
 * - Platform Charge (`pricing.serviceFee`) is non-refundable on customer-initiated cancellations
 *   unless `cancellationPolicy.isPlatformFeeRefundable` or `options.forceFullRefund` is true;
 *   refund percentage applies to `base + proportional GST` (`totalPaid - serviceFee`).
 * @param {Object} b - Lean or raw Booking object
 * @param {number|Date} [now=Date.now()] - Current timestamp for deterministic evaluation
 * @param {Object} [options] - Optional evaluation flags ({ forceFullRefund })
 * @returns {number} Real-time refundable amount (0 if unpaid or non-refundable)
 */
export const calculateCancellationRefund = (b, now = Date.now(), options = {}) => {
    if (!b) return 0;

    const isPaid = b.paymentStatus === PAYMENT_STATUS.PAID || b.paymentStatus === 'paid';
    if (!isPaid) return 0;

    if (!b.startDate) return 0;

    const tripStartTime = new Date(b.startDate).getTime();
    if (isNaN(tripStartTime)) return 0;

    const currentTimestamp = typeof now === 'number' ? now : new Date(now).getTime();
    const msUntilTrip = tripStartTime - currentTimestamp;
    const hoursUntilTrip = msUntilTrip / (1000 * 60 * 60);

    const totalPaid = Number(b.pricing?.total) || 0;
    if (totalPaid <= 0) return 0;

    const forceFullRefund = Boolean(options?.forceFullRefund);
    if (forceFullRefund) {
        return Math.round(totalPaid);
    }

    const serviceFee = Math.max(0, Number(b.pricing?.serviceFee) || 0);
    const policy = b.cancellationPolicy;
    const isPlatformFeeRefundable = Boolean(policy?.isPlatformFeeRefundable);
    const eligiblePool = isPlatformFeeRefundable
        ? totalPaid
        : Math.max(0, totalPaid - serviceFee);

    const hasPolicySnapshot = policy && (
        policy.policyId ||
        policy.name ||
        policy.slug ||
        policy.isRefundable === false ||
        (Array.isArray(policy.rules) && policy.rules.length > 0)
    );

    if (hasPolicySnapshot) {
        if (policy.isRefundable === false || hoursUntilTrip < 0) {
            return 0;
        }

        const rules = Array.isArray(policy.rules) ? policy.rules : [];
        if (rules.length === 0) return 0;

        const sortedRules = [...rules].sort((a, ruleB) => Number(ruleB.hoursBeforeStart || 0) - Number(a.hoursBeforeStart || 0));
        const matchedRule = sortedRules.find((rule) => hoursUntilTrip >= Number(rule.hoursBeforeStart || 0));
        if (!matchedRule) return 0;

        const refundPercentage = Math.max(0, Math.min(100, Number(matchedRule.refundPercentage) || 0)) / 100;
        const deductionFee = Math.max(0, Number(matchedRule.deductionFee) || 0);
        const rawRefund = Math.round(eligiblePool * refundPercentage) - deductionFee;
        return Math.max(0, rawRefund);
    }

    let refundPercentage = 0;
    if (hoursUntilTrip > 7 * 24) {
        refundPercentage = 1.0;
    } else if (hoursUntilTrip >= 48) {
        refundPercentage = 0.5;
    } else {
        refundPercentage = 0.0;
    }

    return Math.round(eligiblePool * refundPercentage);
};

export default calculateCancellationRefund;
