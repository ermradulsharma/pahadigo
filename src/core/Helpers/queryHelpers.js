import mongoose from 'mongoose';
import { getLogger } from '@/core/Lib/logger.js';
import {
    AuditLog,
    Banner,
    Blog,
    Booking,
    CancellationPolicy,
    Category,
    CategoryDocument,
    ChatMessage,
    Conversation,
    Country,
    Coupon,
    Dispute,
    EmergencyAlert,
    Inquiry,
    Inventory,
    Message,
    Notification,
    Package,
    Policy,
    Review,
    SearchLog,
    Setting,
    State,
    User,
    Vendor,
    VendorClosure,
    VendorDocument,
    WebhookEvent,
    Wishlist
} from '@/core/Models/index.js';
import { SCHEMA_KEYS, CATEGORY_MAP } from '@/core/Constants/categories.js';

const ensurePopulatePathInSelect = (select, populate) => {
    if (!select || !populate) return select;

    const list = Array.isArray(populate) ? populate : [populate];
    const paths = list.map(p => (typeof p === 'string' ? p : p?.path)).filter(Boolean);
    const selected = select.split(/\s+/);
    const missing = paths.filter(p => !selected.includes(p));

    return missing.length ? `${select} ${missing.join(' ')}` : select;
};

export const getById = async (Model, id, select = '', populate = null, options = {}) => {
    if (!id) return null;
    const { session, lean = true } = options || {};
    let query = Model.findById(id);
    if (select) query = query.select(ensurePopulatePathInSelect(select, populate));
    if (populate) query = query.populate(populate);
    if (session) query = query.session(session);
    if (lean !== false) query = query.lean();

    return await query.exec();
};

export const getBy = async (Model, conditions, select = '', populate = null, options = {}) => {
    if (!conditions || Object.keys(conditions).length === 0) return null;

    const { session, lean = true } = options || {};
    let query = Model.findOne(conditions);

    if (select) query = query.select(ensurePopulatePathInSelect(select, populate));
    if (populate) query = query.populate(populate);
    if (session) query = query.session(session);
    if (lean !== false) query = query.lean();

    return await query.exec();
};

export const getManyBy = async (Model, conditions = {}, select = '', populate = null, options = {}) => {
    const { skip, limit, session, lean = true } = options || {};
    let query = Model.find(conditions);
    if (select) query = query.select(ensurePopulatePathInSelect(select, populate));
    if (populate) query = query.populate(populate);
    if (skip) query = query.skip(Number(skip));
    if (limit) query = query.limit(Number(limit));
    if (session) query = query.session(session);
    if (lean !== false) query = query.lean();
    return await query.exec();
};

export const countBy = async (Model, conditions = {}, options = {}) => {
    const { session } = options || {};
    let query = Model.countDocuments(conditions);
    if (session) query = query.session(session);
    return await query.exec();
};

export const updateById = async (Model, id, updateData, options = {}) => {
    if (!id) return null;
    const { session, lean = true, ...mongooseOptions } = options || {};
    let query = Model.findByIdAndUpdate(id, updateData, { returnDocument: 'after', ...mongooseOptions });
    if (session) query = query.session(session);
    if (lean !== false) query = query.lean();
    return await query.exec();
};

export const deleteById = async (Model, id, options = {}) => {
    if (!id) return null;
    const { session, ...mongooseOptions } = options || {};
    let query = Model.findByIdAndDelete(id, mongooseOptions);
    if (session) query = query.session(session);
    return await query.exec();
};

// ========================================================================= //
//                              User Model                                   //
// ========================================================================= //

export const getUserBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(User, conditions, select, populate, options);
};

export const getUsersBy = async (conditions = {}, select = '', populate = null, options = {}) => {
    return await getManyBy(User, conditions, select, populate, options);
};

export const getUserById = async (id, select = '', populate = null, options = {}) => {
    return await getById(User, id, select, populate, options);
};

// ========================================================================= //
//                              Vendor Model                                 //
// ========================================================================= //

