import { jest } from '@jest/globals';
import { createFluentQuery } from '../../../utils/mockHelpers.js';

const USER_ID = '507f1f77bcf86cd799439011';

jest.unstable_mockModule('@/core/Services/Vendor/CategoryService.js', () => ({
    default: {
        getAssignedCategories: jest.fn(),
        assignBusinessCategory: jest.fn(),
        removeBusinessCategory: jest.fn(),
        getEligibleCategories: jest.fn(),
        getDocuments: jest.fn(),
        getRequirementsBySlug: jest.fn(),
        uploadDocuments: jest.fn(),
        getUploadedDocuments: jest.fn()
    }
}));

jest.unstable_mockModule('@/core/Models/User', () => ({
    default: {
        findById: jest.fn(() => createFluentQuery({ _id: USER_ID, email: 'u1@test.com' }))
    }
}));

jest.unstable_mockModule('@/core/Helpers/userProfileHelper', () => ({
    userAuthResponse: jest.fn().mockResolvedValue({ id: 'u1', email: 'u1@test.com' }),
    userPayload: jest.fn((u) => u),
    userPayloadMini: jest.fn((u) => u),
    userDetailsPayload: jest.fn((u) => u),
    userProfileById: jest.fn(),
    userBusinessProfileById: jest.fn(),
    userBusinessPayload: jest.fn((u) => u),
    default: {
        userAuthResponse: jest.fn().mockResolvedValue({ id: 'u1', email: 'u1@test.com' }),
        userPayload: jest.fn((u) => u),
        userPayloadMini: jest.fn((u) => u),
        userDetailsPayload: jest.fn((u) => u),
        userProfileById: jest.fn(),
        userBusinessProfileById: jest.fn(),
        userBusinessPayload: jest.fn((u) => u),
    }
}));

jest.unstable_mockModule('@/events/CategoryEvents', () => ({
    default: {
        emitAsync: jest.fn().mockResolvedValue([])
    }
}));

const { default: CategoryController } = await import('@/core/Http/Controllers/Vendor/CategoryController.js');
const { default: CategoryService } = await import('@/core/Services/Vendor/CategoryService.js');
const { HTTP_STATUS } = await import('@/core/Constants/index.js');
const { createMockReq } = await import('../../../Helpers/testUtils.js');

