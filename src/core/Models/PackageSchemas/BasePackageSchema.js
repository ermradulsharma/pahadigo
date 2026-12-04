import mongoose from 'mongoose';
import { DEFAULTS, DISCOUNT_TYPES, PACKAGE } from '../../Constants/index.js';
import { ACCOMMODATION } from '../../Constants/Package/accommodation.js';
import { ACTIVITY } from '../../Constants/Package/activity.js';
import { TRANSPORT } from '../../Constants/Package/transport.js';
import { PACKAGE as PACKAGE_CONSTANTS } from '../../Constants/Package/package.js';

const optionalPriceDecimal = { type: Number, default: DEFAULTS.COUNTS.ZERO, min: DEFAULTS.COUNTS.ZERO, get: (v) => Math.round(v * 100) / 100, set: (v) => Math.round(v * 100) / 100 };
const priceDecimalRequired = { type: Number, required: DEFAULTS.TRUE, default: DEFAULTS.COUNTS.ZERO, min: DEFAULTS.COUNTS.ZERO, get: (v) => Math.round(v * 100) / 100, set: (v) => Math.round(v * 100) / 100 };

export const PointLocation = {
    name: { type: String, default: DEFAULTS.NULL },
    latitude: { type: String, default: DEFAULTS.NULL },
    longitude: { type: String, default: DEFAULTS.NULL },
    coordinates: {
        type: { type: String, default: 'Point' },
        coordinates: { type: [Number], default: [0, 0] }
    }
};

const PackageCancellationPolicySchema = new mongoose.Schema({
    id: { type: mongoose.Schema.Types.ObjectId, ref: 'CancellationPolicy', default: DEFAULTS.NULL },
    name: { type: String, trim: DEFAULTS.TRUE, default: DEFAULTS.NULL },
    slug: { type: String, trim: DEFAULTS.TRUE, default: DEFAULTS.NULL },
    description: { type: String, trim: DEFAULTS.TRUE, default: DEFAULTS.NULL },
    summary: { type: String, trim: DEFAULTS.TRUE, default: DEFAULTS.NULL }
}, { _id: DEFAULTS.FALSE });

// Policy:
const CommonPolicies = {
    cancellationPolicy: { type: [PackageCancellationPolicySchema], default: DEFAULTS.NULL },
    customCancellationPolicy: { type: String, default: DEFAULTS.NULL },
    instructions: { type: String, default: DEFAULTS.NULL }
};

export const AccommodationPolicies = {
    ...CommonPolicies,
    isCouplesFriendly: { type: Boolean, default: DEFAULTS.FALSE },
    isPetFriendly: { type: Boolean, default: DEFAULTS.FALSE },
    isSmokingAllowed: { type: Boolean, default: DEFAULTS.FALSE },
    isMusicAllowed: { type: Boolean, default: DEFAULTS.FALSE }
};

export const ActivityPolicies = {
    ...CommonPolicies,
    medicalCertificate: { type: Boolean, default: DEFAULTS.FALSE }
};

export const TransportPolicy = {
    ...CommonPolicies
};

// Itinerary:
export const CommonItinerary = [{
    day: { type: String, default: DEFAULTS.NULL },
    title: { type: String, default: DEFAULTS.NULL },
    description: { type: String, default: DEFAULTS.NULL }
}];

export const MealsAndAmenities = {
    amenities: { type: String, default: DEFAULTS.NULL },
    mealsIncluded: { type: Boolean, default: DEFAULTS.TRUE },
    mealType: { type: String, enum: Object.values(PACKAGE.MEALTYPE), default: PACKAGE.MEALTYPE.NoMealsIncluded }
};

export const BasePackageFields = {
    title: { type: String, trim: DEFAULTS.TRUE, default: DEFAULTS.NULL, required: DEFAULTS.TRUE },
    slug: { type: String, trim: DEFAULTS.TRUE, default: DEFAULTS.NULL, required: DEFAULTS.TRUE },
    description: { type: String, default: DEFAULTS.NULL },
    isActive: { type: Boolean, default: DEFAULTS.TRUE },
    deletedAt: { type: Date, default: null },
    availability: {
        total: { type: Number, default: DEFAULTS.COUNTS.ZERO },
        available: { type: Number, default: DEFAULTS.COUNTS.ZERO },
        occupied: { type: Number, default: DEFAULTS.COUNTS.ZERO },
        reserved: { type: Number, default: DEFAULTS.COUNTS.ZERO }
    },

    pricing: {
        basePrice: priceDecimalRequired,
        gst: { type: Number, default: DEFAULTS.COUNTS.ZERO },
        discountType: { type: String, enum: Object.values(DISCOUNT_TYPES), default: DISCOUNT_TYPES.FLAT },
        discount: optionalPriceDecimal,
        sellingPrice: priceDecimalRequired,
    },

    location: {
        address: { type: String, default: DEFAULTS.NULL },
        latitude: { type: String, default: DEFAULTS.NULL },
        longitude: { type: String, default: DEFAULTS.NULL },
        coordinates: {
            type: { type: String, default: 'Point' },
            coordinates: { type: [Number], default: [0, 0] }
        }
    },

    photos: [{ url: { type: String, default: DEFAULTS.NULL } }],
};

export const AccommodationPricing = {
    ...BasePackageFields.pricing,
    maxGuests: { type: Number, default: DEFAULTS.COUNTS.ZERO },
    maxAdults: { type: Number, default: DEFAULTS.COUNTS.ZERO },
    maxChildren: { type: Number, default: DEFAULTS.COUNTS.ZERO },
    childPrice: optionalPriceDecimal,
    extraBedAvailable: { type: Boolean, default: DEFAULTS.FALSE },
    extraBedPrice: optionalPriceDecimal
};

export const TransportPricing = {
    ...BasePackageFields.pricing,
    maxAdults: { type: Number, default: DEFAULTS.COUNTS.ZERO },
    maxChildren: { type: Number, default: DEFAULTS.COUNTS.ZERO },
    childPrice: optionalPriceDecimal,
    depositAmount: optionalPriceDecimal
};

const AccommodationRoomDetails = {
    roomType: { type: String, enum: [...Object.values(PACKAGE.ACCOMMODATION.HOTEL.ROOM_TYPE), ...Object.values(PACKAGE.ACCOMMODATION.HOMESTAY.ROOM_TYPE)], default: PACKAGE.ACCOMMODATION.HOTEL.ROOM_TYPE.STANDARD_ROOM },
    bedType: { type: String, enum: Object.values(PACKAGE.ACCOMMODATION.COMMON.BED_TYPE), default: PACKAGE.ACCOMMODATION.COMMON.BED_TYPE.DOUBLE },
    bathroomType: { type: String, enum: Object.values(PACKAGE.BATHROOM_TYPE), default: PACKAGE.BATHROOM_TYPE.PRIVATE },
    checkInTime: { type: String, default: DEFAULTS.NULL },
    checkOutTime: { type: String, default: DEFAULTS.NULL },
};

export const range = {
    min: { type: Number, default: DEFAULTS.COUNTS.ZERO, min: DEFAULTS.COUNTS.ZERO },
    max: { type: Number, default: DEFAULTS.COUNTS.ZERO, min: DEFAULTS.COUNTS.ZERO },
};

export const BasePackageOptions = {
    timestamps: DEFAULTS.TRUE,
    toJSON: { getters: DEFAULTS.TRUE, virtuals: DEFAULTS.TRUE, minimize: DEFAULTS.FALSE },
    toObject: { getters: DEFAULTS.TRUE, virtuals: DEFAULTS.TRUE, minimize: DEFAULTS.FALSE }
};
