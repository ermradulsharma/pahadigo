/**
 * @file wishlistPackage.js
 * @module core/Helpers/Package/wishlistPackage
 * @description High-performance MongoDB Aggregation Pipeline engine for retrieving, filtering,
 * and formatting a traveller's wishlisted packages.
 * Executes single-pipeline joins across Wishlist, Package, Review, and Category collections.
 */

import mongoose from 'mongoose';
import Wishlist from '@/core/Models/Wishlist.js';
import Category from '@/core/Models/Category.js';
import { getCategoriesBy } from '@/core/Helpers/queryHelpers.js';
import { paginateArray } from '@/core/Helpers/queryUtils.js';
import { packageItemResponse } from './packageResponse.js';
import { normalizeCoordinates, calculateDistanceKm } from '@/core/Services/Shared/PackageCore.js';
import { schemaKey } from './shared.js';
import { toObjectId } from '@/core/Helpers/objectId.js';
import { escapeRegex } from '@/core/Helpers/security.js';

import Package from '@/core/Models/Package.js';
import AppError from '@/core/Helpers/AppError.js';
import { RESPONSE_MESSAGES } from '@/core/Constants/index.js';


let cachedCategories = null;
let lastCategoryFetch = 0;

const SORT_STAGES = {
    price_asc: { $sort: { 'pricing.sellingPrice': 1 } },
    price_desc: { $sort: { 'pricing.sellingPrice': -1 } },
    rating_desc: { $sort: { 'rating.average': -1, 'rating.count': -1 } },
    top_rated: { $sort: { 'rating.average': -1, 'rating.count': -1 } }
};

const PACKAGE_KEYS = Object.keys(Package.schema.paths).filter((key) => Package.schema.path(key)?.$isMongooseDocumentArray);

/**
 * Maps Category Name/Slug to its corresponding Package array field name.
 * Package schema fields are camelCase versions of Category names:
 * e.g. 'Chardham Tour'       -> 'chardhamTour'
 *      'Bungee Jumping'      -> 'bungeeJumping'
 *      'Custom Trip'         -> 'customTrip'
 * Special case:
 *      'Bike/Scooter Rental' -> 'vehicleRental'
 * @param {string} name
 * @param {string} slug
 * @returns {string}
 */
function nameToPackageField(name = '', slug = '') {
    const cleanSlug = (slug || '').toLowerCase().trim();
    const cleanName = (name || '').trim();
    if (cleanSlug === 'bike-scooter-rental' || cleanName.toLowerCase() === 'bike/scooter rental') {
        return 'vehicleRental';
    }
    return cleanName
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
        .replace(/^[A-Z]/, chr => chr.toLowerCase());
}

/**
 * Dynamically fetches active categories from Category Model with caching
 * @returns {Promise<Array<Object>>}
 */
async function getActiveCategories() {
    const now = Date.now();
    if (cachedCategories && (now - lastCategoryFetch < 5 * 60 * 1000)) {
        return cachedCategories;
    }
    cachedCategories = await getCategoriesBy({ isActive: true });
    lastCategoryFetch = now;
    return cachedCategories;
}

/**
 * Retrieves, filters, and formats a traveller's wishlist package items via a single MongoDB Aggregation Pipeline.
 *
 * @async
 * @param {Object} options - Normalized query options from parseQuery
 * @param {string|mongoose.Types.ObjectId} options.userId - Authenticated user's ObjectId
 * @param {number} [options.page=1] - 1-indexed page number
 * @param {number} [options.limit=10] - Items per page (0 returns all)
 * @param {number} [options.minPrice=0] - Minimum selling price filter
 * @param {number|null} [options.maxPrice=null] - Maximum selling price filter
 * @param {boolean} [options.isFlat=true] - Flat output format (true) or categorized dictionary (false)
 * @param {string} [options.sort=''] - Sort order ('price_asc' | 'price_desc' | 'rating_desc' | 'oldest')
 * @param {string} [options.query=''] - Keyword search across title, description, address, city, category
 * @param {string} [options.category=''] - Category filter (slug or name)
 * @param {number|null} [options.lat=null] - Latitude coordinate for geo-radius filter
 * @param {number|null} [options.lng=null] - Longitude coordinate for geo-radius filter
 * @param {number|null} [options.radius=null] - Distance radius in kilometers
 * @param {string} [options.address=''] - Location/city text filter
 * 
 * @returns {Promise<{ items: Array<Object>, pagination: Object } | Object<string, Array<Object>>>}
 */