export const getBusinessBy = async (conditions, select = '', populate = null, options = {}) => {
    const vendor = await getBy(Vendor, conditions, select, populate, options);
    if (vendor && vendor._id && mongoose.Types.ObjectId.isValid(vendor._id)) {
        try {
            const closures = await getManyBy(VendorClosure, { vendor: vendor._id, isActive: true }, '', null, { startDate: 1 }, options);
            if (closures) {
                vendor.closurePeriods = closures;
            }
        } catch (e) {
            getLogger().warn({ err: e, vendorId: vendor._id }, '[queryHelpers:getBusinessBy] Failed to load vendor closures');
        }
    }
    return vendor;
};

export const getBusinessById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Vendor, id, select, populate, options);
};

export const getBusinessByUserId = async (userId, select = '', populate = { path: 'user' }, options = {}) => {
    return await getBusinessBy({ user: userId, deletedAt: null }, select, populate, options);
};

export const getBusinessByIdAndUserId = async (id, userId, select = '', populate = { path: 'user' }, options = {}) => {
    return await getBusinessBy({ _id: id, user: userId, deletedAt: null }, select, populate, options);
};

export const getVendorsBy = async (conditions = {}, select = '', populate = null, options = {}) => {
    return await getManyBy(Vendor, conditions, select, populate, options);
};

export const getVendorDocumentsBy = async (conditions = {}, select = '', populate = null, options = {}) => {
    return await getManyBy(VendorDocument, conditions, select, populate, options);
};

// ========================================================================= //
//                              VendorDocument Model                         //
// ========================================================================= //

export const getVendorDocumentById = async (id, select = '', populate = null, options = {}) => {
    return await getById(VendorDocument, id, select, populate, options);
};

export const getVendorDocumentBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getManyBy(VendorDocument, conditions, select, populate, options);
};

export const getVendorDocumentsByUserId = async (userId, select = '', populate = null, options = {}) => {
    return await getVendorDocumentsBy({ user: userId, deletedAt: null }, select, populate, options);
};

export const getVendorDocumentsByBusinessId = async (businessId, select = '', populate = null, options = {}) => {
    return await getVendorDocumentsBy({ vendor: businessId, deletedAt: null }, select, populate, options);
};

// ========================================================================= //
//                              VendorClosure Model                          //
// ========================================================================= //

export const getVendorClosureById = async (id, select = '', populate = null, options = {}) => {
    return await getById(VendorClosure, id, select, populate, options);
};

export const getVendorClosureBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(VendorClosure, conditions, select, populate, options);
};

export const getVendorClosuresBy = async (conditions = {}, select = '', populate = null, sort = { startDate: 1 }, options = {}) => {
    return await getManyBy(VendorClosure, conditions, select, populate, sort, options);
};

export const getVendorClosuresByBusinessId = async (businessId, select = '', populate = null, options = {}) => {
    return await getVendorClosuresBy({ vendor: businessId, deletedAt: null }, select, populate, options);
};

export const getVendorClosuresByUserId = async (userId, select = '', populate = null, options = {}) => {
    return await getVendorClosuresBy({ user: userId, deletedAt: null }, select, populate, options);
};

// ========================================================================= //
//                              Booking Model                                //
// ========================================================================= //

export const getBookingById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Booking, id, select, populate, options);
};

export const getBookingBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Booking, conditions, select, populate, options);
};

export const getBookingsBy = async (conditions = {}, select = '', populate = null, options = {}) => {
    return await getManyBy(Booking, conditions, select, populate, options);
};

export const getBookingsByBusinessId = async (businessId, select = '', populate = null, options = {}) => {
    return await getManyBy(Booking, { vendor: businessId, deletedAt: null }, select, populate, options);
};

export const getBookingsByUserId = async (userId, select = '', populate = null, options = {}) => {
    return await getManyBy(Booking, { user: userId, deletedAt: null }, select, populate, options);
};

export const countBookingsBy = async (conditions = {}, options = {}) => {
    return await countBy(Booking, conditions, options);
};

// ========================================================================= //
//                              Package Model                                //
// ========================================================================= //

export const getPackageById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Package, id, select, populate, options);
};

export const getPackageBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Package, conditions, select, populate, options);
};

