import { jest } from '@jest/globals';
import { createMockCacheService } from '../../../utils/mockHelpers.js';

const mockBooking = { aggregate: jest.fn() };
const mockReview = { aggregate: jest.fn() };
const mockDispute = { aggregate: jest.fn() };
const mockCacheService = createMockCacheService();
const mockNotificationService = { getUnreadCount: jest.fn() };

const mockQueryHelpers = {
    getUserById: jest.fn(),
    getBusinessByUserId: jest.fn(),
    getPackageBy: jest.fn(),
    getVendorDocumentsBy: jest.fn(),
    getCategoryDocumentsBy: jest.fn()
};

jest.unstable_mockModule('@/core/Models/Booking.js', () => ({ default: mockBooking }));
jest.unstable_mockModule('@/core/Models/Review.js', () => ({ default: mockReview }));
jest.unstable_mockModule('@/core/Models/Dispute.js', () => ({ default: mockDispute }));
jest.unstable_mockModule('@/core/Services/CacheService.js', () => ({ default: mockCacheService }));
jest.unstable_mockModule('@/core/Services/General/NotificationService.js', () => ({ default: mockNotificationService }));
jest.unstable_mockModule('@/core/Helpers/queryHelpers.js', () => mockQueryHelpers);

const { default: UserProfileService } = await import('@/core/Services/Auth/User/ProfileService.js');

