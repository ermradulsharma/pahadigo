import { jest } from '@jest/globals';

jest.unstable_mockModule('@/core/Services/Auth/User/OTPService.js', () => ({
    __esModule: true,
    default: {
        verifyOTP: jest.fn()
    }
}));

jest.unstable_mockModule('@/core/Models/User.js', () => ({
    __esModule: true,
    default: {
        findOne: jest.fn(),
        create: jest.fn(),
        findById: jest.fn()
    }
}));

jest.unstable_mockModule('@/core/Models/Vendor.js', () => ({
    __esModule: true,
    default: {
        findOne: jest.fn()
    }
}));

const mockGenerateAuthTokens = jest.fn().mockResolvedValue({ accessToken: 'access_token', refreshToken: 'refresh_token', refreshJti: 'jti123' });
const mockVerifyToken = jest.fn().mockResolvedValue({ id: 'u1' });
const mockGenerateToken = jest.fn().mockResolvedValue('token');
const mockDecodeToken = jest.fn().mockReturnValue({ id: 'u1' });

jest.unstable_mockModule('@/core/Helpers/jwt.js', () => ({
    generateAuthTokens: mockGenerateAuthTokens,
    generateToken: mockGenerateToken,
    verifyToken: mockVerifyToken,
    decodeToken: mockDecodeToken,
    default: {
        generateAuthTokens: mockGenerateAuthTokens,
        generateToken: mockGenerateToken,
        verifyToken: mockVerifyToken,
        decodeToken: mockDecodeToken
    }
}));

jest.unstable_mockModule('@/core/Services/CacheService.js', () => ({
    __esModule: true,
    default: {
        set: jest.fn().mockResolvedValue('OK'),
        get: jest.fn().mockResolvedValue(null)
    }
}));

const { default: AuthService } = await import('@/core/Services/Auth/User/AuthService.js');
const { default: OTPService } = await import('@/core/Services/Auth/User/OTPService.js');
const { default: User } = await import('@/core/Models/User.js');
const { default: Vendor } = await import('@/core/Models/Vendor.js');

const createQueryMock = (val) => ({
    select: jest.fn().mockReturnThis(),
    populate: jest.fn().mockReturnThis(),
    session: jest.fn().mockReturnThis(),
    lean: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(val),
    then: (resolve) => Promise.resolve(val).then(resolve)
});

describe('Industry Standard: User AuthService Logic', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        Vendor.findOne.mockReturnValue(createQueryMock(null));
        User.findOne.mockReturnValue(createQueryMock(null));
    });

    describe('[authenticateWithOTP]', () => {
        it('[Success] should authenticate existing user and return token', async () => {
            const mockUser = {
                _id: 'u1',
                role: 'traveller',
                isVerified: true,
                save: jest.fn().mockResolvedValue(true),
                isModified: jest.fn().mockReturnValue(false),
                toObject: function() { return this; }
            };

            OTPService.verifyOTP.mockResolvedValue(mockUser);
            User.findOne.mockReturnValue(createQueryMock(mockUser));

            const result = await AuthService.authenticateWithOTP({ identifier: 'test@test.com', otp: '123456', role: 'traveller' });

            expect(result).toBeDefined();
            expect(result.tokens).toBeDefined();
        });

        it('[Success] should create new user if not exists', async () => {
            const mockUser = {
                _id: 'u1',
                role: 'traveller',
                isVerified: false,
                save: jest.fn().mockResolvedValue(true),
                isModified: jest.fn().mockReturnValue(false),
                toObject: function() { return this; }
            };

            OTPService.verifyOTP.mockResolvedValue(mockUser);

            const result = await AuthService.authenticateWithOTP({ identifier: 'new@test.com', otp: '123456', role: 'traveller' });

            expect(result).toBeDefined();
        });
    });

    describe('[_findOrCreateSocialUser]', () => {
        it('[Security] should block admin accounts from social login', async () => {
            User.findOne.mockReturnValue(createQueryMock({ _id: 'a1', role: 'admin', email: 'admin@pahadigo.co.in' }));

            await expect(
                AuthService._findOrCreateSocialUser({ email: 'admin@pahadigo.co.in', name: 'Admin', providerKey: 'googleId', providerId: 'g1', authProvider: 'google', targetRole: 'traveller' })
            ).rejects.toThrow();
        });

        it('[Security] should reject role mismatch on existing social user instead of overwriting role', async () => {
            const existingUser = { _id: 'u2', role: 'traveller', email: 'u@test.com', googleId: 'g2', isModified: jest.fn(() => false), save: jest.fn() };
            User.findOne.mockReturnValue(createQueryMock(existingUser));

            await expect(
                AuthService._findOrCreateSocialUser({ email: 'u@test.com', name: 'User', providerKey: 'googleId', providerId: 'g2', authProvider: 'google', targetRole: 'vendor' })
            ).rejects.toThrow();
            expect(existingUser.role).toBe('traveller');
        });
    });
});
