'use client';

import Link from 'next/link';
import { Globe2, MapPin } from 'lucide-react';
import LocationTable from './LocationTable.js';

export default function CountriesClientWrapper({ initialCountries = [] }) {
    const columns = [
        {
            header: 'S.No',
            exportable: false,
            tdClassName: 'text-slate-400 font-mono text-xs',
            render: (_, index) => index + 1
        },
        {
            header: 'Country',
            accessor: 'name',
            render: (c) => (
                <div className="flex items-center gap-2.5 text-slate-100 font-medium">
                    <Globe2 className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
                    <span>{c.name}</span>
                </div>
            )
        },
        {
            header: 'ISO Code',
            accessor: 'isoCode',
            tdClassName: 'font-mono text-xs font-semibold text-teal-300',
            render: (c) => c.isoCode || '-'
        },
        {
            header: 'Phone Code',
            accessor: 'phoneCode',
            tdClassName: 'font-mono text-xs text-slate-200',
            render: (c) => c.phoneCode || '-'
        },
        {
            header: 'Currency',
            accessor: 'currency',
            tdClassName: 'font-mono text-xs text-slate-300',
            render: (c) => c.currency || '-'
        },
        {
            header: 'Status',
            accessor: 'status',
            render: (c) => {
                const isActive = c.status === 'active';
                return (
                    <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${isActive
                                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                                : 'bg-rose-500/10 text-rose-300 border-rose-500/25'
                            }`}
                    >
                        {isActive ? 'Active' : 'Inactive'}
                    </span>
                );
            }
        },
        {
            header: 'States',
            exportable: false,
            headerClassName: 'text-right',
            tdClassName: 'text-right',
            render: (c) => (
                <Link
                    href={`/admin/countries/${c._id}/states`}
                    aria-label={`View states for ${c.name}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-teal-500/10 text-teal-300 border border-teal-500/25 hover:bg-teal-500/20 transition-colors"
                >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View States</span>
                </Link>
            )
        }
    ];

    return (
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/[0.08] pb-5">
                <div>
                    <h1 id="countries-table-title" className="text-2xl font-semibold text-white tracking-tight">
                        Countries
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">
                        Browse supported countries, ISO codes, phone dial codes, currencies, and states.
                    </p>
                </div>
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0f1216] border border-white/[0.08] text-xs text-slate-300 self-start">
                    <span className="w-2 h-2 rounded-full bg-teal-400" aria-hidden="true" />
                    <span>{initialCountries.length} countries</span>
                </div>
            </header>

            <LocationTable
                titleId="countries-table-title"
                captionText="Countries list with ISO codes, phone codes, currencies, status, and states links"
                rows={initialCountries}
                columns={columns}
                searchKeys={['name', 'isoCode', 'phoneCode', 'currency']}
                searchPlaceholder="Search by country, ISO code, phone code, or currency..."
                itemsPerPage={20}
                emptyText="No countries found matching your filters."
                exportFilename="tripdhara_countries"
            />
        </div>
    );
}
