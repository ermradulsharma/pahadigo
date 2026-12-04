import Vendor from '@/core/Models/Vendor.js';
import Category from '@/core/Models/Category.js';
import CategoryDocument from '@/core/Models/CategoryDocument.js';
import VendorDocument from '@/core/Models/VendorDocument.js';
import { uploadToCloudinary } from '@/core/Helpers/cloudinary.js';
import { RESPONSE_MESSAGES, VERIFICATION_STATUS } from '@/core/Constants/index.js';
import CacheService from '@/core/Services/CacheService.js';
import { getBusinessByUserId, getVendorDocumentsBy, getCategoriesBy, getCategoryBy, getCategoryDocumentsBy, getBusinessBy, getCategoryBySlug, getVendorDocumentBy } from '@/core/Helpers/queryHelpers.js';
import { evaluateCategoryDocumentStatus } from '@/core/Helpers/categoryHelper.js';
import AppError from '@/core/Errors/AppError.js';
import { dateFormat } from '@/core/Helpers/dateUtils.js';


/**
 * CategoryService (Vendor Scope) - Facilitates the lifecycle of business
 * classification and category-specific compliance.
 */
class CategoryService {

    // Helper to invalidate vendor profile caches
    async invalidateVendorCaches(userId, vendorId = null) {
        await CacheService.del('admin:vendors:all');
        await CacheService.del('admin:dashboard:stats');
        if (userId) {
            await CacheService.del(`admin:vendors:${userId}`);
            await CacheService.del(`user:profile:${userId}`);
        }
        if (vendorId) {
            await CacheService.del(`admin:vendors:${vendorId}`);
        }
    }

    // List categories currently assigned to the vendor along with document status summary
    async getAssignedCategories(userId) {
        const business = await getBusinessBy({ user: userId, deletedAt: null }, 'category')
        if (!business) throw AppError.notFound(RESPONSE_MESSAGES.VENDOR.NOT_FOUND);
        return business.category;
    }

    // Assign a new business category to vendor profile
    async assignBusinessCategory(userId, data) {
        const { slug } = data;
        const category = await getCategoryBy({ slug, isActive: true }, '_id name slug');
        if (!category) throw AppError.badRequest(RESPONSE_MESSAGES.CATEGORY.INVALID);

        const business = await getBusinessBy({ user: userId, deletedAt: null }, 'category', null, { lean: false });
        const isAssigned = business.category.some(c => c.slug === category.slug);
        if (isAssigned) throw AppError.conflict(RESPONSE_MESSAGES.CATEGORY.ALREADY_ASSIGNED);
        business.category.push({
            _id: category._id,
            name: category.name,
            slug: category.slug
        });

        const saved = await business.save();
        await this.invalidateVendorCaches(userId, saved._id);
        return saved;
    }

    // Remove a business category from vendor profile
    async removeBusinessCategory(userId, data) {
        const business = await getBusinessBy({ user: userId, deletedAt: null }, 'category', null, { lean: false });
        if (!business) throw AppError.notFound(RESPONSE_MESSAGES.VENDOR.NOT_FOUND);

        const isAssigned = business.category.some(c => c.slug === data);
        if (!isAssigned) throw AppError.badRequest(RESPONSE_MESSAGES.CATEGORY.NOT_ASSIGNED);

        business.category = business.category.filter(c => c.slug !== data);
        const saved = await business.save();

        await this.invalidateVendorCaches(userId, saved._id);
        return saved.category;
    }

    // Get list of categories that the vendor hasn't chosen yet
    async getEligibleCategories(userId) {
        const [allCategories, business] = await Promise.all([
            getCategoriesBy({ isActive: true }, 'name slug description'),
            getBusinessBy({ user: userId, deletedAt: null }, 'category.slug')
        ]);
        if (!business) throw AppError.notFound(RESPONSE_MESSAGES.VENDOR.NOT_FOUND);
        const assignedSlugs = new Set(business.category.map(c => c.slug));
        return allCategories.filter(category => !assignedSlugs.has(category.slug));
    }

