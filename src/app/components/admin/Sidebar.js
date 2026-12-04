'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    Activity,
    BookText,
    CalendarCheck2,
    ChevronDown,
    Compass,
    FileCheck2,
    FolderTree,
    Globe2,
    History,
    LayoutDashboard,
    LifeBuoy,
    Megaphone,
    Menu,
    Newspaper,
    Package,
    PanelLeftClose,
    PanelLeftOpen,
    ReceiptIndianRupee,
    Search,
    Settings,
    ShieldAlert,
    Star,
    Store,
    UserCog,
    Users,
    X
} from 'lucide-react';

const NAV_GROUPS = [
    {
        id: 'overview',
        label: null,
        items: [
            { name: 'Dashboard', href: '/admin', icon: LayoutDashboard }
        ]
    },
    {
        id: 'bookings_finance',
        label: 'Bookings & Finance',
        items: [
            { name: 'Bookings & Refunds', href: '/admin/bookings', icon: CalendarCheck2 },
            { name: 'Payment History', href: '/admin/payments', icon: ReceiptIndianRupee }
        ]
    },
    {
        id: 'marketplace',
        label: 'Marketplace & Users',
        items: [
            { name: 'Vendor Management', href: '/admin/vendors', icon: Store },
            { name: 'Traveller Management', href: '/admin/travellers', icon: Users },
            { name: 'Package Management', href: '/admin/packages', icon: Package }
        ]
    },
    {
        id: 'catalog',
        label: 'Catalog & Geography',
        items: [
            { name: 'Categories', href: '/admin/categories', icon: FolderTree },
            { name: 'Category Documents', href: '/admin/category-documents', icon: FileCheck2 },
            { name: 'Countries & States', href: '/admin/countries', icon: Globe2 }
        ]
    },
    {
        id: 'policies',
        label: 'Policies & Governance',
        items: [
            { name: 'Cancellation Policies', href: '/admin/cancellation-policies', icon: ShieldAlert },
            { name: 'Legal Policies', href: '/admin/policies', icon: BookText },
            { name: 'Audit Logs', href: '/admin/audit-logs', icon: History }
        ]
    },
    {
        id: 'engagement',
        label: 'Growth & Support',
        items: [
            { name: 'Marketing & Promotions', href: '/admin/marketing', icon: Megaphone },
            { name: 'Blog Management', href: '/admin/blogs', icon: Newspaper },
            { name: 'Review Moderation', href: '/admin/reviews', icon: Star },
            { name: 'Support & Inquiries', href: '/admin/support', icon: LifeBuoy }
        ]
    },
    {
        id: 'system',
        label: 'System & Account',
        items: [
            { name: 'System Health', href: '/admin/system-health', icon: Activity },
            { name: 'Settings', href: '/admin/settings', icon: Settings },
            { name: 'Profile', href: '/admin/profile', icon: UserCog }
        ]
    }
];

function isRouteActive(pathname, href) {
    if (href === '/admin') return pathname === '/admin';
    return pathname === href || pathname.startsWith(`${href}/`);
}

