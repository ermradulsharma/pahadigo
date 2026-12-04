import { BOOKING_STATUS } from '../Constants/index.js';
import { businessPayload, getBusinessDetailsForBooking, userPayload } from './index.js';
import { calculateCancellationRefund } from './Booking/cancellationRefund.js';

export { calculateCancellationRefund };

/**
 * Formats a booking document into standard clean API response payload.
 * Optionally includes detailed user and business payloads when specified.
 * Real-time computed properties:
 * - canCancel: true if booking is pending or confirmed
 * - refundOnCancel: calculated refundable amount (only when canCancel is true)
 * @param {Object} b - Lean or raw Booking object
 * @param {Object} [options] - Optional flags (includeUser, includeBusiness, now)
 * @returns {Object|null} Formatted payload or null
 */
export const bookingPayload = (b, options = {}) => {
    if (!b) return null;
    const { includeUser = false, includeBusiness = false, now = Date.now() } = options;

    const res = {
        bookingId: b._id ? b._id.toString() : (b.id || ''),
        bookingCode: b.bookingCode || '',
        status: b.status || '',
        paymentStatus: b.paymentStatus || '',
        item: b.item || null,
        startDate: b.startDate || null,
        endDate: b.endDate || null,
        occupancy: b.occupancy || null,
        pricing: b.pricing || null
    };

    if (includeUser && b.user) {
        res.user = typeof b.user === 'object' && b.user !== null ? userPayload(b.user) : b.user;
    }

    if (includeBusiness && b.vendor) {
        res.business = typeof b.vendor === 'object' && b.vendor !== null ? getBusinessDetailsForBooking(b.vendor) : b.vendor;
    }

    if (b.payment?.orderId || b.payment?.paymentId) {
        res.payment = {
            orderId: b.payment?.orderId || null,
            paymentId: b.payment?.paymentId || null,
            paidAt: b.payment?.paidAt || null
        };
    }

    if (b.verification?.startOTP || b.verification?.endOTP) {
        res.verification = {
            startOTP: b.verification?.startOTP || null,
            isStartVerified: b.verification?.isStartVerified || false,
            endOTP: b.verification?.endOTP || null,
            isEndVerified: b.verification?.isEndVerified || false
        };
    }

    const canCancel = (b.status === BOOKING_STATUS.PENDING || b.status === BOOKING_STATUS.CONFIRMED) ? true : false;
    const refundOnCancel = canCancel ? calculateCancellationRefund(b, now) : 0;

    if (b.cancellation || canCancel) {
        res.cancellation = {
            canCancel,
            refundOnCancel,
            reason: b.cancellation?.reason || null,
            date: b.cancellation?.date || null,
            actor: b.cancellation?.actor || null,
            cancelledBy: b.cancellation?.cancelledBy || null,
            cancelledAt: b.cancellation?.cancelledAt || null,
            role: b.cancellation?.role || null
        };
    }

    return res;
};

export default {
    bookingPayload,
    calculateCancellationRefund
};