export const getPackagesBy = async (conditions = {}, select = '', populate = null, options = {}) => {
    return await getManyBy(Package, conditions, select, populate, options);
};

export const getPackageByUserId = async (userId, select = '', populate = null, options = {}) => {
    return await getPackageBy({ user: userId, deletedAt: null }, select, populate, options);
};

export const getPackageByBusinessId = async (businessId, select = '', populate = null, options = {}) => {
    return await getPackageBy({ vendor: businessId, deletedAt: null }, select, populate, options);
};

export const countPackagesBy = async (conditions = {}, options = {}) => {
    return await countBy(Package, conditions, options);
};

export const getPackageItemById = async (itemId, populate = null) => {
    const pkg = await getPackageBy({
        $or: Object.values(SCHEMA_KEYS).map(key => ({ [`${key}._id`]: itemId }))
    }, '', populate);

    if (!pkg) return null;

    for (const key of Object.values(SCHEMA_KEYS)) {
        if (Array.isArray(pkg[key])) {
            const item = pkg[key].find(i => i._id.toString() === itemId.toString());
            if (item) {
                const categorySlug = Object.keys(CATEGORY_MAP).find(k => CATEGORY_MAP[k] === key) || key;
                const category = await getCategoryBySlug(categorySlug, '_id');

                return {
                    ...item,
                    category: key,
                    categoryId: category ? category._id.toString() : null,
                    catalogId: pkg._id.toString(),
                    vendor: pkg.vendor?._id ? pkg.vendor._id.toString() : (pkg.vendor ? pkg.vendor.toString() : null)
                };
            }
        }
    }
    return null;
};

// ========================================================================= //
//                              Category Model                               //
// ========================================================================= //

export const getCategoryBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Category, conditions, select, populate, options);
};

export const getCategoryById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Category, id, select, populate, options);
};

export const getCategoryBySlug = async (slug, select = '', populate = null, options = {}) => {
    return await getCategoryBy({ slug: slug.toLowerCase() }, select, populate, options);
};

export const getCategoriesBy = async (conditions = {}, select = '', populate = null, options = {}) => {
    return await getManyBy(Category, conditions, select, populate, options);
};

export const countCategoriesBy = async (conditions = {}, options = {}) => {
    return await countBy(Category, conditions, options);
};

// ========================================================================= //
//                          CategoryDocument Model                           //
// ========================================================================= //

export const getCategoryDocumentBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(CategoryDocument, conditions, select, populate, options);
};

export const getCategoryDocumentById = async (id, select = '', populate = null, options = {}) => {
    return await getById(CategoryDocument, id, select, populate, options);
};

export const getCategoryDocumentsBy = async (conditions = {}, select = '', populate = null, options = {}) => {
    return await getManyBy(CategoryDocument, conditions, select, populate, options);
};

// ========================================================================= //
//                               Review Model                                //
// ========================================================================= //

export const getReviewById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Review, id, select, populate, options);
};

export const getReviewsBy = async (conditions = {}, select = '', populate = null, sort = { createdAt: -1 }, options = {}) => {
    return await getManyBy(Review, conditions, select, populate, sort, options);
};

export const getReviewBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Review, conditions, select, populate, options);
};

export const getReviewsByItemId = async (itemId, populate = [{ path: 'user', select: 'name profileImage' }, { path: 'vendor', select: 'ownerName businessName profileImage' }]) => {
    return await getReviewsBy({ $or: [{ 'item.itemId': itemId.toString() }], isVisible: true }, '', populate);
};

export const countReviewsBy = async (conditions = {}, options = {}) => {
    return await countBy(Review, conditions, options);
};

/**
 * Fetch a single Notification record by custom conditions.
 */
export const getNotificationBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Notification, conditions, select, populate, options);
};

/**
 * Fetch a Notification record by ID.
 */
export const getNotificationById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Notification, id, select, populate, options);
};

/**
 * Fetch multiple Notification records by custom conditions.
 */
export const getNotificationsBy = async (conditions = {}, select = '', populate = null, sort = { createdAt: -1 }, options = {}) => {
    return await getManyBy(Notification, conditions, select, populate, sort, options);
};

