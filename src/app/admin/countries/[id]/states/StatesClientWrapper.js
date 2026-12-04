'use client';

import Link from 'next/link';
import { ArrowLeft, AlertCircle, MapPin } from 'lucide-react';
import LocationTable from '../../LocationTable.js';

export default function StatesClientWrapper({ initialStates = [], country = null }) {
    const columns = [
        {
            header: 'S.No',
            exportable: false,
            tdClassName: 'text-slate-400 font-mono text-xs',
            render: (_, index) => index + 1
        },
        {
            header: 'State / Region',
            accessor: 'name',
            render: (s) => (
                <div className="flex items-center gap-2 text-slate-100 font-medium">
                    <MapPin className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
                    <span>{s.name}</span>
                </div>
            )
        },
        {
            header: 'Code',
            accessor: 'code',
            tdClassName: 'font-mono text-xs font-semibold text-teal-300',
            render: (s) => s.code || '-'
        },
        {
            header: 'Status',
            accessor: 'status',
            render: (s) => {
                const isActive = s.status === 'active';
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
        }
    ];

    if (!country) {
        return (
            <div className="max-w-5xl mx-auto p-6 space-y-4">
                <div className="p-4 rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-300 flex items-center gap-3 text-sm">
                    <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>Country not found or could not be loaded.</span>
                </div>
                <Link
                    href="/admin/countries"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Back to Countries</span>
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/[0.08] pb-5">
                <div>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                        <Link href="/admin/countries" className="hover:text-teal-300 transition-colors">
                            Countries
                        </Link>
                        <span aria-hidden="true">/</span>
                        <span className="text-slate-200">{country.name}</span>
                    </div>
                    <h1 id="states-table-title" className="text-2xl font-semibold text-white tracking-tight">
                        States — {country.name}
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">
                        {country.isoCode} · {country.phoneCode} · {country.currency} · {initialStates.length} states
                    </p>
                </div>

                <Link
                    href="/admin/countries"
                    className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-xl text-xs font-medium bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors self-start"
                >
                    <ArrowLeft className="w-4 h-4 text-teal-400" aria-hidden="true" />
                    <span>Back to Countries</span>
                </Link>
            </header>

            <LocationTable
                titleId="states-table-title"
                captionText={`States and regions in ${country.name}`}
                rows={initialStates}
                columns={columns}
                searchKeys={['name', 'code']}
                searchPlaceholder="Search by state name or code..."
                itemsPerPage={20}
                emptyText={`No states found for ${country.name}.`}
                exportFilename={`states_${(country.isoCode || country.name).toLowerCase()}`}
            />
        </div>
    );
}