export async function getWishlistPackages(options = {}) {
    const { userId, page = 1, limit = 10, minPrice = 0, maxPrice = null, format = 'grouped', sort = '', query = '', category = '', lat = null, lng = null, radius = null, address = '' } = options;
    const isFlat = format !== '' && format !== 'grouped';
    const userObjectId = toObjectId(userId);
    if (!userObjectId) return isFlat ? paginateArray([], page, limit) : {};
    const categories = await getActiveCategories();


    const pipeline = [
        { $match: { user: userObjectId } },
        { $sort: { createdAt: sort === 'oldest' ? 1 : -1 } },
        {
            $lookup: {
                from: 'packages',
                let: { targetItemId: '$itemId' },
                pipeline: [
                    { $match: { deletedAt: null } },
                    {
                        $project: {
                            items: {
                                $concatArrays: categories.map(cat => {
                                    const packageField = schemaKey(cat.name);
                                    return {
                                        $map: {
                                            input: {
                                                $filter: {
                                                    input: { $ifNull: [`$${packageField}`, []] },
                                                    as: 'item',
                                                    cond: {
                                                        $and: [
                                                            { $eq: ['$$item._id', '$$targetItemId'] },
                                                            { $ne: ['$$item.isActive', false] },
                                                            { $not: '$$item.deletedAt' }
                                                        ]
                                                    }
                                                }
                                            },
                                            as: "item",
                                            in: {
                                                $mergeObjects: [
                                                    "$$item",
                                                    {
                                                        catalogId: "$_id",
                                                        category_slug: cat.slug,
                                                        category_name: cat.name,
                                                        category_id: cat._id.toString()
                                                    }
                                                ]
                                            }
                                        }
                                    };
                                })
                            }
                        }
                    },
                    { $unwind: "$items" },
                    { $limit: 1 }
                ],
                as: 'pkg'
            }
        },
        { $unwind: "$pkg" },
        {
            $lookup: {
                from: 'reviews',
                let: { itemId: '$pkg.items._id' },
                pipeline: [
                    {
                        $match: {
                            isVisible: true,
                            $expr: {
                                $or: [
                                    { $eq: ["$item.itemId", "$$itemId"] },
                                    { $eq: ["$itemId", "$$itemId"] }
                                ]
                            }
                        }
                    },
                    {
                        $group: {
                            _id: null,
                            average: { $avg: "$rating" },
                            count: { $sum: 1 }
                        }
                    }
                ],
                as: 'reviewStats'
            }
        },
        {
            $project: {
                _id: "$pkg.items._id",
                id: "$pkg.items._id",
                title: "$pkg.items.title",
                isActive: "$pkg.items.isActive",
                pricing: "$pkg.items.pricing",
                address: "$pkg.items.location.address",
                city: '$pkg.items.location.city',
                location: "$pkg.items.location",
                photos: "$pkg.items.photos",
                category_slug: "$pkg.items.category_slug",
                category_name: "$pkg.items.category_name",
                category_id: "$pkg.items.category_id",
                rating: { $arrayElemAt: ["$reviewStats", 0] }
            }
        }
    ];

    // 1.7 Keyword / Text Filter stage
    if (query) {
        const qRegex = new RegExp(escapeRegex(query.trim()), 'i');
        pipeline.push({
            $match: {
                $or: [
                    { title: qRegex },
                    { description: qRegex },
                    { address: qRegex },
                    { city: qRegex },
                    { category_name: qRegex }
                ]
            }
        });
    }

    // 1.8 Category Filter stage
    if (category) {
        const cleanCat = category.trim().toLowerCase();
        pipeline.push({
            $match: {
                $or: [
                    { category_slug: cleanCat },
                    { category_name: { $regex: new RegExp(`^${escapeRegex(cleanCat)}$`, 'i') } }
                ]
            }
        });
    }

    // 1.9 Selling Price Range Filter stage
    if (minPrice > 0 || (maxPrice !== null && maxPrice > 0)) {
        const priceFilter = {};
        if (minPrice > 0) priceFilter.$gte = minPrice;
        if (maxPrice !== null && maxPrice > 0) priceFilter.$lte = maxPrice;
        pipeline.push({ $match: { "pricing.sellingPrice": priceFilter } });
    }

    // 1.10 Location / City Text Filter stage
    if (address) {
        const aRegex = new RegExp(escapeRegex(address.trim()), 'i');
        pipeline.push({
            $match: {
                $or: [
                    { address: aRegex },
                    { city: aRegex }
                ]
            }
        });
    }

    if (SORT_STAGES[sort]) pipeline.push(SORT_STAGES[sort]);
    let items = (await Wishlist.aggregate(pipeline)).map((item) => packageItemResponse(item, {}, item.rating, { wishlist: true })).filter(Boolean);
    const { latitude, longitude, hasCoords } = normalizeCoordinates(lat, lng);
    if (hasCoords && radius && radius > 0) {
        items = items.filter(item => {
            if (!Array.isArray(item.location) || item.location.length < 2) return false;
            const [itemLng, itemLat] = item.location;
            if ((itemLat === 0 && itemLng === 0) || isNaN(itemLat) || isNaN(itemLng)) return false;

            const dist = calculateDistanceKm(latitude, longitude, itemLat, itemLng);
            if (dist === null || isNaN(dist)) return false;

            item.distance = Math.round(dist * 10) / 10;
            return item.distance <= radius;
        });
    }
    if (!isFlat) {
        const grouped = {};
        for (const item of items) if (item.category_slug) (grouped[item.category_slug] ??= []).push(item);
        for (const key of Object.keys(grouped)) grouped[key] = paginateArray(grouped[key], page, limit);
        return grouped;
    }
    return paginateArray(items, page, limit);
}

