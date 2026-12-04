import mongoose from 'mongoose';
import Booking from '@/core/Models/Booking.js';
import Review from '@/core/Models/Review.js';
import Dispute from '@/core/Models/Dispute.js';
import AppError from '@/core/Errors/AppError.js';
import CacheService from '@/core/Services/CacheService.js';
import NotificationService from '@/core/Services/General/NotificationService.js';
import {
    BOOKING_STATUS,
    PAYMENT_STATUS,
    PAYOUT_STATUS,
    RESPONSE_MESSAGES,
    STATUS,
    VENDOR_PROFILE_TYPES,
    VERIFICATION_STATUS
} from '@/core/Constants/index.js';
import {
    getBusinessByUserId,
    getCategoryDocumentsBy,
    getPackageBy,
    getUserById,
    getVendorDocumentsBy
} from '@/core/Helpers/queryHelpers.js';

const PROFILE_PACKAGE_CATEGORIES = [
    'homestay',
    'hotel',
    'camping',
    'trekking',
    'rafting',
    'bungeeJumping',
    'vehicleRental',
    'chardhamTour',
    'customTrip'
];

const PACKAGE_STATUS_PROJECTION = PROFILE_PACKAGE_CATEGORIES.map(k => `${k}._id ${k}.isActive ${k}.deletedAt`).join(' ');
const CHECK_PROFILE_CACHE_TTL_SECONDS = 60;

const normalizeDocStatus = (status) => (status === 'approved' ? VERIFICATION_STATUS.VERIFIED : status);

const formatDocLabel = (slug) => slug.replace(/([A-Z])/g, ' $1').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).trim();

const round2 = (value) => Math.round((value || 0) * 100) / 100;

/**
 * ProfileService (Auth/User Scope)
 * Aggregates user and vendor onboarding, compliance, and analytics state.
 */
class ProfileService {
    getCheckCacheKey(userId) {
        return `user:profile:check:${userId}`;
    }

    async invalidateCheckCache(userId) {
        if (userId) await CacheService.del(this.getCheckCacheKey(userId));
    }