describe('Vendor CategoryController', () => {
    let mockReq;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getCategories', () => {
        it('should fetch assigned categories successfully', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.getAssignedCategories.mockResolvedValue([{ slug: 'hotel' }]);

            const response = await CategoryController.getCategories(mockReq);
            const body = await response.json();

            expect(response.status).toBe(HTTP_STATUS.OK);
            expect(body.data).toEqual([{ slug: 'hotel' }]);
            expect(CategoryService.getAssignedCategories).toHaveBeenCalledWith(USER_ID);
        });

        it('should handle errors', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.getAssignedCategories.mockRejectedValue(new Error('err'));
            const response = await CategoryController.getCategories(mockReq);
            expect(response.status).toBe(HTTP_STATUS.INTERNAL_SERVER_ERROR);
        });
    });

    describe('assignCategory', () => {
        it('should assign a category successfully', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            mockReq.payload = { slug: 'hotel' };
            CategoryService.assignBusinessCategory.mockResolvedValue({ category: [{ slug: 'hotel' }] });

            const response = await CategoryController.assignCategory(mockReq);
            const body = await response.json();

            expect(response.status).toBe(HTTP_STATUS.OK);
            expect(body.data).toBeNull();
            expect(CategoryService.assignBusinessCategory).toHaveBeenCalledWith(USER_ID, { slug: 'hotel' });
        });

        it('should handle errors', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.assignBusinessCategory.mockRejectedValue(new Error('err'));
            const response = await CategoryController.assignCategory(mockReq);
            expect(response.status).toBe(HTTP_STATUS.INTERNAL_SERVER_ERROR);
        });
    });

    describe('removeCategory', () => {
        it('should remove a category successfully', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.removeBusinessCategory.mockResolvedValue({ category: [] });

            const response = await CategoryController.removeCategory(mockReq, { params: { slug: 'hotel' } });
            expect(response.status).toBe(HTTP_STATUS.OK);
            expect(CategoryService.removeBusinessCategory).toHaveBeenCalledWith(USER_ID, 'hotel');
        });

        it('should handle errors', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.removeBusinessCategory.mockRejectedValue(new Error('err'));
            const response = await CategoryController.removeCategory(mockReq, { params: { slug: '1' } });
            expect(response.status).toBe(HTTP_STATUS.INTERNAL_SERVER_ERROR);
        });
    });

    describe('getEligibleCategories', () => {
        it('should fetch eligible categories', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.getEligibleCategories.mockResolvedValue([{ slug: 'camping' }]);

            const response = await CategoryController.getEligibleCategories(mockReq);
            const body = await response.json();

            expect(response.status).toBe(HTTP_STATUS.OK);
            expect(body.data[0].slug).toBe('camping');
        });

        it('should handle errors', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.getEligibleCategories.mockRejectedValue(new Error('err'));
            const response = await CategoryController.getEligibleCategories(mockReq);
            expect(response.status).toBe(HTTP_STATUS.INTERNAL_SERVER_ERROR);
        });
    });

    describe('getCategoryDocuments', () => {
        it('should fetch documents successfully', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.getDocuments.mockResolvedValue([{ slug: 'fssai' }]);

            const response = await CategoryController.getCategoryDocuments(mockReq, { params: { slug: 'hotel' } });
            const body = await response.json();

            expect(response.status).toBe(HTTP_STATUS.OK);
            expect(body.data[0].slug).toBe('fssai');
            expect(CategoryService.getDocuments).toHaveBeenCalledWith(USER_ID, 'hotel');
        });

        it('should return 400 if slug missing', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            const response = await CategoryController.getCategoryDocuments(mockReq, { params: {} });
            expect(response.status).toBe(HTTP_STATUS.BAD_REQUEST);
        });

        it('should handle errors', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.getDocuments.mockRejectedValue(new Error('err'));
            const response = await CategoryController.getCategoryDocuments(mockReq, { params: { slug: '1' } });
            expect(response.status).toBe(HTTP_STATUS.INTERNAL_SERVER_ERROR);
        });
    });

    describe('getCategoryRequirements', () => {
        it('should fetch requirements without assignment check', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.getRequirementsBySlug.mockResolvedValue([{ slug: 'fssai' }]);

            const response = await CategoryController.getCategoryRequirements(mockReq, { params: { slug: 'hotel' } });
            expect(response.status).toBe(HTTP_STATUS.OK);
            expect(CategoryService.getRequirementsBySlug).toHaveBeenCalledWith('hotel');
        });

        it('should return 400 if slug missing', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            const response = await CategoryController.getCategoryRequirements(mockReq, { params: {} });
            expect(response.status).toBe(HTTP_STATUS.BAD_REQUEST);
        });

        it('should handle errors', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.getRequirementsBySlug.mockRejectedValue(new Error('err'));
            const response = await CategoryController.getCategoryRequirements(mockReq, { params: { slug: '1' } });
            expect(response.status).toBe(HTTP_STATUS.INTERNAL_SERVER_ERROR);
        });
    });

    describe('uploadDocuments', () => {
        it('should upload documents successfully', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.uploadDocuments.mockResolvedValue([{ url: 'http://img.com/a.jpg' }]);

            const response = await CategoryController.uploadDocuments(mockReq, { params: { slug: 'hotel' } });
            expect(response.status).toBe(HTTP_STATUS.OK);
            expect(CategoryService.uploadDocuments).toHaveBeenCalledWith(USER_ID, 'hotel', mockReq);
        });

        it('should return 400 if slug missing', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            mockReq.payload = {};
            const response = await CategoryController.uploadDocuments(mockReq, { params: {} });
            expect(response.status).toBe(HTTP_STATUS.BAD_REQUEST);
        });

        it('should handle errors', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.uploadDocuments.mockRejectedValue(new Error('err'));
            const response = await CategoryController.uploadDocuments(mockReq, { params: { slug: '1' } });
            expect(response.status).toBe(HTTP_STATUS.BAD_REQUEST);
        });
    });

    describe('getUploadedDocuments', () => {
        it('should fetch all uploaded documents successfully', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.getUploadedDocuments.mockResolvedValue([{ url: 'http://img.com/a.jpg' }]);

            const response = await CategoryController.getUploadedDocuments(mockReq, { params: { slug: 'hotel' } });
            expect(response.status).toBe(HTTP_STATUS.OK);
            expect(CategoryService.getUploadedDocuments).toHaveBeenCalledWith(USER_ID, 'hotel');
        });

        it('should handle errors', async () => {
            mockReq = createMockReq({ user: { id: USER_ID } });
            CategoryService.getUploadedDocuments.mockRejectedValue(new Error('err'));
            const response = await CategoryController.getUploadedDocuments(mockReq, { params: { slug: 'hotel' } });
            expect(response.status).toBe(HTTP_STATUS.INTERNAL_SERVER_ERROR);
        });
    });
});