export async function addToWishlistItem(userId, itemId, objectId) {
    const [[match], categories] = await Promise.all([
        Package.aggregate([
            {
                $match: {
                    deletedAt: null,
                    $or: PACKAGE_KEYS.map((key) => ({ [`${key}._id`]: objectId }))
                }
            },
            {
                $project: {
                    items: {
                        $concatArrays: PACKAGE_KEYS.map((key) => ({
                            $map: {
                                input: {
                                    $filter: {
                                        input: { $ifNull: [`$${key}`, []] },
                                        as: 'item',
                                        cond: {
                                            $and: [
                                                { $eq: ['$$item._id', objectId] },
                                                { $ne: ['$$item.isActive', false] },
                                                { $not: '$$item.deletedAt' }
                                            ]
                                        }
                                    }
                                },
                                as: 'item',
                                in: { key }
                            }
                        }))
                    }
                }
            },
            { $unwind: '$items' },
            { $limit: 1 },
            { $project: { _id: 0, key: '$items.key' } }
        ]),
        getActiveCategories()
    ]);

    if (!match) throw AppError.notFound(RESPONSE_MESSAGES.WISHLIST.ITEM_NOT_FOUND);

    const category = categories.find((cat) => schemaKey(cat.name) === match.key);
    if (!category) throw AppError.notFound(RESPONSE_MESSAGES.WISHLIST.ITEM_NOT_FOUND);

    try {
        await Wishlist.create({ user: userId, itemId, category: category.slug });
    } catch (error) {
        if (error?.code === 11000) throw AppError.conflict(RESPONSE_MESSAGES.ERROR.ALREADY_EXISTS);
        throw error;
    }
}

export default getWishlistPackages;