    // Get real document requirements for a specific category (Only if assigned)
    async getDocuments(userId, slug) {
        const vendor = await getBusinessBy({ user: userId, deletedAt: null }, 'category');
        const isAssigned = vendor?.category?.some(c => c.slug === slug);
        if (!isAssigned) throw AppError.badRequest(RESPONSE_MESSAGES.CATEGORY.NOT_ASSIGNED);
        return await this.getRequirementsBySlug(slug);
    }

    // Get list of required documents for any category (Bypasses assignment check)
    async getRequirementsBySlug(categorySlug) {
        const dbDocs = await getCategoryDocumentsBy({ category_slug: categorySlug, isActive: true }, 'name slug isMandatory');
        return dbDocs;
    }

    // Submit/Upload documents for a specific category
    async uploadDocuments(userId, categorySlug, req) {
        const vendor = await getBusinessByUserId(userId, '_id');
        const { document_slug = [], image = [], issue_date = [], expiry_date = [] } = req.payload;

        const uploadPromises = document_slug.map((docSlug, index) =>
            VendorDocument.findOneAndUpdate(
                {
                    user: userId,
                    vendor: vendor._id,
                    category_slug: categorySlug,
                    document_slug: docSlug,
                },
                {
                    $set: {
                        url: image[index],
                        issue_date: issue_date[index] || null,
                        expiry_date: expiry_date[index] || null,
                        status: VERIFICATION_STATUS.PENDING
                    }
                },
                { upsert: true, returnDocument: 'after' }
            )
        );

        const results = await Promise.all(uploadPromises);
        await this.invalidateVendorCaches(userId, vendor._id);
        return results;
    }

    // Get list of all documents already uploaded by the vendor across all categories
    async getUploadedDocuments(userId, slug) {
        const business = await getBusinessBy({ user: userId, deletedAt: null }, 'category');
        if (!business) throw AppError.notFound(RESPONSE_MESSAGES.VENDOR.NOT_FOUND);

        const isAssigned = business.category.some(c => c.slug === slug);
        if (!isAssigned) throw AppError.badRequest(RESPONSE_MESSAGES.CATEGORY.NOT_ASSIGNED);
        const [documents, categoryDocuments] = await Promise.all([
            getVendorDocumentBy({ user: userId, vendor: business._id, category_slug: slug }, 'document_slug category_slug url issue_date expiry_date status rejection_reason'),
            getCategoryDocumentsBy({ category_slug: slug, isActive: true }, 'name slug')
        ]);
        const name = new Map(categoryDocuments.map(r => [r.slug, r.name]));

        return documents.map(doc => ({
            id: doc._id.toString(),
            document_name: name.get(doc.document_slug),
            document_slug: doc.document_slug,
            category_slug: doc.category_slug,
            expiry_date: dateFormat(doc.expiry_date),
            issue_date: dateFormat(doc.issue_date),
            rejection_reason: doc.rejection_reason ?? null,
            status: doc.status,
            url: doc.url
        }));
    }

    // CategoryService.js
    // GET 
    async getBusinessCategoryDocuments(userId, slug = null) {
        const business = await getBusinessBy({ user: userId, deletedAt: null }, 'category');
        if (!business) throw AppError.notFound(RESPONSE_MESSAGES.VENDOR.NOT_FOUND);
        let businessCategories = business.category;

        if (slug) {
            businessCategories = business.category.filter(c => c.slug === slug);
            if (businessCategories.length === 0) throw AppError.badRequest(RESPONSE_MESSAGES.CATEGORY.NOT_ASSIGNED);
        }

        if (businessCategories.length === 0) return [];

        const slugs = businessCategories.map(c => c.slug);
        const allDocuments = await getCategoryDocumentsBy({ category_slug: { $in: slugs }, isActive: true }, '_id name slug isMandatory category_slug');

        const docsBySlug = new Map();
        for (const doc of allDocuments) {
            const { category_slug, ...docData } = doc;
            if (!docsBySlug.has(category_slug)) docsBySlug.set(category_slug, []);
            docsBySlug.get(category_slug).push(docData);
        }

        return businessCategories.map(cat => ({
            _id: cat._id,
            name: cat.name,
            slug: cat.slug,
            documents: docsBySlug.get(cat.slug) || []
        }));
    }
}

export default new CategoryService();