describe('Auth User ProfileService', () => {
    const userId = '507f1f77bcf86cd799439011';
    const businessId = '507f1f77bcf86cd799439012';

    beforeEach(() => {
        jest.clearAllMocks();
        mockCacheService.get.mockResolvedValue(null);
    });

    it('returns cached payload on cache hit without querying DB', async () => {
        const cachedPayload = { isVerified: true, status: true, vendor: null };
        mockCacheService.get.mockResolvedValue(cachedPayload);

        const result = await UserProfileService.checkProfile(userId);

        expect(result).toEqual(cachedPayload);
        expect(mockCacheService.get).toHaveBeenCalledWith(`user:profile:check:${userId}`);
        expect(mockQueryHelpers.getUserById).not.toHaveBeenCalled();
    });

    it('throws 404 AppError when user is not found', async () => {
        mockQueryHelpers.getUserById.mockResolvedValue(null);
        mockQueryHelpers.getBusinessByUserId.mockResolvedValue(null);
        mockNotificationService.getUnreadCount.mockResolvedValue(0);

        await expect(UserProfileService.checkProfile(userId)).rejects.toMatchObject({ statusCode: 404 });
        expect(mockCacheService.set).not.toHaveBeenCalled();
    });

    it('returns vendor: null when user has no business and caches result', async () => {
        mockQueryHelpers.getUserById.mockResolvedValue({
            isVerified: true,
            isVendorVerified: false,
            termsAccepted: true,
            status: 'active'
        });
        mockQueryHelpers.getBusinessByUserId.mockResolvedValue(null);
        mockNotificationService.getUnreadCount.mockResolvedValue(2);

        const result = await UserProfileService.checkProfile(userId);

        expect(result).toEqual({
            isVerified: true,
            isVendorVerified: false,
            termsAccepted: true,
            status: true,
            vendor: null
        });
        expect(mockBooking.aggregate).not.toHaveBeenCalled();
        expect(mockCacheService.set).toHaveBeenCalledWith(`user:profile:check:${userId}`, result, 60);
    });

    it('aggregates stats via pipelines, evaluates compliance/expiry/closure, and caches result', async () => {
        mockQueryHelpers.getUserById.mockResolvedValue({
            isVerified: true,
            isVendorVerified: true,
            termsAccepted: true,
            status: 'active'
        });
        mockQueryHelpers.getBusinessByUserId.mockResolvedValue({
            _id: businessId,
            profileType: 'business',
            isOperating: true,
            isApproved: true,
            status: 'active',
            trustBadge: 'verified',
            category: [{ name: 'Homestay', slug: 'homestay' }],
            businessName: 'Himalayan Stay',
            ownerName: 'Gaurav',
            businessNumber: '9876543210',
            address: { addressLine1: 'Mall Road', state: 'UK', pincode: '248001' },
            bankDetails: {
                accountHolderName: 'Gaurav',
                accountNumber: '123456',
                ifscCode: 'SBIN0001',
                bankName: 'SBI',
                razorpayFundAccountId: 'fa_1',
                cancelledCheque: { url: 'https://x/c.png', status: 'verified' }
            },
            documents: {
                panCard: { url: 'https://x/pan.png', status: 'verified' },
                aadharCard: [
                    { url: 'https://x/af.png', status: 'verified' },
                    { url: 'https://x/ab.png', status: 'verified' }
                ],
                businessRegistration: { url: 'https://x/reg.png', status: 'verified' }
            },
            closurePeriods: []
        });
        mockNotificationService.getUnreadCount.mockResolvedValue(12);
        mockQueryHelpers.getPackageBy.mockResolvedValue({
            homestay: [
                { _id: 'p1', isActive: true, deletedAt: null },
                { _id: 'p2', isActive: false, deletedAt: null },
                { _id: 'p3', isActive: true, deletedAt: '2026-11-10T00:00:00.000Z' }
            ],
            hotel: [
                { _id: 'h1', isActive: true, deletedAt: '2026-11-10T00:00:00.000Z' }
            ]
        });
        mockQueryHelpers.getVendorDocumentsBy.mockResolvedValue([
            {
                category_slug: 'homestay',
                document_slug: 'safety-audit',
                url: 'https://x/doc.png',
                status: 'verified',
                expiry_date: '2020-01-01T00:00:00.000Z'
            }
        ]);
        mockQueryHelpers.getCategoryDocumentsBy.mockResolvedValue([
            { name: 'Safety Audit', slug: 'safety-audit', category_slug: 'homestay', isMandatory: true }
        ]);
        mockBooking.aggregate.mockResolvedValue([
            {
                total_bookings: 1,
                today_bookings: 0,
                ongoing_bookings: 0,
                pending_bookings: 0,
                cancelled_bookings: 0,
                confirmed_bookings: 0,
                completed_bookings: 1,
                total_revenue: 1000,
                withdrawn_amount: 882,
                pending_amount: 0,
                earnings: 1000
            }
        ]);
        mockReview.aggregate.mockResolvedValue([{ avgRating: 4.5, totalReviews: 2 }]);
        mockDispute.aggregate.mockResolvedValue([{ open: 1, resolved: 1 }]);

        const result = await UserProfileService.checkProfile(userId);

        expect(mockBooking.aggregate).toHaveBeenCalledTimes(1);
        expect(mockReview.aggregate).toHaveBeenCalledTimes(1);
        expect(mockDispute.aggregate).toHaveBeenCalledTimes(1);
        expect(result.vendor.category_document).toEqual([
            {
                category_name: 'Homestay',
                category_slug: 'homestay',
                document_status: 'expired',
                documents: [
                    {
                        document_name: 'Safety Audit',
                        is_mandatory: true,
                        status: 'expired',
                        url: 'https://x/doc.png',
                        issue_date: null,
                        expiry_date: '2020-01-01T00:00:00.000Z',
                        reject_reason: null
                    }
                ]
            }
        ]);
        expect(result.vendor.booking_stats).toMatchObject({
            total_bookings: 1,
            completed_bookings: 1,
            total_revenue: 1000,
            withdrawn_amount: 882,
            earnings: 1000
        });
        expect(result.vendor.packages.homestay).toBe(true);
        expect(result.vendor.packages.hotel).toBe(false);
        expect(result.vendor.package_summary).toEqual({ total_items: 2, active_items: 1 });
        expect(result.vendor.rating).toEqual({ average: 4.5, count: 2 });
        expect(result.vendor.disputes).toEqual({ open: 1, resolved: 1 });
        expect(result.vendor.onboarding.isReadyToAcceptBookings).toBe(false);
        expect(mockCacheService.set).toHaveBeenCalledWith(`user:profile:check:${userId}`, result, 60);
    });
});
