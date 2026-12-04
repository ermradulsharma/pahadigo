import Controller from '@/core/Controllers/Controller.js';
import { HTTP_STATUS, RESPONSE_MESSAGES } from '@/core/Constants/index.js';
import CancellationPolicy from '@/core/Models/CancellationPolicy';
import { getLogger } from '@/core/Lib/logger.js';

class PolicyController extends Controller {

    // GET /vendor/packages/policy/cancellation
    async getCancellationPolicy(req) {
        try {
            const policies = await CancellationPolicy.aggregate([
                { $match: { isActive: true, deletedAt: null } },
                { $sort: { sortOrder: 1, createdAt: -1 } },
                {
                    $project: {
                        _id: 0,
                        id: { $toString: '$_id' },
                        name: '$name',
                        slug: '$slug',
                        description: '$description',
                        summary: '$summary'
                    }
                }
            ]);
            return this.success(HTTP_STATUS.OK, RESPONSE_MESSAGES.POLICY.FETCHED, policies);
        } catch (error) {
            return this.handleError(error, req, 'getCancellationPolicy');

        }
    }
}

export default new PolicyController;
