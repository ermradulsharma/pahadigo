import Controller from '@/core/Controllers/Controller.js';
import { HTTP_STATUS, RESPONSE_MESSAGES } from '@/core/Constants/index.js';
import { Package, SearchLog, Wishlist } from '@/core/Models/index.js';
import { getCategoriesBy, getSearchLogsBy } from '@/core/Helpers/queryHelpers.js';
import { parseQuery } from '@/core/Helpers/search.js';
import getWishlistPackages, { addToWishlistItem } from '@/core/Helpers/Package/wishlistPackage.js';
import { schemaKey } from '@/core/Helpers/Package/shared.js';

/**
 * TravellerController (Traveller Role) - Handles Wishlist, Search History, and preferences.
 */
class TravellerController extends Controller {

    // GET /traveller/recent-searches
    async getRecentSearches(req) {
        try {
            const userId = this.ensureAuth(req);
            const searches = await getSearchLogsBy({ user: userId }, 'query count lastSearched resultsCount', null, { lastSearched: -1 }, { limit: 20 });
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.SEARCH.FETCHED, searches);
        } catch (error) {
            return this.handleError(error, req, 'getRecentSearches');
        }
    }

    // DELETE /traveller/recent-searches
    async clearRecentSearches(req) {
        try {
            const userId = this.ensureAuth(req);
            await SearchLog.deleteMany({ user: userId });
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.SEARCH.CLEARED);
        } catch (error) {
            return this.handleError(error, req, 'clearRecentSearches');
        }
    }

    // GET /traveller/wishlist
    async getWishlist(req) {
        try {
            const userId = this.ensureAuth(req);
            const options = parseQuery(req.url);
            const result = await getWishlistPackages({ userId, ...options });

            const isEmpty = !result || (Array.isArray(result.items) ? result.items.length === 0 : Object.keys(result).length === 0);
            const message = isEmpty ? RESPONSE_MESSAGES.WISHLIST.EMPTY : RESPONSE_MESSAGES.WISHLIST.FETCHED;
            if (result?.pagination) return this.paginatedSuccess(HTTP_STATUS.OK, message, result.items, result.pagination);
            return this.success(HTTP_STATUS.OK, message, result);
        } catch (error) {
            return this.handleError(error, req, 'getWishlist');
        }
    }

    // POST /traveller/wishlist
    async addToWishlist(req, { params }) {
        try {
            const userId = this.ensureAuth(req);
            const { id: itemId, objectId } = this.ensureObjectId(params?.itemId, RESPONSE_MESSAGES.VALIDATION.INVALID_ITEM_ID);
            await addToWishlistItem(userId, itemId, objectId);
            return this.success(HTTP_STATUS.CREATED, RESPONSE_MESSAGES.WISHLIST.ADDED);
        } catch (error) {
            return this.handleError(error, req, 'addToWishlist');
        }
    }

    async removeFromWishlist(req, { params }) {
        try {
            const userId = this.ensureAuth(req);
            const { id: itemId } = this.ensureObjectId(params?.itemId, RESPONSE_MESSAGES.VALIDATION.INVALID_ITEM_ID);
            await Wishlist.deleteOne({ user: userId, itemId: itemId });
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.WISHLIST.REMOVED);
        } catch (error) {
            return this.handleError(error, req, 'removeFromWishlist');
        }
    }
}

const travellerController = new TravellerController();
export default travellerController;
