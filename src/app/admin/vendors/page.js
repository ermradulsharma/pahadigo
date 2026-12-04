import VendorsClientWrapper from './VendorsClientWrapper.js';

export const metadata = {
    title: 'Vendors | PahadiGo Admin',
    description: 'Manage registered travel partners, KYC approvals, and vendor profiles.'
};

export default function VendorsPage() {
    return (
        <main>
            <VendorsClientWrapper />
        </main>
    );
}