/**
 * Count Notification records by custom conditions.
 */
export const countNotificationsBy = async (conditions = {}, options = {}) => {
    return await countBy(Notification, conditions, options);
};

/**
 * Fetch a single Policy record by custom conditions.
 */
export const getPolicyBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Policy, conditions, select, populate, options);
};

/**
 * Fetch a Policy record by ID.
 */
export const getPolicyById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Policy, id, select, populate, options);
};

/**
 * Fetch multiple Policy records by custom conditions.
 */
export const getPoliciesBy = async (conditions = {}, select = '', populate = null, options = {}) => {
    return await getManyBy(Policy, conditions, select, populate, options);
};

/**
 * Fetch a single CancellationPolicy record by custom conditions.
 */
export const getCancellationPolicyBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(CancellationPolicy, conditions, select, populate, options);
};

/**
 * Fetch a CancellationPolicy record by ID.
 */
export const getCancellationPolicyById = async (id, select = '', populate = null, options = {}) => {
    return await getById(CancellationPolicy, id, select, populate, options);
};

/**
 * Fetch multiple CancellationPolicy records by custom conditions.
 */
export const getCancellationPoliciesBy = async (conditions = {}, select = '', populate = null, sort = { sortOrder: 1, createdAt: -1 }, options = {}) => {
    return await getManyBy(CancellationPolicy, conditions, select, populate, sort, options);
};

/**
 * Count CancellationPolicy records matching custom conditions.
 */
export const countCancellationPoliciesBy = async (conditions = {}) => {
    return await countBy(CancellationPolicy, conditions);
};

/**
 * Fetch a single Blog record by custom conditions.
 */
export const getBlogBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Blog, conditions, select, populate, options);
};

/**
 * Fetch a Blog record by ID.
 */
export const getBlogById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Blog, id, select, populate, options);
};

/**
 * Fetch multiple Blog records by custom conditions.
 */
export const getBlogsBy = async (conditions = {}, select = '', populate = null, sort = { createdAt: -1 }, options = {}) => {
    return await getManyBy(Blog, conditions, select, populate, sort, options);
};

/**
 * Count Blog records by custom conditions.
 */
export const countBlogsBy = async (conditions = {}, options = {}) => {
    return await countBy(Blog, conditions, options);
};

/**
 * Fetch a single Country record by custom conditions.
 */
export const getCountryBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Country, conditions, select, populate, options);
};

/**
 * Fetch a Country record by ID.
 */
export const getCountryById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Country, id, select, populate, options);
};

/**
 * Fetch multiple Country records by custom conditions.
 */
export const getCountriesBy = async (conditions = {}, select = '', populate = null, sort = { name: 1 }, options = {}) => {
    return await getManyBy(Country, conditions, select, populate, sort, options);
};

/**
 * Fetch a single State record by custom conditions.
 */
export const getStateBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(State, conditions, select, populate, options);
};

/**
 * Fetch a State record by ID.
 */
export const getStateById = async (id, select = '', populate = null, options = {}) => {
    return await getById(State, id, select, populate, options);
};

/**
 * Fetch multiple State records by custom conditions.
 */
export const getStatesBy = async (conditions = {}, select = '', populate = null, sort = { name: 1 }, options = {}) => {
    return await getManyBy(State, conditions, select, populate, sort, options);
};

/**
 * Fetch a single Inventory record by custom conditions.
 */
export const getInventoryBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Inventory, conditions, select, populate, options);
};

/**
 * Fetch an Inventory record by ID.
 */
export const getInventoryById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Inventory, id, select, populate, options);
};

/**
 * Fetch multiple Inventory records by custom conditions.
 */
export const getInventoriesBy = async (conditions = {}, select = '', populate = null, options = {}) => {
    return await getManyBy(Inventory, conditions, select, populate, options);
};

/**
 * Fetch a Setting record by custom conditions (default singleton {}).
 */
export const getSettingBy = async (conditions = {}, select = '', populate = null, options = {}) => {
    return await getBy(Setting, conditions, select, populate, options);
};

/**
 * Fetch a Setting record by ID.
 */
