import mongoose from 'mongoose';
import { VERIFICATION_STATUS, DEFAULTS, VENDOR_PROFILE_TYPES, STATUS } from '../Constants/index.js';

const verificationDocFields = ({ withOcr = false } = {}) => ({
    url: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
    publicId: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
    status: { type: String, enum: Object.values(VERIFICATION_STATUS), default: DEFAULTS.VENDOR_VERIFICATION_STATUS },
    reason: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
    ...(withOcr ? {
        ocrData: {
            identifiedId: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
            text: { type: String, default: DEFAULTS.NULL, select: DEFAULTS.FALSE }
        }
    } : {})
});

const VendorSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: DEFAULTS.TRUE },
    profileType: { type: String, enum: Object.values(VENDOR_PROFILE_TYPES), default: VENDOR_PROFILE_TYPES.BUSINESS },
    profileImage: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
    ownerName: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },

    personalNumber: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
    personalPanCard: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE, uppercase: DEFAULTS.TRUE },
    personalAbout: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },

    businessName: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
    businessNumber: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
    businessRegistration: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
    gstNumber: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE, uppercase: DEFAULTS.TRUE },
    businessAbout: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },

    isOperating: { type: Boolean, default: DEFAULTS.TRUE },
    isApproved: { type: Boolean, default: DEFAULTS.FALSE },
    status: { type: String, enum: Object.values(STATUS), default: DEFAULTS.STATUS },

    trustBadge: { type: String, enum: ['none', 'verified', 'super_partner'], default: 'none' },
    category: [{
        _id: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: DEFAULTS.TRUE },
        name: { type: String, required: DEFAULTS.TRUE, trim: DEFAULTS.TRUE },
        slug: { type: String, required: DEFAULTS.TRUE, lowercase: DEFAULTS.TRUE, trim: DEFAULTS.TRUE },
    }],
    address: {
        addressLine1: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
        addressLine2: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
        city: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
        state: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
        country: { type: String, default: DEFAULTS.COUNTRY, trim: DEFAULTS.TRUE },
        pincode: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
        latitude: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
        longitude: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
        location: {
            type: { type: String, enum: ['Point'] },
            coordinates: [Number]
        }
    },
    bankDetails: {
        accountHolderName: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
        accountNumber: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
        ifscCode: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE, uppercase: DEFAULTS.TRUE },
        bankName: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
        razorpayContactId: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
        razorpayFundAccountId: { type: String, default: DEFAULTS.NULL, trim: DEFAULTS.TRUE },
        cancelledCheque: verificationDocFields(),
    },
    documents: {
        aadharCard: [verificationDocFields({ withOcr: true })],
        panCard: verificationDocFields({ withOcr: true }),
        businessRegistration: verificationDocFields(),
        gstRegistration: verificationDocFields(),
    },
    deletedAt: { type: Date, default: DEFAULTS.NULL },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: DEFAULTS.NULL },
}, {
    timestamps: DEFAULTS.TRUE,
    toJSON: { virtuals: DEFAULTS.TRUE, getters: DEFAULTS.TRUE, minimize: DEFAULTS.FALSE },
    toObject: { virtuals: DEFAULTS.TRUE, getters: DEFAULTS.TRUE, minimize: DEFAULTS.FALSE }
});

VendorSchema.index({ user: 1 }, { unique: true, partialFilterExpression: { deletedAt: null } });
VendorSchema.index({ status: 1, isOperating: 1, isApproved: 1 });
VendorSchema.index({ deletedAt: 1, status: 1, isOperating: 1, isApproved: 1 });
VendorSchema.index({ 'category.slug': 1, deletedAt: 1 });
VendorSchema.index({ 'address.location': '2dsphere' }, { sparse: true });
VendorSchema.index(
    { businessName: 'text', ownerName: 'text', 'address.city': 'text', 'address.state': 'text' },
    { name: 'VendorTextIndex', weights: { businessName: 10, ownerName: 5, 'address.city': 3 } }
);

export default mongoose.models.Vendor || mongoose.model('Vendor', VendorSchema);
