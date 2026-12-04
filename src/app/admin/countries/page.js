import LocationService from '@/core/Services/Admin/LocationService.js';
import CountriesClientWrapper from './CountriesClientWrapper.js';
import { getLogger } from '@/core/Lib/logger.js';

export const dynamic = 'force-dynamic';

export const metadata = {
    title: 'Countries | Tripdhara Admin',
    description: 'View countries, ISO codes, phone codes, currencies, and states.'
};

export default async function CountriesPage() {
    let rawCountries = [];

    try {
        rawCountries = await LocationService.listCountries();
    } catch (error) {
        getLogger().error({ err: error }, '[AdminCountriesPage] Failed to load countries');
    }

    const initialCountries = JSON.parse(JSON.stringify(rawCountries));

    return <CountriesClientWrapper initialCountries={initialCountries} />;
}
