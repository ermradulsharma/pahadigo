import CancellationPolicyService from '@/core/Services/Admin/CancellationPolicyService.js';
import CancellationPoliciesClientWrapper from './CancellationPoliciesClientWrapper.js';

export const metadata = {
    title: 'Cancellation Policies | Admin Dashboard',
    description: 'Create and manage cancellation policies that vendors choose per package item.'
};

export default async function CancellationPoliciesPage() {
    let rawPolicies = [];

    try {
        rawPolicies = await CancellationPolicyService.listPolicies();
    } catch {
        // Rendered safely with empty initial array if database is unavailable during build
    }

    const initialPolicies = JSON.parse(JSON.stringify(rawPolicies || []));

    return <CancellationPoliciesClientWrapper initialPolicies={initialPolicies} />;
}
