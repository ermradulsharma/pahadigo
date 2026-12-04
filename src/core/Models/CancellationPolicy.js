import mongoose from 'mongoose';
import { DEFAULTS } from '../Constants/index.js';
import { slugify } from '../Helpers/stringUtils.js';

/**
 * Tiered refund rule window for a cancellation policy.
 * Evaluates refund percentage based on hours remaining before booking startDate.
 */
const CancellationRuleSchema = new mongoose.Schema({
    hoursBeforeStart: { type: Number, required: DEFAULTS.TRUE, min: DEFAULTS.COUNTS.ZERO },
    refundPercentage: { type: Number, required: DEFAULTS.TRUE, min: DEFAULTS.COUNTS.ZERO, max: 100 },
    deductionFee: { type: Number, default: DEFAULTS.COUNTS.ZERO, min: DEFAULTS.COUNTS.ZERO },
    label: { type: String, trim: DEFAULTS.TRUE, default: DEFAULTS.NULL }
}, { _id: DEFAULTS.FALSE });

/**
 * CancellationPolicy Schema
 * Stores admin-defined cancellation policies that vendors can freely choose per package item.
 */
const CancellationPolicySchema = new mongoose.Schema({
    name: { type: String, required: DEFAULTS.TRUE, trim: DEFAULTS.TRUE },
    slug: { type: String, required: DEFAULTS.TRUE, unique: DEFAULTS.TRUE, lowercase: DEFAULTS.TRUE, trim: DEFAULTS.TRUE },
    type: {
        type: String,
        enum: ['flexible', 'moderate', 'strict', 'non_refundable', 'custom'],
        default: 'custom',
        lowercase: DEFAULTS.TRUE,
        trim: DEFAULTS.TRUE
    },
    summary: { type: String, trim: DEFAULTS.TRUE, default: DEFAULTS.NULL },
    description: { type: String, trim: DEFAULTS.TRUE, default: DEFAULTS.NULL },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: DEFAULTS.NULL },

    isRefundable: { type: Boolean, default: DEFAULTS.TRUE },
    isPlatformFeeRefundable: { type: Boolean, default: DEFAULTS.FALSE },
    freeCancellationHours: { type: Number, default: DEFAULTS.COUNTS.ZERO, min: DEFAULTS.COUNTS.ZERO },
    rules: { type: [CancellationRuleSchema], default: [] },

    isSystem: { type: Boolean, default: DEFAULTS.FALSE },
    isDefault: { type: Boolean, default: DEFAULTS.FALSE },
    sortOrder: { type: Number, default: DEFAULTS.COUNTS.ZERO },
    isActive: { type: Boolean, default: DEFAULTS.TRUE },
    deletedAt: { type: Date, default: DEFAULTS.NULL }
}, {
    timestamps: DEFAULTS.TRUE,
    toJSON: { virtuals: DEFAULTS.TRUE, getters: DEFAULTS.TRUE, minimize: DEFAULTS.FALSE },
    toObject: { virtuals: DEFAULTS.TRUE, getters: DEFAULTS.TRUE, minimize: DEFAULTS.FALSE }
});

CancellationPolicySchema.index({ isActive: 1, deletedAt: 1, sortOrder: 1 });

CancellationPolicySchema.pre('validate', async function () {
    if (!this.slug && this.name) {
        this.slug = slugify(this.name).replace(/^-+|-+$/g, '');
    }
});

CancellationPolicySchema.pre('save', async function () {
    if (!this.isRefundable) {
        this.rules = [];
        this.freeCancellationHours = DEFAULTS.COUNTS.ZERO;
        return;
    }

    if (Array.isArray(this.rules) && this.rules.length > 1) {
        // Keep slabs sorted descending by hoursBeforeStart for deterministic evaluation
        this.rules.sort((a, b) => b.hoursBeforeStart - a.hoursBeforeStart);
    }
});

const CancellationPolicy = mongoose.models.CancellationPolicy || mongoose.model('CancellationPolicy', CancellationPolicySchema);
export default CancellationPolicy;
