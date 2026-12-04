import * as BasePackageSchema from '@/core/Models/PackageSchemas/BasePackageSchema.js';

describe('Model/Schema: BasePackageSchema.js', () => {
    it('should export valid schema components', () => {
        expect(BasePackageSchema.BasePackageFields).toBeDefined();
        expect(BasePackageSchema.AccommodationPolicies).toBeDefined();
        expect(BasePackageSchema.AccommodationPolicies.cancellationPolicy).toBeDefined();
        expect(BasePackageSchema.ActivityPolicies.cancellationPolicy).toBeDefined();
        expect(BasePackageSchema.TransportPolicy.cancellationPolicy).toBeDefined();
        expect(BasePackageSchema.BasePackageOptions).toBeDefined();
    });
});