export const getSettingById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Setting, id, select, populate, options);
};

/**
 * Fetch multiple Setting records by custom conditions.
 */
export const getSettingsBy = async (conditions = {}, select = '', populate = null, options = {}) => {
    return await getManyBy(Setting, conditions, select, populate, options);
};

/**
 * Fetch a single Dispute record by custom conditions.
 */
export const getDisputeBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Dispute, conditions, select, populate, options);
};

/**
 * Fetch a Dispute record by ID.
 */
export const getDisputeById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Dispute, id, select, populate, options);
};

/**
 * Fetch multiple Dispute records by custom conditions.
 */
export const getDisputesBy = async (conditions = {}, select = '', populate = null, sort = { createdAt: -1 }, options = {}) => {
    return await getManyBy(Dispute, conditions, select, populate, sort, options);
};

/**
 * Count Dispute records by custom conditions.
 */
export const countDisputesBy = async (conditions = {}, options = {}) => {
    return await countBy(Dispute, conditions, options);
};

/**
 * Fetch a single Dispute Message record by custom conditions.
 */
export const getDisputeMessageBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Message, conditions, select, populate, options);
};

/**
 * Fetch multiple Dispute Message records by custom conditions.
 */
export const getDisputeMessagesBy = async (conditions = {}, select = '', populate = null, options = {}) => {
    return await getManyBy(Message, conditions, select, populate, options);
};

/**
 * Fetch a Wishlist record by custom conditions.
 */
export const getWishlistBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Wishlist, conditions, select, populate, options);
};

/**
 * Fetch a Wishlist record by ID.
 */
export const getWishlistById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Wishlist, id, select, populate, options);
};

/**
 * Fetch multiple Wishlist records by custom conditions.
 */
export const getWishlistsBy = async (conditions = {}, select = '', populate = null, options = {}) => {
    return await getManyBy(Wishlist, conditions, select, populate, options);
};

/**
 * Fetch an EmergencyAlert record by custom conditions.
 */
export const getEmergencyAlertBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(EmergencyAlert, conditions, select, populate, options);
};

/**
 * Fetch an EmergencyAlert record by ID.
 */
export const getEmergencyAlertById = async (id, select = '', populate = null, options = {}) => {
    return await getById(EmergencyAlert, id, select, populate, options);
};

/**
 * Fetch multiple EmergencyAlert records by custom conditions.
 */
export const getEmergencyAlertsBy = async (conditions = {}, select = '', populate = null, sort = { createdAt: -1 }, options = {}) => {
    return await getManyBy(EmergencyAlert, conditions, select, populate, sort, options);
};

/**
 * Count EmergencyAlert records by custom conditions.
 */
export const countEmergencyAlertsBy = async (conditions = {}, options = {}) => {
    return await countBy(EmergencyAlert, conditions, options);
};

/**
 * Fetch an Inquiry record by custom conditions.
 */
export const getInquiryBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Inquiry, conditions, select, populate, options);
};

/**
 * Fetch an Inquiry record by ID.
 */
export const getInquiryById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Inquiry, id, select, populate, options);
};

/**
 * Fetch multiple Inquiry records by custom conditions.
 */
export const getInquiriesBy = async (conditions = {}, select = '', populate = null, sort = { createdAt: -1 }, options = {}) => {
    return await getManyBy(Inquiry, conditions, select, populate, sort, options);
};

/**
 * Count Inquiry records by custom conditions.
 */
export const countInquiriesBy = async (conditions = {}, options = {}) => {
    return await countBy(Inquiry, conditions, options);
};

/**
 * Fetch a Coupon record by custom conditions.
 */
export const getCouponBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Coupon, conditions, select, populate, options);
};

/**
 * Fetch a Coupon record by ID.
 */
export const getCouponById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Coupon, id, select, populate, options);
};

/**
 * Fetch multiple Coupon records by custom conditions.
 */
export const getCouponsBy = async (conditions = {}, select = '', populate = null, sort = { createdAt: -1 }, options = {}) => {
    return await getManyBy(Coupon, conditions, select, populate, sort, options);
};