    async fetchBookingStats(vendorObjectId) {
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const endOfToday = new Date();
        endOfToday.setHours(23, 59, 59, 999);
        const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

        const payoutExpr = {
            $multiply: [
                {
                    $cond: [
                        { $gt: [{ $ifNull: ['$payout.amount', 0] }, 0] },
                        '$payout.amount',
                        { $ifNull: ['$pricing.total', 0] }
                    ]
                },
                0.882
            ]
        };

        const [raw = {}] = await Booking.aggregate([
            { $match: { vendor: vendorObjectId } },
            {
                $project: {
                    status: 1,
                    startDate: 1,
                    endDate: 1,
                    paymentStatus: 1,
                    'pricing.total': 1,
                    'payout.amount': 1,
                    'payout.status': 1,
                    'verification.endVerifiedAt': 1
                }
            },
            {
                $group: {
                    _id: null,
                    total_bookings: { $sum: 1 },
                    confirmed_bookings: { $sum: { $cond: [{ $eq: ['$status', BOOKING_STATUS.CONFIRMED] }, 1, 0] } },
                    today_bookings: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $gte: ['$startDate', startOfToday] },
                                        { $lte: ['$startDate', endOfToday] },
                                        { $in: ['$status', [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.ONGOING]] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },
                    cancelled_bookings: { $sum: { $cond: [{ $eq: ['$status', BOOKING_STATUS.CANCELLED] }, 1, 0] } },
                    completed_bookings: { $sum: { $cond: [{ $eq: ['$status', BOOKING_STATUS.COMPLETED] }, 1, 0] } },
                    pending_bookings: { $sum: { $cond: [{ $eq: ['$status', BOOKING_STATUS.PENDING] }, 1, 0] } },
                    ongoing_bookings: { $sum: { $cond: [{ $eq: ['$status', BOOKING_STATUS.ONGOING] }, 1, 0] } },
                    total_revenue: {
                        $sum: {
                            $cond: [
                                { $eq: ['$paymentStatus', PAYMENT_STATUS.PAID] },
                                { $ifNull: ['$pricing.total', 0] },
                                0
                            ]
                        }
                    },
                    withdrawn_amount: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ['$status', BOOKING_STATUS.COMPLETED] },
                                        { $ne: ['$payout.status', PAYOUT_STATUS.PAID] },
                                        {
                                            $or: [
                                                { $lte: ['$endDate', threeDaysAgo] },
                                                { $lte: ['$verification.endVerifiedAt', threeDaysAgo] }
                                            ]
                                        }
                                    ]
                                },
                                payoutExpr,
                                0
                            ]
                        }
                    },
                    pending_amount: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $ne: ['$payout.status', PAYOUT_STATUS.PAID] },
                                        {
                                            $or: [
                                                {
                                                    $and: [
                                                        { $eq: ['$status', BOOKING_STATUS.COMPLETED] },
                                                        { $gt: ['$endDate', threeDaysAgo] }
                                                    ]
                                                },
                                                {
                                                    $and: [
                                                        { $eq: ['$paymentStatus', PAYMENT_STATUS.PAID] },
                                                        { $in: ['$status', [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.ONGOING, BOOKING_STATUS.PENDING]] }
                                                    ]
                                                }
                                            ]
                                        }
                                    ]
                                },
                                payoutExpr,
                                0
                            ]
                        }
                    },
                    earnings: {
                        $sum: {
                            $cond: [
                                { $eq: ['$status', BOOKING_STATUS.COMPLETED] },
                                { $ifNull: ['$pricing.total', 0] },
                                0
                            ]
                        }
                    }
                }
            }
        ]);

        return {
            total_bookings: raw.total_bookings || 0,
            today_bookings: raw.today_bookings || 0,
            ongoing_bookings: raw.ongoing_bookings || 0,
            pending_bookings: raw.pending_bookings || 0,
            cancelled_bookings: raw.cancelled_bookings || 0,
            confirmed_bookings: raw.confirmed_bookings || 0,
            completed_bookings: raw.completed_bookings || 0,
            total_revenue: round2(raw.total_revenue),
            withdrawn_amount: round2(raw.withdrawn_amount),
            pending_amount: round2(raw.pending_amount),
            earnings: round2(raw.earnings)
        };
    }

    async fetchReviewStats(vendorObjectId) {
        const [raw = {}] = await Review.aggregate([
            { $match: { vendor: vendorObjectId, isVisible: true } },
            { $group: { _id: null, avgRating: { $avg: '$rating' }, totalReviews: { $sum: 1 } } }
        ]);

        return {
            average: raw.avgRating ? Math.round(raw.avgRating * 10) / 10 : 0,
            count: raw.totalReviews || 0
        };
    }

    async fetchDisputeStats(vendorObjectId) {
        const [raw = {}] = await Dispute.aggregate([
            { $match: { vendor: vendorObjectId } },
            {
                $group: {
                    _id: null,
                    open: { $sum: { $cond: [{ $in: ['$status', ['open', 'investigating']] }, 1, 0] } },
                    resolved: { $sum: { $cond: [{ $in: ['$status', ['resolved_refunded', 'resolved_rejected']] }, 1, 0] } }
                }
            }
        ]);

        return {
            open: raw.open || 0,
            resolved: raw.resolved || 0
        };
    }

    // buildBusinessDocumentList(documents = {}) {
    //     const list = [];
    //     for (const [key, value] of Object.entries(documents)) {
    //         const label = formatDocLabel(key);
    //         const entries = Array.isArray(value) ? value : [value];
    //         for (const doc of entries) {
    //             if (doc?.url) {
    //                 list.push({
    //                     document_name: label,
    //                     status: normalizeDocStatus(doc.status),
    //                     url: doc.url,
    //                     reject_reason: doc.reason || null
    //                 });
    //             }
    //         }
    //     }
    //     return list;
    // }

    buildCategoryDocEntry(name, isMandatory, uploaded, now) {
        const isExpired = Boolean(uploaded?.expiry_date && new Date(uploaded.expiry_date) < now);
        const status = uploaded ? (isExpired ? 'expired' : normalizeDocStatus(uploaded.status)) : 'not_uploaded';

        return {
            document_name: name,
            is_mandatory: Boolean(isMandatory),
            status,
            url: uploaded?.url || null,
            issue_date: uploaded?.issue_date || null,
            expiry_date: uploaded?.expiry_date || null,
            reject_reason: uploaded?.rejection_reason || null
        };
    }

    buildCategoryDocuments(categories = [], categoryRequirements = [], categoryDocuments = [], now = new Date()) {
        let hasAllMandatoryVerified = true;

        const category_document = categories.map(cat => {
            const reqDocs = categoryRequirements.filter(r => r.category_slug === cat.slug);
            const catDocs = categoryDocuments.filter(d => d.category_slug === cat.slug);

            const documents = reqDocs.map(reqDoc => {
                const uploaded = catDocs.find(d => d.document_slug === reqDoc.slug);
                const entry = this.buildCategoryDocEntry(reqDoc.name, reqDoc.isMandatory, uploaded, now);
                if (reqDoc.isMandatory && entry.status !== VERIFICATION_STATUS.VERIFIED) {
                    hasAllMandatoryVerified = false;
                }
                return entry;
            });

            for (const uploaded of catDocs) {
                if (!reqDocs.some(r => r.slug === uploaded.document_slug)) {
                    documents.push(this.buildCategoryDocEntry(formatDocLabel(uploaded.document_slug), false, uploaded, now));
                }
            }

            let document_status = 'not_uploaded';
            if (documents.some(d => d.status === VERIFICATION_STATUS.REJECTED)) document_status = VERIFICATION_STATUS.REJECTED;
            else if (documents.some(d => d.status === 'expired')) document_status = 'expired';
            else if (documents.some(d => d.status === VERIFICATION_STATUS.PENDING)) document_status = VERIFICATION_STATUS.PENDING;
            else if (documents.length && documents.every(d => d.status === VERIFICATION_STATUS.VERIFIED)) document_status = VERIFICATION_STATUS.VERIFIED;
            else if (documents.some(d => d.status === VERIFICATION_STATUS.VERIFIED)) document_status = VERIFICATION_STATUS.PENDING;

            return {
                category_name: cat.name,
                category_slug: cat.slug,
                document_status,
                // documents
            };
        });

        return { category_document, hasAllMandatoryVerified };
    }

    buildPackageStats(pkg) {
        const packages = {};
        let total_items = 0;
        let active_items = 0;

        for (const key of PROFILE_PACKAGE_CATEGORIES) {
            const items = (pkg?.[key] || []).filter(item => !item.deletedAt);
            packages[key] = items.length > 0;
            total_items += items.length;
            active_items += items.filter(item => item.isActive !== false).length;
        }

        return { packages, package_summary: { total_items, active_items } };
    }

    buildVendorData({ user, business, pkg, categoryDocuments, categoryRequirements, booking_stats, rating, disputes, unreadNotifications }) {
        const now = new Date();
        const closures = business.closurePeriods || [];
        const isOnClosure = closures.some(c => c.isActive !== false && new Date(c.startDate) <= now && new Date(c.endDate) >= now);
        const closure_periods = closures.map(c => ({
            startDate: new Date(c.startDate).toISOString().split('T')[0],
            endDate: new Date(c.endDate).toISOString().split('T')[0],
            reason: c.reason
        }));

        const { packages, package_summary } = this.buildPackageStats(pkg);
        // const business_document_list = this.buildBusinessDocumentList(business.documents);
        const { category_document, hasAllMandatoryVerified } = this.buildCategoryDocuments(
            business.category || [],
            categoryRequirements,
            categoryDocuments,
            now
        );

        const docs = business.documents || {};
        const isBusinessProfile = business.profileType === VENDOR_PROFILE_TYPES.BUSINESS;

        const isPanUploaded = Boolean(docs.panCard?.url);
        const isPanVerified = isPanUploaded && docs.panCard.status === VERIFICATION_STATUS.VERIFIED;

        const aadharDocs = docs.aadharCard || [];
        const isAadharUploaded = aadharDocs.length === 2 && aadharDocs.every(d => Boolean(d?.url));
        const isAadharVerified = isAadharUploaded && aadharDocs.every(d => d.status === VERIFICATION_STATUS.VERIFIED);

        const isBizRegUploaded = !isBusinessProfile || Boolean(docs.businessRegistration?.url);
        const isBizRegVerified = !isBusinessProfile || (Boolean(docs.businessRegistration?.url) && docs.businessRegistration.status === VERIFICATION_STATUS.VERIFIED);
        const isGstVerified = !docs.gstRegistration?.url || docs.gstRegistration.status === VERIFICATION_STATUS.VERIFIED;

        const business_document = Boolean(isPanVerified && isAadharVerified && isBizRegVerified && isGstVerified);
        const hasDocuments = Boolean((isPanUploaded && isAadharUploaded && isBizRegUploaded) || categoryDocuments.length > 0);
        const hasBasicInfo = Boolean(business.ownerName && (!isBusinessProfile || business.businessName) && (business.businessNumber || business.personalNumber));
        const hasAddress = Boolean((business.address?.addressLine1 || business.address?.city) && business.address?.state && business.address?.pincode);
        const hasCategory = Boolean(business.category?.length);
        const bank_details = Boolean(
            business.bankDetails?.accountHolderName &&
            business.bankDetails?.accountNumber &&
            business.bankDetails?.ifscCode &&
            business.bankDetails?.bankName
        );
        const hasPackages = package_summary.active_items > 0;
        const isBusinessActive = business.status === STATUS.ACTIVE;

        const checklist = [hasBasicInfo, hasAddress, hasCategory, hasDocuments, bank_details, hasPackages];
        const profileCompletion = Math.round((checklist.filter(Boolean).length / checklist.length) * 100);

        const isFundAccountLinked = Boolean(business.bankDetails?.razorpayFundAccountId);
        const hasCancelledCheque = Boolean(business.bankDetails?.cancelledCheque?.url);

        return {
            status: isBusinessActive,
            isApproved: Boolean(business.isApproved),
            isOperating: Boolean(business.isOperating),
            isOnClosure,
            trustBadge: Boolean(business.trustBadge && business.trustBadge !== 'none'),
            category: hasCategory,
            bank_details,
            bank_details_setup: {
                isFundAccountLinked,
                hasCancelledCheque,
                cancelled_cheque_status: hasCancelledCheque ? normalizeDocStatus(business.bankDetails.cancelledCheque.status) : 'not_uploaded'
            },
            business_document,
            // business_document_list,
            category_document,
            packages,
            package_summary,
            booking_stats,
            closure_periods,
            rating,
            disputes,
            onboarding: {
                profileCompletion,
                isReadyToAcceptBookings: Boolean(
                    user.isVerified &&
                    user.status === STATUS.ACTIVE &&
                    business.isOperating &&
                    business.isApproved &&
                    isBusinessActive &&
                    !isOnClosure &&
                    hasCategory &&
                    business_document &&
                    hasAllMandatoryVerified &&
                    bank_details &&
                    hasPackages
                ),
                steps: {
                    basicInfo: hasBasicInfo,
                    address: hasAddress,
                    category: hasCategory,
                    documents: hasDocuments,
                    bankDetails: bank_details,
                    packages: hasPackages
                }
            },
            // payoutSetup: {
            //     isFundAccountLinked,
            //     hasCancelledCheque
            // },
            unreadNotifications
        };
    }

    async checkProfile(userId) {
        const cacheKey = this.getCheckCacheKey(userId);
        const cached = await CacheService.get(cacheKey);
        if (cached) return cached;

        const [user, business, unreadNotifications] = await Promise.all([
            getUserById(userId, 'isVerified status isVendorVerified termsAccepted'),
            getBusinessByUserId(userId, 'profileType isOperating isApproved status trustBadge category bankDetails documents personalNumber businessNumber address businessName ownerName', null),
            NotificationService.getUnreadCount(userId).catch(() => 0)
        ]);

        if (!user) throw AppError.notFound(RESPONSE_MESSAGES.USER.NOT_FOUND);

        let vendor = null;
        if (business) {
            const vendorObjectId = new mongoose.Types.ObjectId(business._id);
            const categorySlugs = (business.category || []).map(c => c.slug).filter(Boolean);

            const [pkg, categoryDocuments, categoryRequirements, booking_stats, rating, disputes] = await Promise.all([
                getPackageBy({ vendor: business._id, deletedAt: null }, PACKAGE_STATUS_PROJECTION),
                getVendorDocumentsBy({ vendor: business._id }, 'category_slug document_slug url issue_date expiry_date status rejection_reason'),
                categorySlugs.length ? getCategoryDocumentsBy({ category_slug: { $in: categorySlugs }, isActive: true }, 'name slug category_slug isMandatory') : [],
                this.fetchBookingStats(vendorObjectId),
                this.fetchReviewStats(vendorObjectId),
                this.fetchDisputeStats(vendorObjectId)
            ]);

            vendor = this.buildVendorData({
                user,
                business,
                pkg,
                categoryDocuments,
                categoryRequirements,
                booking_stats,
                rating,
                disputes,
                unreadNotifications
            });
        }

        const responsePayload = {
            // isVerified: Boolean(user.isVerified),
            // isVendorVerified: Boolean(user.isVendorVerified),
            // termsAccepted: Boolean(user.termsAccepted),
            // status: user.status === STATUS.ACTIVE,
            ...vendor
        };

        await CacheService.set(cacheKey, responsePayload, CHECK_PROFILE_CACHE_TTL_SECONDS);
        return responsePayload;
    }
}

export default new ProfileService();
