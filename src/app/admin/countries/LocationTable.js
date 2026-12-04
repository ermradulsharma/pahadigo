'use client';

import { useState, useMemo } from 'react';
import {
    Search,
    ChevronUp,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Download
} from 'lucide-react';

function escapeCsvValue(value) {
    const str = String(value ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

export default function LocationTable({
    titleId,
    captionText,
    rows = [],
    columns = [],
    searchKeys = [],
    searchPlaceholder = 'Search...',
    statusFilterField = 'status',
    itemsPerPage = 25,
    emptyText = 'No records found.',
    exportFilename = 'export'
}) {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
    const [currentPage, setCurrentPage] = useState(1);

    const filteredRows = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        return rows.filter((row) => {
            if (statusFilter !== 'all' && row[statusFilterField] !== statusFilter) {
                return false;
            }
            if (!query) return true;
            return searchKeys.some((key) =>
                String(row[key] ?? '').toLowerCase().includes(query)
            );
        });
    }, [rows, searchQuery, statusFilter, statusFilterField, searchKeys]);

    const sortedRows = useMemo(() => {
        if (!sortConfig.key) return filteredRows;

        return [...filteredRows].sort((a, b) => {
            const valA = String(a[sortConfig.key] ?? '');
            const valB = String(b[sortConfig.key] ?? '');
            const cmp = valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' });
            return sortConfig.direction === 'asc' ? cmp : -cmp;
        });
    }, [filteredRows, sortConfig]);

    const totalPages = Math.max(1, Math.ceil(sortedRows.length / itemsPerPage));
    const safePage = Math.min(currentPage, totalPages);
    const startIndex = (safePage - 1) * itemsPerPage;
    const pageRows = sortedRows.slice(startIndex, startIndex + itemsPerPage);

    const handleSearchChange = (value) => {
        setSearchQuery(value);
        setCurrentPage(1);
    };

    const handleStatusChange = (value) => {
        setStatusFilter(value);
        setCurrentPage(1);
    };

    const handleSort = (accessor) => {
        if (!accessor) return;
        setSortConfig((prev) => ({
            key: accessor,
            direction: prev.key === accessor && prev.direction === 'asc' ? 'desc' : 'asc'
        }));
        setCurrentPage(1);
    };

    const handleExportCsv = () => {
        const exportCols = columns.filter((c) => c.exportable !== false);
        const header = exportCols.map((c) => escapeCsvValue(c.header)).join(',');
        const body = sortedRows.map((row, idx) =>
            exportCols
                .map((col) => {
                    if (col.exportValue) return escapeCsvValue(col.exportValue(row, idx));
                    return escapeCsvValue(row[col.accessor]);
                })
                .join(',')
        );
        const csv = [header, ...body].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${exportFilename}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const primaryCol = columns[0];
    const secondaryCols = columns.slice(1);

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <search className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                    <div className="relative flex-1 sm:max-w-sm">
                        <label htmlFor={`${titleId}-search`} className="sr-only">
                            {searchPlaceholder}
                        </label>
                        <Search
                            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                        />
                        <input
                            id={`${titleId}-search`}
                            type="search"
                            value={searchQuery}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder={searchPlaceholder}
                            className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl bg-[#090b0e] border border-white/10 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus-visible:border-teal-400 focus-visible:ring-2 focus-visible:ring-teal-500/20"
                        />
                    </div>

                    <div className="sm:w-40">
                        <label htmlFor={`${titleId}-status`} className="sr-only">
                            Filter by status
                        </label>
                        <select
                            id={`${titleId}-status`}
                            value={statusFilter}
                            onChange={(e) => handleStatusChange(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#090b0e] border border-white/10 text-sm text-slate-200 outline-none focus-visible:border-teal-400 cursor-pointer"
                        >
                            <option value="all">All statuses</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>
                </search>

                <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={sortedRows.length === 0}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[42px] rounded-xl text-xs font-medium bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
                >
                    <Download className="w-4 h-4 text-teal-400" aria-hidden="true" />
                    <span>Export CSV</span>
                </button>
            </div>

            <div
                tabIndex={0}
                role="region"
                aria-labelledby={titleId}
                className="location-table-wrapper overflow-auto max-h-[70vh] rounded-2xl border border-white/[0.08] bg-[#0f1216] shadow-xl focus-visible:outline-2 focus-visible:outline-teal-400"
            >
                <table className="location-table w-full text-left border-separate border-spacing-0">
                    <caption className="sr-only">{captionText}</caption>
                    <thead>
                        <tr>
                            {columns.map((col) => {
                                const isSorted = sortConfig.key === col.accessor;
                                const ariaSort = col.accessor
                                    ? isSorted
                                        ? sortConfig.direction === 'asc'
                                            ? 'ascending'
                                            : 'descending'
                                        : 'none'
                                    : undefined;

                                return (
                                    <th
                                        key={col.header}
                                        scope="col"
                                        aria-sort={ariaSort}
                                        className={`px-4 py-3.5 text-xs font-semibold text-slate-300 border-b border-white/[0.08] bg-[#14181e] whitespace-nowrap ${col.headerClassName || ''}`}
                                    >
                                        {col.accessor ? (
                                            <button
                                                type="button"
                                                onClick={() => handleSort(col.accessor)}
                                                className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
                                            >
                                                <span>{col.header}</span>
                                                <span className={isSorted ? 'text-teal-400' : 'text-slate-500'} aria-hidden="true">
                                                    {isSorted && sortConfig.direction === 'desc' ? (
                                                        <ChevronDown className="w-3.5 h-3.5" />
                                                    ) : (
                                                        <ChevronUp className="w-3.5 h-3.5" />
                                                    )}
                                                </span>
                                            </button>
                                        ) : (
                                            col.header
                                        )}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>

                    <tbody>
                        {pageRows.length > 0 ? (
                            pageRows.map((row, localIdx) => {
                                const globalIdx = startIndex + localIdx;
                                return (
                                    <tr key={row._id || globalIdx} className="hover:bg-white/[0.03] transition-colors">
                                        {primaryCol && (
                                            <th
                                                scope="row"
                                                className={`location-row-header px-4 py-3.5 text-sm font-medium text-slate-100 border-b border-white/[0.06] bg-[#0f1216] whitespace-nowrap ${primaryCol.tdClassName || ''}`}
                                            >
                                                {primaryCol.render ? primaryCol.render(row, globalIdx) : row[primaryCol.accessor]}
                                            </th>
                                        )}

                                        {secondaryCols.map((col) => (
                                            <td
                                                key={col.header}
                                                style={{ '--col-label': `"${col.header}"` }}
                                                className={`px-4 py-3.5 text-sm text-slate-300 border-b border-white/[0.06] whitespace-nowrap ${col.tdClassName || ''}`}
                                            >
                                                {col.render ? col.render(row, globalIdx) : row[col.accessor]}
                                            </td>
                                        ))}
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan={columns.length} className="px-6 py-12 text-center text-sm text-slate-400">
                                    {emptyText}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {sortedRows.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-400 pt-1">
                    <p>
                        Showing <span className="text-slate-200 font-medium">{startIndex + 1}</span>–
                        <span className="text-slate-200 font-medium">{Math.min(startIndex + pageRows.length, sortedRows.length)}</span> of{' '}
                        <span className="text-slate-200 font-medium">{sortedRows.length}</span>
                    </p>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={safePage <= 1}
                            aria-label="Previous page"
                            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg bg-[#0f1216] border border-white/10 text-slate-200 hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                            <span>Prev</span>
                        </button>
                        <span className="px-2">
                            Page {safePage} / {totalPages}
                        </span>
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            disabled={safePage >= totalPages}
                            aria-label="Next page"
                            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg bg-[#0f1216] border border-white/10 text-slate-200 hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                            <span>Next</span>
                            <ChevronRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            )}

            <style jsx global>{`
                .location-table-wrapper {
                    container-type: inline-size;
                }
                .location-table thead {
                    position: sticky;
                    inset-block-start: 0;
                    z-index: 2;
                }
                .location-row-header {
                    position: sticky;
                    inset-inline-start: 0;
                    z-index: 1;
                }
                @container (width < 640px) {
                    .location-table,
                    .location-table thead,
                    .location-table tbody,
                    .location-table tr,
                    .location-table th,
                    .location-table td {
                        display: block;
                    }
                    .location-table thead {
                        display: none;
                    }
                    .location-table tbody tr {
                        margin-block-end: 0.75rem;
                        border: 1px solid rgba(255, 255, 255, 0.08);
                        border-radius: 0.75rem;
                        background: #0b0e12;
                        overflow: hidden;
                    }
                    .location-row-header {
                        position: sticky;
                        inset-block-start: 0;
                        z-index: 2;
                        background: #14181e;
                        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                    }
                    .location-table tbody td {
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        gap: 1rem;
                        text-align: right;
                    }
                    .location-table tbody td::before {
                        content: var(--col-label) ": ";
                        color: #94a3b8;
                        font-size: 0.75rem;
                        font-weight: 500;
                        text-align: left;
                    }
                }
            `}</style>
        </div>
    );
}