/**
 * Count Coupon records by custom conditions.
 */
export const countCouponsBy = async (conditions = {}, options = {}) => {
    return await countBy(Coupon, conditions, options);
};

/**
 * Fetch a Conversation record by custom conditions.
 */
export const getConversationBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Conversation, conditions, select, populate, options);
};

/**
 * Fetch a Conversation record by ID.
 */
export const getConversationById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Conversation, id, select, populate, options);
};

/**
 * Fetch multiple Conversation records by custom conditions.
 */
export const getConversationsBy = async (conditions = {}, select = '', populate = null, sort = { updatedAt: -1 }, options = {}) => {
    return await getManyBy(Conversation, conditions, select, populate, sort, options);
};

/**
 * Count Conversation records by custom conditions.
 */
export const countConversationsBy = async (conditions = {}, options = {}) => {
    return await countBy(Conversation, conditions, options);
};

/**
 * Fetch a ChatMessage record by custom conditions.
 */
export const getChatMessageBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(ChatMessage, conditions, select, populate, options);
};

/**
 * Fetch a ChatMessage record by ID.
 */
export const getChatMessageById = async (id, select = '', populate = null, options = {}) => {
    return await getById(ChatMessage, id, select, populate, options);
};

/**
 * Fetch multiple ChatMessage records by custom conditions.
 */
export const getChatMessagesBy = async (conditions = {}, select = '', populate = null, sort = { createdAt: 1 }, options = {}) => {
    return await getManyBy(ChatMessage, conditions, select, populate, sort, options);
};

/**
 * Count ChatMessage records by custom conditions.
 */
export const countChatMessagesBy = async (conditions = {}, options = {}) => {
    return await countBy(ChatMessage, conditions, options);
};

/**
 * Fetch a WebhookEvent record by custom conditions.
 */
export const getWebhookEventBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(WebhookEvent, conditions, select, populate, options);
};

/**
 * Fetch a WebhookEvent record by ID.
 */
export const getWebhookEventById = async (id, select = '', populate = null, options = {}) => {
    return await getById(WebhookEvent, id, select, populate, options);
};

/**
 * Fetch multiple WebhookEvent records by custom conditions.
 */
export const getWebhookEventsBy = async (conditions = {}, select = '', populate = null, sort = { createdAt: -1 }, options = {}) => {
    return await getManyBy(WebhookEvent, conditions, select, populate, sort, options);
};

/**
 * Fetch an AuditLog record by custom conditions.
 */
export const getAuditLogBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(AuditLog, conditions, select, populate, options);
};

/**
 * Fetch an AuditLog record by ID.
 */
export const getAuditLogById = async (id, select = '', populate = null, options = {}) => {
    return await getById(AuditLog, id, select, populate, options);
};

/**
 * Fetch multiple AuditLog records by custom conditions.
 */
export const getAuditLogsBy = async (conditions = {}, select = '', populate = null, sort = { createdAt: -1 }, options = {}) => {
    return await getManyBy(AuditLog, conditions, select, populate, sort, options);
};

/**
 * Count AuditLog records by custom conditions.
 */
export const countAuditLogsBy = async (conditions = {}, options = {}) => {
    return await countBy(AuditLog, conditions, options);
};

/**
 * Fetch a Banner record by custom conditions.
 */
export const getBannerBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(Banner, conditions, select, populate, options);
};

/**
 * Fetch a Banner record by ID.
 */
export const getBannerById = async (id, select = '', populate = null, options = {}) => {
    return await getById(Banner, id, select, populate, options);
};

/**
 * Fetch multiple Banner records by custom conditions.
 */
export const getBannersBy = async (conditions = {}, select = '', populate = null, sort = { priority: -1 }, options = {}) => {
    return await getManyBy(Banner, conditions, select, populate, sort, options);
};

/**
 * Count Banner records by custom conditions.
 */
export const countBannersBy = async (conditions = {}, options = {}) => {
    return await countBy(Banner, conditions, options);
};

/**
 * Fetch a SearchLog record by custom conditions.
 */
export const getSearchLogBy = async (conditions, select = '', populate = null, options = {}) => {
    return await getBy(SearchLog, conditions, select, populate, options);
};

