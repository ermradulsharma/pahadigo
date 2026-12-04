export const BRAND_ASSETS = {
    LOGO: '/img/logo.png',
    BACKGROUND: '/img/background.png',
    DEFAULT_COVER: '/img/background.png'
};

export const APP_DETAILS = {
    APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    API_URL: process.env.NEXT_PUBLIC_API_URL,
    MAIL_FROM_EMAIL: process.env.NEXT_PUBLIC_MAIL_FROM_EMAIL,
    CONTACT_MAIL_FROM_EMAIL: process.env.NEXT_PUBLIC_CONTACT_MAIL_FROM_EMAIL,
    PUSH_NOTIFICATION_SERVER_KEY: process.env.FCM_SERVER_KEY,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_USER: process.env.SMTP_USER
};

export const APP_SECRETS = {
    SOCIAL_PASS: process.env.SOCIAL_PASS,
    OTHER_ACCOUNT_PASS: process.env.OTHER_ACCOUNT_PASS,
    SMTP_ACCOUNT_PASS: process.env.SMTP_PASS,
    JWT_SECRET: process.env.JWT_SECRET,
    MASTER_OTP: process.env.MASTER_OTP
};

export const APP_CONSTANTS = {
    DEFAULT_ERROR_MESSAGE: "Oops! some error occurred, please try again",
    USER_TYPES: ["admin", "vendor", "traveller"],
    APP_TIMEZONE: 'Asia/Kolkata',
    WEEKEND_DAYS: {
        '0': 'Sunday',
        '1': 'Monday',
        '2': 'Tuesday',
        '3': 'Wednesday',
        '4': 'Thursday',
        '5': 'Friday',
        '6': 'Saturday'
    },
    MONTH_ARR: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    MONTH_ARR_NUMBER: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']
};

export const PAGINATION = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 100
};

export const HTTP_STATUS = {
    OK: 200,
    CREATED: 201,
    ACCEPTED: 202,
    NON_AUTHORITATIVE_INFORMATION: 203,
    NO_CONTENT: 204,
    RESET_CONTENT: 205,
    PARTIAL_CONTENT: 206,

    MULTIPLE_CHOICES: 300,
    MOVED_PERMANENTLY: 301,
    FOUND: 302,
    SEE_OTHER: 303,
    NOT_MODIFIED: 304,
    TEMPORARY_REDIRECT: 307,
    PERMANENT_REDIRECT: 308,

    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    METHOD_NOT_ALLOWED: 405,
    NOT_ACCEPTABLE: 406,
    PROXY_AUTH_REQUIRED: 407,
    REQUEST_TIMEOUT: 408,
    ALREADY_EXIST: 409,
    GONE: 410,
    LENGTH_REQUIRED: 411,
    PRECONDITION_FAILED: 412,
    PAYLOAD_TOO_LARGE: 413,
    URI_TOO_LONG: 414,
    UNSUPPORTED_MEDIA_TYPE: 415,
    RANGE_NOT_SATISFIABLE: 416,
    EXPECTATION_FAILED: 417,
    MISMATCH_DATA: 418,
    INVALID_DATA: 419,
    RATE_LIMIT_EXCEEDED: 420,
    NOT_FOUND_ACCESS: 421,
    UNPROCESSABLE_ENTITY: 422,
    TO_MANY_ATTEMPTS: 423,
    TO_MANY_REQUESTS: 429,

    INTERNAL_SERVER_ERROR: 500,
    NOT_IMPLEMENTED: 501,
    BAD_GATEWAY: 502,
    SERVICE_UNAVAILABLE: 503,
    GATEWAY_TIMEOUT: 504,
    HTTP_VERSION_NOT_SUPPORTED: 505

};

export const FILE_UPLOAD = {
    MAX_SIZE: 5 * 1024 * 1024,
    ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
};

export const UPLOAD_PATHS = {
    IMAGE_UPLOAD_PATH_ALL: '/uploads/images/',
    IMAGE_UPLOAD_PATH: '/uploads/profile/',
    PROVIEWS_MEDIA_UPLOAD_PATH: '/uploads/videos/',
    THUMBNAIL_UPLOAD_PATH: '/uploads/thumbnail/',
    CATEGORY_IMAGE_PATH: '/uploads/category/',
    SUB_CATEGORY_IMAGE_PATH: '/uploads/sub_category/'
};

export const SEED_ACCOUNTS = {
    ADMIN: {
        EMAIL: 'admin@pahadigo.co.in',
        USERNAME: 'admin',
        FIRST_NAME: 'Admin',
        LAST_NAME: 'Account'
    },
    DEVELOPER: {
        EMAIL: 'developers@pahadigo.co.in',
        USERNAME: 'developers',
        FIRST_NAME: 'Developer',
        LAST_NAME: 'Account'
    }
};

export const THIRD_PARTY_APIS = {
    MSG91_AUTH_KEY: process.env.MSG91_AUTH_KEY,
    MSG91_TEMPLATE_ID: process.env.MSG91_TEMPLATE_ID,
    FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
    FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL,
    FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY,
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
    RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    FACEBOOK_APP_ID: process.env.FACEBOOK_APP_ID,
    FACEBOOK_APP_SECRET: process.env.FACEBOOK_APP_SECRET,
    APPLE_CLIENT_ID: process.env.APPLE_CLIENT_ID,
    APPLE_TEAM_ID: process.env.APPLE_TEAM_ID,
    APPLE_KEY_ID: process.env.APPLE_KEY_ID,
    APPLE_PRIVATE_KEY: process.env.APPLE_PRIVATE_KEY,
    CLOUDINARY_URL: process.env.CLOUDINARY_URL
};

export const SYSTEM_ENV = {
    IS_SERVERLESS: Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME),
    MONGODB_URI: process.env.MONGODB_URI,
    TERMS_CONDITIONS: process.env.TERMS_CONDITIONS,
    PRIVACY_POLICY: process.env.PRIVACY_POLICY,
    RATE_ON_APPLE_STORE: process.env.RATE_ON_APPLE_STORE,
    RATE_ON_GOOGLE_STORE: process.env.RATE_ON_GOOGLE_STORE,
    GST: process.env.GST,
    SERVICE_TAX: process.env.SERVICE_TAX,
    TAX_HOMESTAY: process.env.TAX_HOMESTAY,
    TAX_HOTEL: process.env.TAX_HOTEL,
    TAX_CAMPING: process.env.TAX_CAMPING,
    TAX_TREKKING: process.env.TAX_TREKKING,
    TAX_RAFTING: process.env.TAX_RAFTING,
    TAX_BUNGEE_JUMPING: process.env.TAX_BUNGEE_JUMPING,
    TAX_BIKE_SCOOTER_RENTAL: process.env.TAX_BIKE_SCOOTER_RENTAL,
    TAX_CHARDHAM_TOUR: process.env.TAX_CHARDHAM_TOUR,
    TAX_CUSTOM_TRIP: process.env.TAX_CUSTOM_TRIP,

    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
    UPSTASH_REDIS_URL: process.env.REDIS_URL,

    PAHADIGO_REDIS_URL: process.env.PAHADIGO_REDIS_URL || process.env.TRIPDHARA_REDIS_URL
};
