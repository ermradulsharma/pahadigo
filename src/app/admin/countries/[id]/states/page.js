import LocationService from '@/core/Services/Admin/LocationService.js';
import StatesClientWrapper from './StatesClientWrapper.js';
import { getLogger } from '@/core/Lib/logger.js';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
    const { id } = await params;
    try {
        const country = await LocationService.getCountryById(id);
        return {
            title: `${country.name} States | Tripdhara Admin`,
            description: `View states and regions for ${country.name}.`
        };
    } catch {
        return {
            title: 'States | Tripdhara Admin',
            description: 'View states and regions by country.'
        };
    }
}

export default async function StatesPage({ params }) {
    const { id } = await params;

    let rawStates = [];
    let rawCountry = null;

    try {
        const [statesData, countryData] = await Promise.all([
            LocationService.listStates(id),
            LocationService.getCountryById(id)
        ]);
        rawStates = statesData;
        rawCountry = countryData;
    } catch (error) {
        getLogger().error({ err: error, countryId: id }, '[AdminStatesPage] Failed to load states');
    }

    const initialStates = JSON.parse(JSON.stringify(rawStates));
    const country = JSON.parse(JSON.stringify(rawCountry));

    return <StatesClientWrapper initialStates={initialStates} country={country} />;
}