/**
 * Fetch multiple SearchLog records by custom conditions.
 */
export const getSearchLogsBy = async (conditions = {}, select = '', populate = null, sort = { createdAt: -1 }, options = {}) => {
    return await getManyBy(SearchLog, conditions, select, populate, sort, options);
};

/**
 * Count SearchLog records by custom conditions.
 */
export const countSearchLogsBy = async (conditions = {}, options = {}) => {
    return await countBy(SearchLog, conditions, options);
};

export default {
    getById,
    getBy,
    getManyBy,
    countBy,
    updateById,
    deleteById,
    // User
    getUserBy,
    getUserById,
    getUsersBy,
    // Vendor
    getBusinessBy,
    getBusinessById,
    getBusinessByUserId,
    getBusinessByIdAndUserId,
    getVendorsBy,
    getVendorDocumentsBy,
    getVendorDocumentById,
    getVendorDocumentBy,
    getVendorClosureBy,
    getVendorClosureById,
    getVendorClosuresBy,
    // Booking
    getBookingBy,
    getBookingById,
    getBookingsBy,
    countBookingsBy,
    // Package
    getPackageBy,
    getPackageById,
    getPackagesBy,
    countPackagesBy,
    getPackageItemById,
    // Category
    getCategoryBy,
    getCategoriesBy,
    getCategoryById,
    getCategoryBySlug,
    countCategoriesBy,
    getCategoryDocumentBy,
    getCategoryDocumentById,
    getCategoryDocumentsBy,
    // Review
    getReviewBy,
    getReviewById,
    getReviewsBy,
    countReviewsBy,
    getReviewsByItemId,
    // Notification
    getNotificationBy,
    getNotificationById,
    getNotificationsBy,
    countNotificationsBy,
    // Policy
    getPolicyBy,
    getPolicyById,
    getPoliciesBy,
    // CancellationPolicy
    getCancellationPolicyBy,
    getCancellationPolicyById,
    getCancellationPoliciesBy,
    countCancellationPoliciesBy,
    // Blog
    getBlogBy,
    getBlogById,
    getBlogsBy,
    countBlogsBy,
    // Location
    getCountryBy,
    getCountryById,
    getCountriesBy,
    getStateBy,
    getStateById,
    getStatesBy,
    // Inventory
    getInventoryBy,
    getInventoryById,
    getInventoriesBy,
    // Setting
    getSettingBy,
    getSettingById,
    getSettingsBy,
    // Dispute & Messages
    getDisputeBy,
    getDisputeById,
    getDisputesBy,
    countDisputesBy,
    getDisputeMessageBy,
    getDisputeMessagesBy,
    // Chat
    getConversationBy,
    getConversationById,
    getConversationsBy,
    countConversationsBy,
    getChatMessageBy,
    getChatMessageById,
    getChatMessagesBy,
    countChatMessagesBy,
    // Emergency & Inquiry & Coupon
    getWishlistBy,
    getWishlistById,
    getWishlistsBy,
    getEmergencyAlertBy,
    getEmergencyAlertById,
    getEmergencyAlertsBy,
    countEmergencyAlertsBy,
    getInquiryBy,
    getInquiryById,
    getInquiriesBy,
    countInquiriesBy,
    getCouponBy,
    getCouponById,
    getCouponsBy,
    countCouponsBy,
    // Webhook & Audit & Banner & SearchLog
    getWebhookEventBy,
    getWebhookEventById,
    getWebhookEventsBy,
    getAuditLogBy,
    getAuditLogById,
    getAuditLogsBy,
    countAuditLogsBy,
    getBannerBy,
    getBannerById,
    getBannersBy,
    countBannersBy,
    getSearchLogBy,
    getSearchLogsBy,
    countSearchLogsBy,
    getVendorDocumentsByUserId,
    getVendorDocumentsByBusinessId,
    getVendorClosuresByBusinessId,
    getVendorClosuresByUserId,
    getBookingsByBusinessId,
    getBookingsByUserId,
    getPackageByUserId,
    getPackageByBusinessId
};