function NavGroups({
    groups,
    pathname,
    compact = false,
    openGroups,
    isFiltering = false,
    onToggleGroup,
    onNavigate,
    onShowHint,
    onHideHint,
    idPrefix
}) {
    return (
        <div className="space-y-4">
            {groups.map((group) => {
                const listId = `${idPrefix}-group-${group.id}`;
                const isExpanded = isFiltering || !group.label || Boolean(openGroups[group.id]);

                return (
                    <div key={group.id}>
                        {group.label && !compact && (
                            <button type="button" onClick={() => onToggleGroup(group.id)} aria-expanded={isExpanded} aria-controls={listId} className="flex w-full items-center justify-between px-3 py-1 mb-1 text-xs font-medium text-zinc-500 hover:text-zinc-300 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-teal-400 rounded-md cursor-pointer">
                                <span>{group.label}</span>
                                <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-150 ${isExpanded ? 'rotate-0' : '-rotate-90'}`} strokeWidth={1.6} aria-hidden="true" />
                            </button>
                        )}

                        {group.label && compact && (
                            <div className="mx-2 mb-2 border-t border-white/[0.06]" aria-hidden="true" />
                        )}

                        {(compact || isExpanded) && (
                            <ul id={listId} className="space-y-0.5">
                                {group.items.map((item) => {
                                    const Icon = item.icon;
                                    const active = isRouteActive(pathname, item.href);

                                    return (
                                        <li key={item.href}>
                                            <Link href={item.href} onClick={() => { onHideHint?.(); onNavigate?.(); }} onMouseEnter={(e) => compact && onShowHint?.(e.currentTarget, item.name, group.label)} onMouseLeave={() => compact && onHideHint?.()} onFocus={(e) => compact && onShowHint?.(e.currentTarget, item.name, group.label)} onBlur={() => compact && onHideHint?.()} aria-current={active ? 'page' : undefined} aria-label={compact ? item.name : undefined} className={`relative flex items-center min-h-[36px] rounded-lg text-[13.5px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-teal-400 focus-visible:outline-offset-2 ${compact ? 'justify-center px-2 py-2' : 'gap-2.5 px-3 py-1.5'} ${active ? 'bg-white/[0.07] text-zinc-100' : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'}`}>
                                                {active && (
                                                    <span aria-hidden="true" className="absolute start-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-teal-400" />
                                                )}
                                                <span className="flex h-4 w-5 shrink-0 items-center justify-center">
                                                    <Icon className={`h-4 w-4 transition-colors duration-150 ${active ? 'text-teal-400' : 'text-zinc-500'}`} strokeWidth={1.6} aria-hidden="true" />
                                                </span>
                                                {!compact && <span className="truncate">{item.name}</span>}
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

function FilterBox({ id, value, onChange, inputRef, showShortcut = false }) {
    return (
        <search>
            <label htmlFor={id} className="sr-only">Filter menu</label>
            <div className="relative">
                <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" strokeWidth={1.6} aria-hidden="true" />
                <input ref={inputRef} id={id} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Filter menu" className="w-full h-9 ps-8 pe-8 rounded-lg bg-[#111317] border border-white/[0.08] text-[13px] text-zinc-200 placeholder:text-zinc-500 outline-none focus:border-teal-400/60 transition-colors duration-150" />
                {value ? (
                    <button type="button" onClick={() => onChange('')} aria-label="Clear filter" className="absolute end-1.5 top-1/2 -translate-y-1/2 p-1 rounded text-zinc-500 hover:text-zinc-200 transition-colors duration-150 cursor-pointer">
                        <X className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                    </button>
                ) : showShortcut ? (
                    <kbd aria-hidden="true" className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[11px] font-mono text-zinc-500 bg-white/[0.04] border border-white/[0.08] rounded">/</kbd>
                ) : null}
            </div>
        </search>
    );
}

export default function Sidebar() {
    const pathname = usePathname();
    const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const drawerId = `${uid}-admin-drawer`;
    const desktopFilterId = `${uid}-desktop-filter`;
    const mobileFilterId = `${uid}-mobile-filter`;

    const [collapsed, setCollapsed] = useState(false);
    const [filterText, setFilterText] = useState('');
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [isDesktop, setIsDesktop] = useState(true);
    const [compactHint, setCompactHint] = useState(null);
    const [openGroups, setOpenGroups] = useState({
        bookings_finance: true,
        marketplace: true,
        catalog: true,
        policies: true,
        engagement: true,
        system: true
    });

    const drawerRef = useRef(null);
    const sheetRef = useRef(null);
    const desktopFilterRef = useRef(null);
    const hintTimerRef = useRef(null);

    const showCompactHint = (el, label, groupLabel = null) => {
        if (!el) return;
        if (hintTimerRef.current) {
            clearTimeout(hintTimerRef.current);
            hintTimerRef.current = null;
        }
        const rect = el.getBoundingClientRect();
        setCompactHint({
            label,
            groupLabel,
            top: rect.top + rect.height / 2,
            left: rect.right + 10
        });
    };

    const scheduleHideCompactHint = () => {
        if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
        hintTimerRef.current = setTimeout(() => {
            setCompactHint(null);
        }, 80);
    };

    const keepCompactHint = () => {
        if (hintTimerRef.current) {
            clearTimeout(hintTimerRef.current);
            hintTimerRef.current = null;
        }
    };

    // Dismiss visible compact tooltip on Escape (WCAG 1.4.13)
    useEffect(() => {
        if (!compactHint) return;
        const onEscape = (event) => {
            if (event.key === 'Escape') {
                setCompactHint(null);
            }
        };
        window.addEventListener('keydown', onEscape);
        return () => window.removeEventListener('keydown', onEscape);
    }, [compactHint]);

    useEffect(() => () => {
        if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    }, []);

    // Track lg breakpoint once so desktop/mobile never mount duplicate link lists
    useEffect(() => {
        const mq = window.matchMedia('(min-width: 1024px)');
        const sync = () => setIsDesktop(mq.matches);
        sync();
        mq.addEventListener('change', sync);
        return () => mq.removeEventListener('change', sync);
    }, []);

    // Press "/" outside inputs to jump straight to sidebar filter
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
            const target = event.target;
            const isEditable = target && (
                target.tagName === 'INPUT' ||
                target.tagName === 'TEXTAREA' ||
                target.tagName === 'SELECT' ||
                target.isContentEditable
            );
            if (isEditable || collapsed || !isDesktop) return;
            event.preventDefault();
            desktopFilterRef.current?.focus();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [collapsed, isDesktop]);

    // Keep whichever group owns the current route expanded
    const activeGroupId = useMemo(() => {
        const match = NAV_GROUPS.find((g) => g.items.some((item) => isRouteActive(pathname, item.href)));
        return match?.id || null;
    }, [pathname]);

    const effectiveOpenGroups = useMemo(() => (
        activeGroupId ? { ...openGroups, [activeGroupId]: true } : openGroups
    ), [openGroups, activeGroupId]);

    const filteredGroups = useMemo(() => {
        const q = filterText.trim().toLowerCase();
        if (!q) return NAV_GROUPS;
        return NAV_GROUPS
            .map((group) => ({
                ...group,
                items: group.items.filter((item) => item.name.toLowerCase().includes(q))
            }))
            .filter((group) => group.items.length > 0);
    }, [filterText]);

    const toggleGroup = (groupId) => {
        setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
    };

    const openDrawer = () => {
        if (drawerRef.current && !drawerRef.current.open) {
            drawerRef.current.showModal();
            setDrawerOpen(true);
        }
    };

    const closeDrawer = () => {
        if (drawerRef.current?.open) {
            drawerRef.current.close();
        }
    };

    const handleDrawerClose = () => {
        if (drawerRef.current) {
            drawerRef.current.returnValue = '';
        }
        setDrawerOpen(false);
    };

    const handleDrawerBackdropClick = (event) => {
        if (sheetRef.current && !sheetRef.current.contains(event.target)) {
            closeDrawer();
        }
    };

    const showCompactRail = !isDesktop || collapsed;

    return (
        <>
            <aside aria-label="Admin sidebar" className={`flex flex-col shrink-0 bg-[#0a0c0e] text-zinc-300 border-e border-white/[0.08] z-40 ${showCompactRail ? 'w-16' : 'w-64'}`}>
                {/* Brand Row (64px height aligned with Header) */}
                <div className={`h-16 shrink-0 border-b border-white/[0.08] flex items-center ${showCompactRail ? 'justify-center px-2' : 'justify-between px-4'}`}>
                    {!isDesktop ? (
                        <button type="button" onClick={openDrawer} aria-label="Open menu" aria-expanded={drawerOpen} aria-controls={drawerId} className="inline-flex items-center justify-center h-9 w-9 rounded-lg text-zinc-300 hover:bg-white/[0.06] hover:text-zinc-100 border border-white/[0.08] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-teal-400 cursor-pointer">
                            <Menu className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                        </button>
                    ) : (
                        <>
                            <Link href="/admin" aria-label="Tripdhara Admin home" onMouseEnter={(e) => collapsed && showCompactHint(e.currentTarget, 'Tripdhara Admin', 'Home')} onMouseLeave={() => collapsed && scheduleHideCompactHint()} onFocus={(e) => collapsed && showCompactHint(e.currentTarget, 'Tripdhara Admin', 'Home')} onBlur={() => collapsed && scheduleHideCompactHint()} className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-teal-400 focus-visible:outline-offset-2">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#12161a] border border-white/[0.08] text-teal-400">
                                    <Compass className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                                </span>
                                {!collapsed && (
                                    <span className="flex flex-col">
                                        <span className="text-[15px] font-semibold leading-tight text-zinc-100">TRIPDHARA</span>
                                        {/* <span className="text-xs text-zinc-500 leading-tight">Admin console</span> */}
                                    </span>
                                )}
                            </Link>

                            {!collapsed && (
                                <button type="button" onClick={() => { setCompactHint(null); setCollapsed(true); }} aria-label="Collapse sidebar" className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-zinc-500 hover:bg-white/[0.05] hover:text-zinc-200 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-teal-400 cursor-pointer">
                                    <PanelLeftClose className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                                </button>
                            )}
                        </>
                    )}
                </div>

                {/* Quick Filter (Desktop expanded only) */}
                {/* {!showCompactRail && (
                    <div className="px-3 pt-4 pb-1">
                        <FilterBox id={desktopFilterId} value={filterText} onChange={setFilterText} inputRef={desktopFilterRef} showShortcut={true} />
                    </div>
                )} */}

                {/* Navigation List */}
                <nav aria-label="Admin" onScroll={() => compactHint && setCompactHint(null)} className={`flex-1 overflow-y-auto custom-scrollbar py-4 ${showCompactRail ? 'px-2' : 'px-3'}`}>
                    {filteredGroups.length > 0 ? (
                        <NavGroups groups={filteredGroups} pathname={pathname} compact={showCompactRail} openGroups={effectiveOpenGroups} isFiltering={Boolean(filterText.trim())} onToggleGroup={toggleGroup} onShowHint={showCompactHint} onHideHint={scheduleHideCompactHint} idPrefix={`${uid}-aside`} />
                    ) : (
                        <p className="px-3 py-4 text-xs text-zinc-500">No matching pages</p>
                    )}
                </nav>

                {/* Functional Footer */}
                <div className={`shrink-0 border-t border-white/[0.08] py-3 ${showCompactRail ? 'px-2 flex justify-center' : 'px-4 flex items-center justify-between'
                    }`}>
                    {isDesktop && collapsed ? (
                        <button
                            type="button"
                            onClick={() => {
                                setCompactHint(null);
                                setCollapsed(false);
                            }}
                            onMouseEnter={(e) => showCompactHint(e.currentTarget, 'Expand sidebar')}
                            onMouseLeave={scheduleHideCompactHint}
                            onFocus={(e) => showCompactHint(e.currentTarget, 'Expand sidebar')}
                            onBlur={scheduleHideCompactHint}
                            aria-label="Expand sidebar"
                            className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-teal-400 cursor-pointer"
                        >
                            <PanelLeftOpen className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                        </button>
                    ) : (
                        <>
                            <Link
                                href="/admin/system-health"
                                aria-label={showCompactRail ? 'System health' : undefined}
                                onMouseEnter={(e) => showCompactRail && showCompactHint(e.currentTarget, 'System Health', 'Operational')}
                                onMouseLeave={() => showCompactRail && scheduleHideCompactHint()}
                                onFocus={(e) => showCompactRail && showCompactHint(e.currentTarget, 'System Health', 'Operational')}
                                onBlur={() => showCompactRail && scheduleHideCompactHint()}
                                className="inline-flex items-center gap-2 rounded-md text-xs text-zinc-400 hover:text-zinc-200 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-teal-400"
                            >
                                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-500" />
                                {!showCompactRail && <span>Operational</span>}
                            </Link>
                            {!showCompactRail && (
                                <span className="text-xs font-mono text-zinc-500 tabular-nums">
                                    v2.0
                                </span>
                            )}
                        </>
                    )}
                </div>
            </aside>

            {/* Instant Tooltip for Collapsed Rail (never clipped by nav overflow) */}
            {showCompactRail && compactHint && (
                <div aria-hidden="true"
                    onMouseEnter={keepCompactHint}
                    onMouseLeave={scheduleHideCompactHint}
                    style={{ top: compactHint.top, left: compactHint.left }}
                    className="fixed z-50 -translate-y-1/2 px-3 py-1.5 rounded-lg bg-[#14171c] border border-white/[0.12] shadow-lg text-left pointer-events-auto"
                >
                    <span className="block text-[13px] font-medium text-zinc-100 whitespace-nowrap leading-snug">
                        {compactHint.label}
                    </span>
                </div>
            )}

            {/* Mobile Full Navigation Drawer (<dialog>) */}
            <dialog
                ref={drawerRef}
                id={drawerId}
                aria-label="Admin menu"
                onClose={handleDrawerClose}
                onClick={handleDrawerBackdropClick}
                className="m-0 p-0 bg-transparent border-0 max-w-none max-h-none w-full h-full backdrop:bg-black/75 backdrop:backdrop-blur-xs"
            >
                <div
                    ref={sheetRef}
                    className="h-full w-72 max-w-[82vw] bg-[#0a0c0e] text-zinc-200 border-e border-white/[0.08] flex flex-col"
                >
                    <div className="h-16 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0">
                        <Link
                            href="/admin"
                            onClick={closeDrawer}
                            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-teal-400 focus-visible:outline-offset-2"
                        >
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#12161a] border border-white/[0.08] text-teal-400">
                                <Compass className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                            </span>
                            <span className="flex flex-col">
                                <span className="text-[15px] font-semibold leading-tight text-zinc-100">
                                    Tripdhara
                                </span>
                                <span className="text-xs text-zinc-500 leading-tight">
                                    Admin console
                                </span>
                            </span>
                        </Link>

                        <button
                            type="button"
                            autoFocus
                            onClick={closeDrawer}
                            aria-label="Close menu"
                            className="p-2 rounded-lg text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-teal-400 cursor-pointer"
                        >
                            <X className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                        </button>
                    </div>

                    <div className="px-3 pt-4 pb-1">
                        <FilterBox
                            id={mobileFilterId}
                            value={filterText}
                            onChange={setFilterText}
                        />
                    </div>

                    <nav aria-label="Mobile admin" className="flex-1 overflow-y-auto px-3 py-4 custom-scrollbar">
                        {filteredGroups.length > 0 ? (
                            <NavGroups
                                groups={filteredGroups}
                                pathname={pathname}
                                compact={false}
                                openGroups={effectiveOpenGroups}
                                isFiltering={Boolean(filterText.trim())}
                                onToggleGroup={toggleGroup}
                                onNavigate={closeDrawer}
                                idPrefix={`${uid}-drawer`}
                            />
                        ) : (
                            <p className="px-3 py-4 text-xs text-zinc-500">
                                No matching pages
                            </p>
                        )}
                    </nav>

                    <div className="px-4 py-3 border-t border-white/[0.08] flex items-center justify-between shrink-0">
                        <Link
                            href="/admin/system-health"
                            onClick={closeDrawer}
                            className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-zinc-200 transition-colors duration-150"
                        >
                            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-500" />
                            <span>Operational</span>
                        </Link>
                        <span className="text-xs font-mono text-zinc-500 tabular-nums">v2.0</span>
                    </div>
                </div>
            </dialog>
        </>
    );
}
