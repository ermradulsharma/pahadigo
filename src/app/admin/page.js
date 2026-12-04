import adminApi from '@/core/Api/index.js';
import DashboardClientWrapper from './DashboardClientWrapper.js';
import { getServerToken } from '@/app/utils/authUtils.js';
import { redirect } from 'next/navigation';

export const metadata = {
    title: 'Admin Dashboard | Tripdhara',
    description: 'System telemetry and analytics.'
};

export default async function AdminDashboard() {
    const token = await getServerToken();
    if (!token) {
        redirect('/login');
    }

    let rawStats = null;
    let rawPackages = null;
    let authFailed = false;

    // 1. Fetch initial data via adminApi client
    try {
        const stats = adminApi.admin?.stats?.getStats;
        const packages = adminApi.admin?.packages?.getAll;
        const [statsRes, packagesRes] = await Promise.all([
            stats(),
            packages()
        ]);
        rawStats = statsRes?.data?.stats ?? statsRes?.data ?? statsRes;
        rawPackages = packagesRes?.data?.packages ?? packagesRes?.data ?? packagesRes;
    } catch (error) {
        if (error?.status === 401 || error?.status === 403) {
            authFailed = true;
        } else {
            console.error('error', error);
        }
    }

    if (authFailed) {
        redirect('/login?expired=1');
    }

    // // 3. Serialize to safely pass to Client Component (App Router requirement for Date/ObjectId)
    const initialStats = JSON.parse(JSON.stringify(rawStats || {}));
    const initialPackages = JSON.parse(JSON.stringify(rawPackages || []));

    // 4. Render Pure UI Shell wrapper
    return (
        <main>
            <DashboardClientWrapper
                initialStats={initialStats}
                initialPackages={initialPackages}
            />
        </main>
    );
}
