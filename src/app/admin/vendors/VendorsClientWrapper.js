'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
    Plus,
    ExternalLink,
    CheckCircle2,
    Building2,
    Clock,
    Trash2,
    ShieldAlert,
    ShieldCheck,
    Edit2,
    RefreshCw,
    Mail,
    Phone,
    MapPin,
    AlertTriangle,
    XCircle,
    Search,
    Award
} from 'lucide-react';
import PageHeader from '@/components/admin/PageHeader.js';
import CyberTable from '@/components/admin/CyberTable.js';
import DynamicModal from '@/components/admin/DynamicModal.js';
import Loading from '@/components/admin/Loading.js';
import api from '@/core/Api/index.js';
import { useToast } from '@/components/ui/ToastContext.js';

const INITIAL_NEW_VENDOR = {
    businessName: '',
    ownerName: '',
    email: '',
    phone: '',
    password: ''
};

function getVendorCategory(v) {
    const userStatus = (v?.status || '').toLowerCase();
    const profileStatus = (v?.profileStatus || '').toLowerCase();
    if (
        ['suspended', 'blocked', 'rejected', 'reject', 'deleted'].includes(userStatus) ||
        ['suspended', 'blocked', 'rejected', 'reject'].includes(profileStatus)
    ) {
        return 'suspended';
    }
    if (v?.hasProfile && v?.isApproved) return 'approved';
    if (v?.hasProfile && !v?.isApproved) return 'pending';
    return 'incomplete';
}

export default function VendorsClientWrapper({ initialVendors = null }) {
    const toast = useToast();

    const [vendors, setVendors] = useState(Array.isArray(initialVendors) ? initialVendors : []);
    const [loading, setLoading] = useState(!Array.isArray(initialVendors));
    const [fetchError, setFetchError] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);

    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    // Add Vendor modal
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [newVendor, setNewVendor] = useState(INITIAL_NEW_VENDOR);
    const [addLoading, setAddLoading] = useState(false);

    // Quick Edit modal
    const [editingVendor, setEditingVendor] = useState(null);
    const [editForm, setEditForm] = useState({
        ownerName: '',
        businessName: '',
        phone: '',
        businessRegistration: '',
        gstNumber: ''
    });
    const [editLoading, setEditLoading] = useState(false);

    // Action progress & confirmation modal
    const [busyId, setBusyId] = useState(null);
    const [bulkLoading, setBulkLoading] = useState(false);
    const [confirmModal, setConfirmModal] = useState({
        isOpen: false,
        action: null, // 'approve' | 'suspend' | 'block_user' | 'unblock_user' | 'delete' | 'bulk_approve' | 'bulk_delete'
        vendor: null,
        selectedVendors: []
    });

    const addVendorFields = [
        { name: 'businessName', label: 'Business Name', type: 'text', required: true, placeholder: 'e.g. Himalayan Trails Pvt. Ltd.' },
        { name: 'ownerName', label: 'Owner / Primary Contact', type: 'text', required: true, placeholder: 'e.g. Rajesh Sharma' },
        { name: 'email', label: 'Email Address', type: 'email', required: true, placeholder: 'e.g. partner@tripdhara.com' },
        { name: 'phone', label: 'Phone Number', type: 'tel', required: true, placeholder: 'e.g. +91 9876543210' },
        { name: 'password', label: 'Password', type: 'password', required: true, placeholder: 'Minimum 6 characters' }
    ];

    const editVendorFields = [
        { name: 'businessName', label: 'Business Name', type: 'text', required: true, placeholder: 'e.g. Himalayan Trails Pvt. Ltd.' },
        { name: 'ownerName', label: 'Owner Name', type: 'text', required: true, placeholder: 'e.g. Rajesh Sharma' },
        { name: 'phone', label: 'Phone Number', type: 'tel', required: false, placeholder: 'e.g. +91 9876543210' },
        { name: 'businessRegistration', label: 'Business Registration No.', type: 'text', required: false, placeholder: 'e.g. UDYAM-UK-00-123456' },
        { name: 'gstNumber', label: 'GSTIN', type: 'text', required: false, placeholder: 'e.g. 05AAAAA0000A1Z5' }
    ];

    const closeConfirmModal = useCallback(() => {
        setConfirmModal({ isOpen: false, action: null, vendor: null, selectedVendors: [] });
    }, []);

    useEffect(() => {
        let isMounted = true;
        const fetchVendors = async () => {
            setFetchError(null);
            try {
                const res = await api.admin.vendors.getAll();
                if (!isMounted) return;
                const list = res?.data?.vendors || res?.data || res;
                setVendors(Array.isArray(list) ? list : []);
            } catch (e) {
                if (isMounted) {
                    const message = e?.message || 'Failed to load vendors';
                    setFetchError(message);
                    toast(message, 'error');
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchVendors();
        return () => { isMounted = false; };
    }, [refreshKey, toast]);

    const metrics = useMemo(() => {
        const counts = { total: vendors.length, approved: 0, pending: 0, incomplete: 0, suspended: 0 };
        vendors.forEach((v) => {
            counts[getVendorCategory(v)] += 1;
        });
        return counts;
    }, [vendors]);

    const filteredVendors = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return vendors.filter((v) => {
            if (statusFilter !== 'all' && getVendorCategory(v) !== statusFilter) {
                return false;
            }
            if (!query) return true;
            const fields = [
                v._id,
                v.name,
                v.ownerName,
                v.businessName,
                v.email,
                v.phone,
                v.businessNumber,
                v.businessRegistration,
                v.gstNumber,
                v.city,
                v.state
            ];
            return fields.some((val) => val && String(val).toLowerCase().includes(query));
        });
    }, [vendors, searchQuery, statusFilter]);

    const handleAddVendor = async (e) => {
        e.preventDefault();
        if (newVendor.password.length < 6) {
            toast('Password must be at least 6 characters long.', 'error');
            return;
        }
        setAddLoading(true);
        try {
            const res = await api.admin.vendors.create(newVendor);
            if (res?.success) {
                setIsAddModalOpen(false);
                setNewVendor(INITIAL_NEW_VENDOR);
                setRefreshKey((k) => k + 1);
                toast('Vendor registered and approved successfully.', 'success');
            } else {
                toast(res?.error || res?.message || 'Failed to add vendor.', 'error');
            }
        } catch (error) {
            toast(error?.message || 'An error occurred while adding vendor.', 'error');
        } finally {
            setAddLoading(false);
        }
    };

    const openEditModal = useCallback((vendor) => {
        setEditingVendor(vendor);
        setEditForm({
            ownerName: vendor.ownerName || vendor.name || '',
            businessName: vendor.businessName && vendor.businessName !== 'N/A' ? vendor.businessName : '',
            phone: vendor.phone || '',
            businessRegistration: vendor.businessRegistration && vendor.businessRegistration !== 'N/A' ? vendor.businessRegistration : '',
            gstNumber: vendor.gstNumber && vendor.gstNumber !== 'N/A' ? vendor.gstNumber : ''
        });
    }, []);

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        if (!editingVendor) return;
        setEditLoading(true);
        try {
            const payload = {
                name: editForm.ownerName,
                ownerName: editForm.ownerName,
                businessName: editForm.businessName,
                phone: editForm.phone,
                businessRegistration: editForm.businessRegistration,
                gstNumber: editForm.gstNumber
            };
            const res = await api.admin.vendors.update(editingVendor._id, payload);
            if (res?.success) {
                setVendors((prev) =>
                    prev.map((item) =>
                        item._id === editingVendor._id
                            ? {
                                ...item,
                                name: payload.name || item.name,
                                ownerName: payload.ownerName || item.ownerName,
                                businessName: payload.businessName || item.businessName,
                                phone: payload.phone || item.phone,
                                businessRegistration: payload.businessRegistration || 'N/A',
                                gstNumber: payload.gstNumber || 'N/A'
                            }
                            : item
                    )
                );
                setEditingVendor(null);
                toast('Vendor details updated successfully.', 'success');
            } else {
                toast(res?.error || res?.message || 'Failed to update vendor.', 'error');
            }
        } catch (error) {
            toast(error?.message || 'Failed to update vendor.', 'error');
        } finally {
            setEditLoading(false);
        }
    };

    const executeConfirmAction = async () => {
        const { action, vendor, selectedVendors } = confirmModal;
        closeConfirmModal();

        if (action === 'approve' && vendor) {
            setBusyId(vendor._id);
            try {
                await api.admin.vendors.globalApprove({ vendorId: vendor._id, status: 'verified' });
                setVendors((prev) =>
                    prev.map((v) =>
                        v._id === vendor._id
                            ? { ...v, isApproved: true, status: 'active', profileStatus: 'active' }
                            : v
                    )
                );
                toast(`${vendor.businessName !== 'N/A' ? vendor.businessName : vendor.ownerName} approved.`, 'success');
            } catch (e) {
                toast(e?.message || 'Failed to approve vendor.', 'error');
            } finally {
                setBusyId(null);
            }
            return;
        }

        if (action === 'suspend' && vendor) {
            setBusyId(vendor._id);
            try {
                await api.admin.vendors.globalApprove({ vendorId: vendor._id, status: 'suspended' });
                setVendors((prev) =>
                    prev.map((v) =>
                        v._id === vendor._id
                            ? { ...v, isApproved: false, status: 'suspended', profileStatus: 'suspended' }
                            : v
                    )
                );
                toast(`${vendor.businessName !== 'N/A' ? vendor.businessName : vendor.ownerName} suspended.`, 'success');
            } catch (e) {
                toast(e?.message || 'Failed to suspend vendor.', 'error');
            } finally {
                setBusyId(null);
            }
            return;
        }

        if ((action === 'block_user' || action === 'unblock_user') && vendor) {
            const targetStatus = action === 'block_user' ? 'blocked' : 'active';
            setBusyId(vendor._id);
            try {
                await api.admin.vendors.update(vendor._id, { status: targetStatus });
                setVendors((prev) =>
                    prev.map((v) => (v._id === vendor._id ? { ...v, status: targetStatus } : v))
                );
                toast(`Vendor account ${targetStatus === 'blocked' ? 'blocked' : 'reactivated'}.`, 'success');
            } catch (e) {
                toast(e?.message || 'Failed to update vendor status.', 'error');
            } finally {
                setBusyId(null);
            }
            return;
        }

        if (action === 'delete' && vendor) {
            setBusyId(vendor._id);
            try {
                await api.admin.vendors.delete(vendor._id);
                setVendors((prev) => prev.filter((v) => v._id !== vendor._id));
                toast('Vendor removed successfully.', 'success');
            } catch (e) {
                toast(e?.message || 'Failed to delete vendor.', 'error');
            } finally {
                setBusyId(null);
            }
            return;
        }

        if (action === 'bulk_approve') {
            const targets = (selectedVendors || []).filter((v) => v?._id);
            if (targets.length === 0) return;
            setBulkLoading(true);
            let successCount = 0;
            let skippedCount = 0;
            for (const v of targets) {
                if (!v.hasProfile) {
                    skippedCount += 1;
                    continue;
                }
                try {
                    const res = await api.admin.vendors.approve(v._id);
                    if (res?.success) successCount += 1;
                } catch {
                    skippedCount += 1;
                }
            }
            setRefreshKey((k) => k + 1);
            setBulkLoading(false);
            if (successCount > 0) {
                toast(
                    skippedCount > 0
                        ? `Approved ${successCount} vendor(s); ${skippedCount} skipped (incomplete profile).`
                        : `Approved ${successCount} vendor(s).`,
                    'success'
                );
            } else {
                toast('No vendors could be approved. Ensure vendors have submitted business profiles.', 'error');
            }
            return;
        }

        if (action === 'bulk_delete') {
            const targets = (selectedVendors || []).filter((v) => v?._id);
            if (targets.length === 0) return;
            setBulkLoading(true);
            let successCount = 0;
            for (const v of targets) {
                try {
                    const res = await api.admin.vendors.delete(v._id);
                    if (res?.success) successCount += 1;
                } catch {
                    // Continue deleting remaining selected vendors
                }
            }
            setRefreshKey((k) => k + 1);
            setBulkLoading(false);
            toast(`Deleted ${successCount} of ${targets.length} selected vendor(s).`, successCount > 0 ? 'success' : 'error');
        }
    };

    const columns = useMemo(() => [
        {
            header: 'Vendor & Business',
            accessor: 'businessName',
            className: 'min-w-[230px]',
            render: (v) => {
                const displayBiz = v.businessName && v.businessName !== 'N/A' ? v.businessName : null;
                const displayOwner = v.ownerName || v.name || 'Unnamed Vendor';
                const initials = (displayBiz || displayOwner)
                    .split(' ')
                    .filter(Boolean)
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase();

                return (
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-500/30 flex items-center justify-center text-xs font-mono font-bold text-indigo-300 shrink-0">
                            {initials || 'V'}
                        </div>
                        <div className="flex flex-col min-w-0">
                            <Link
                                href={`/admin/vendors/${v._id}`}
                                className="font-bold text-slate-100 hover:text-indigo-400 transition-colors truncate flex items-center gap-1.5"
                            >
                                <span className="truncate">{displayBiz || displayOwner}</span>
                                {v.trustBadge && v.trustBadge !== 'none' && (
                                    <Award
                                        size={13}
                                        className={v.trustBadge === 'super_partner' ? 'text-amber-400 shrink-0' : 'text-cyan-400 shrink-0'}
                                        title={`Badge: ${v.trustBadge.replace(/_/g, ' ')}`}
                                    />
                                )}
                            </Link>
                            <div className="text-xs text-slate-400 truncate">
                                {displayBiz ? displayOwner : 'Business profile pending'}
                                {v.city ? ` • ${v.city}` : ''}
                            </div>
                        </div>
                    </div>
                );
            }
        },
        {
            header: 'Contact Info',
            accessor: 'email',
            render: (v) => (
                <div className="flex flex-col gap-1 text-xs font-mono">
                    <div className="flex items-center gap-2 text-slate-300">
                        <Mail size={12} className="text-slate-500 shrink-0" />
                        <span className="truncate max-w-[210px]">{v.email || 'No email'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-400">
                        <Phone size={12} className="text-slate-500 shrink-0" />
                        <span>{v.phone || v.businessNumber || 'Not provided'}</span>
                    </div>
                </div>
            )
        },
        {
            header: 'Compliance IDs',
            accessor: 'gstNumber',
            render: (v) => {
                const reg = v.businessRegistration && v.businessRegistration !== 'N/A' ? v.businessRegistration : null;
                const gst = v.gstNumber && v.gstNumber !== 'N/A' ? v.gstNumber : null;
                return (
                    <div className="flex flex-col gap-1 text-[11px] font-mono">
                        <div className="text-slate-300">
                            <span className="text-slate-500">REG:</span> {reg || '—'}
                        </div>
                        <div className="text-slate-400">
                            <span className="text-slate-500">GST:</span> {gst || '—'}
                        </div>
                    </div>
                );
            }
        },
        {
            header: 'Status',
            accessor: 'isApproved',
            render: (v) => {
                const state = getVendorCategory(v);
                if (state === 'approved') {
                    return (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Approved
                        </span>
                    );
                }
                if (state === 'pending') {
                    return (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            <Clock size={11} />
                            Pending Review
                        </span>
                    );
                }
                if (state === 'suspended') {
                    return (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                            <XCircle size={11} />
                            Suspended
                        </span>
                    );
                }
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                        <ShieldAlert size={11} />
                        Incomplete
                    </span>
                );
            }
        },
        {
            header: 'Joined',
            accessor: 'createdAt',
            render: (v) => (
                <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                    {v.createdAt
                        ? new Date(v.createdAt).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                          })
                        : 'N/A'}
                </span>
            )
        },
        {
            header: 'Actions',
            className: 'text-right',
            tdClassName: 'text-right',
            render: (v) => {
                const isBusy = busyId === v._id;
                const state = getVendorCategory(v);
                const canApproveOrSuspend = v.hasProfile;

                return (
                    <div className="flex justify-end items-center gap-1.5">
                        <Link
                            href={`/admin/vendors/${v._id}`}
                            title="View Vendor Profile & KYC"
                            className="p-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 rounded-lg transition-all"
                        >
                            <ExternalLink size={13} />
                        </Link>

                        <button
                            type="button"
                            onClick={() => openEditModal(v)}
                            className="p-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 rounded-lg transition-all cursor-pointer"
                            title="Quick Edit Vendor"
                        >
                            <Edit2 size={13} />
                        </button>

                        {canApproveOrSuspend ? (
                            <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                    setConfirmModal({
                                        isOpen: true,
                                        action: state === 'approved' ? 'suspend' : 'approve',
                                        vendor: v,
                                        selectedVendors: []
                                    })
                                }
                                className={`p-1.5 rounded-lg border transition-all cursor-pointer disabled:opacity-50 ${
                                    state === 'approved'
                                        ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border-amber-500/20'
                                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/20'
                                }`}
                                title={state === 'approved' ? 'Suspend Vendor' : 'Approve Vendor'}
                            >
                                {isBusy ? (
                                    <RefreshCw size={13} className="animate-spin" />
                                ) : state === 'approved' ? (
                                    <ShieldAlert size={13} />
                                ) : (
                                    <ShieldCheck size={13} />
                                )}
                            </button>
                        ) : (
                            <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                    setConfirmModal({
                                        isOpen: true,
                                        action: state === 'suspended' ? 'unblock_user' : 'block_user',
                                        vendor: v,
                                        selectedVendors: []
                                    })
                                }
                                className={`p-1.5 rounded-lg border transition-all cursor-pointer disabled:opacity-50 ${
                                    state === 'suspended'
                                        ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/20'
                                        : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border-amber-500/20'
                                }`}
                                title={state === 'suspended' ? 'Reactivate Account' : 'Block Account'}
                            >
                                {isBusy ? <RefreshCw size={13} className="animate-spin" /> : <ShieldAlert size={13} />}
                            </button>
                        )}

                        <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                                setConfirmModal({
                                    isOpen: true,
                                    action: 'delete',
                                    vendor: v,
                                    selectedVendors: []
                                })
                            }
                            className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-lg transition-all cursor-pointer disabled:opacity-50"
                            title="Delete Vendor"
                        >
                            <Trash2 size={13} />
                        </button>
                    </div>
                );
            }
        }
    ], [busyId, openEditModal]);

    if (loading && vendors.length === 0) {
        return (
            <div className="min-h-[500px] flex items-center justify-center">
                <Loading message="Loading Vendor Directory..." />
            </div>
        );
    }

    const filterTabs = [
        { key: 'all', label: 'All', count: metrics.total, activeClass: 'bg-indigo-600 text-white shadow-[0_0_15px_rgba(99,102,241,0.35)]' },
        { key: 'approved', label: 'Approved', count: metrics.approved, activeClass: 'bg-emerald-600 text-white shadow-[0_0_15px_rgba(16,185,129,0.35)]' },
        { key: 'pending', label: 'Pending Review', count: metrics.pending, activeClass: 'bg-amber-600 text-white shadow-[0_0_15px_rgba(245,158,11,0.35)]' },
        { key: 'incomplete', label: 'Incomplete', count: metrics.incomplete, activeClass: 'bg-slate-600 text-white' },
        { key: 'suspended', label: 'Suspended', count: metrics.suspended, activeClass: 'bg-rose-600 text-white shadow-[0_0_15px_rgba(244,63,94,0.35)]' }
    ];

    const getConfirmCopy = () => {
        const name =
            confirmModal.vendor?.businessName && confirmModal.vendor.businessName !== 'N/A'
                ? confirmModal.vendor.businessName
                : confirmModal.vendor?.ownerName || confirmModal.vendor?.name || 'this vendor';

        switch (confirmModal.action) {
            case 'approve':
                return {
                    title: 'Approve Vendor',
                    subtitle: 'Grant marketplace visibility and booking access',
                    body: <>Approve <span className="font-bold text-white">{name}</span> to operate and accept bookings on Tripdhara?</>,
                    confirmText: 'Approve Vendor',
                    btnClass: 'bg-emerald-600 hover:bg-emerald-500 text-white',
                    iconClass: 'bg-emerald-500/20 text-emerald-400'
                };
            case 'suspend':
                return {
                    title: 'Suspend Vendor',
                    subtitle: 'Pause vendor operations and hide listings',
                    body: <>Suspend <span className="font-bold text-white">{name}</span>? Their packages and bookings will be paused until reactivated.</>,
                    confirmText: 'Suspend Vendor',
                    btnClass: 'bg-amber-600 hover:bg-amber-500 text-white',
                    iconClass: 'bg-amber-500/20 text-amber-400'
                };
            case 'block_user':
                return {
                    title: 'Block Vendor Account',
                    subtitle: 'Restrict dashboard access',
                    body: <>Block <span className="font-bold text-white">{name}</span> from signing into the vendor portal?</>,
                    confirmText: 'Block Account',
                    btnClass: 'bg-rose-600 hover:bg-rose-500 text-white',
                    iconClass: 'bg-rose-500/20 text-rose-400'
                };
            case 'unblock_user':
                return {
                    title: 'Reactivate Vendor Account',
                    subtitle: 'Restore account access',
                    body: <>Restore portal access for <span className="font-bold text-white">{name}</span>?</>,
                    confirmText: 'Reactivate',
                    btnClass: 'bg-emerald-600 hover:bg-emerald-500 text-white',
                    iconClass: 'bg-emerald-500/20 text-emerald-400'
                };
            case 'delete':
                return {
                    title: 'Delete Vendor',
                    subtitle: 'Archive vendor account and associated packages',
                    body: <>Are you sure you want to delete <span className="font-bold text-white">{name}</span>? Their packages will also be deactivated.</>,
                    confirmText: 'Delete Vendor',
                    btnClass: 'bg-rose-600 hover:bg-rose-500 text-white',
                    iconClass: 'bg-rose-500/20 text-rose-400'
                };
            case 'bulk_approve':
                return {
                    title: 'Approve Selected Vendors',
                    subtitle: 'Bulk partner authorization',
                    body: <>Authorize <span className="font-bold text-white">{confirmModal.selectedVendors.length}</span> selected vendor(s) with completed business profiles?</>,
                    confirmText: 'Approve All',
                    btnClass: 'bg-emerald-600 hover:bg-emerald-500 text-white',
                    iconClass: 'bg-emerald-500/20 text-emerald-400'
                };
            case 'bulk_delete':
                return {
                    title: 'Delete Selected Vendors',
                    subtitle: 'Bulk vendor removal',
                    body: <>Delete <span className="font-bold text-white">{confirmModal.selectedVendors.length}</span> selected vendor(s)? Their packages will also be deactivated.</>,
                    confirmText: 'Delete Selected',
                    btnClass: 'bg-rose-600 hover:bg-rose-500 text-white',
                    iconClass: 'bg-rose-500/20 text-rose-400'
                };
            default:
                return {};
        }
    };

    const confirmCopy = getConfirmCopy();

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
            <PageHeader
                title="Vendor Directory"
                titleBadge={`${metrics.total} Registered`}
                subtitle="Manage travel partners, KYC clearances, and onboarding approvals"
                icon={Building2}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                searchPlaceholder="Search by business, owner, email, GST..."
                actionLabel="Add Vendor"
                actionIcon={Plus}
                onAction={() => setIsAddModalOpen(true)}
            />

            {fetchError && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-mono">
                    <div className="flex items-center gap-2">
                        <AlertTriangle size={16} className="text-rose-400 shrink-0" />
                        <span>{fetchError}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setLoading(true);
                            setRefreshKey((k) => k + 1);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-rose-200 cursor-pointer"
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                <div className="bg-[#111116] border border-white/5 rounded-xl p-4 shadow-lg flex items-center justify-between">
                    <div>
                        <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mb-1">Total Vendors</div>
                        <div className="text-xl font-bold font-mono text-white">{metrics.total}</div>
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                        <Building2 size={18} />
                    </div>
                </div>

                <div className="bg-[#111116] border border-white/5 rounded-xl p-4 shadow-lg flex items-center justify-between">
                    <div>
                        <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mb-1">Approved Partners</div>
                        <div className="text-xl font-bold font-mono text-emerald-400">{metrics.approved}</div>
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                        <CheckCircle2 size={18} />
                    </div>
                </div>

                <div className="bg-[#111116] border border-white/5 rounded-xl p-4 shadow-lg flex items-center justify-between">
                    <div>
                        <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mb-1">Pending Review</div>
                        <div className="text-xl font-bold font-mono text-amber-400">{metrics.pending}</div>
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                        <Clock size={18} />
                    </div>
                </div>

                <div className="bg-[#111116] border border-white/5 rounded-xl p-4 shadow-lg flex items-center justify-between">
                    <div>
                        <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mb-1">Incomplete / Suspended</div>
                        <div className="text-xl font-bold font-mono text-rose-400">{metrics.incomplete + metrics.suspended}</div>
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center">
                        <ShieldAlert size={18} />
                    </div>
                </div>
            </div>

            {/* Filter Tabs, Mobile Search & Refresh */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#111116]/80 p-3 rounded-xl border border-white/5">
                <div className="flex flex-wrap items-center gap-1.5">
                    {filterTabs.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setStatusFilter(tab.key)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-mono tracking-wider transition-all cursor-pointer ${
                                statusFilter === tab.key
                                    ? `${tab.activeClass} font-bold`
                                    : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                            }`}
                        >
                            {tab.label} ({tab.count})
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    <div className="relative md:hidden flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search vendors..."
                            className="w-full bg-[#0a0a0c] pl-9 pr-3 py-1.5 border border-white/10 rounded-lg text-xs text-slate-200 outline-none focus:border-indigo-500/50"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => setRefreshKey((k) => k + 1)}
                        className="p-2 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-lg border border-white/5 transition-colors cursor-pointer"
                        title="Reload vendor directory"
                    >
                        <RefreshCw size={14} className={loading ? 'animate-spin text-indigo-400' : ''} />
                    </button>
                </div>
            </div>

            {/* Vendor Table */}
            <CyberTable
                data={filteredVendors}
                columns={columns}
                itemsPerPage={12}
                loading={loading}
                loadingText="Loading Vendors..."
                searchable={false}
                emptyText="No vendors found matching your filter criteria."
                exportFilename="tripdhara_vendors_directory"
                bulkActions={(selectedVendors) => {
                    const validSelected = (selectedVendors || []).filter((v) => v?._id);
                    if (validSelected.length === 0) return null;
                    return (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setConfirmModal({
                                        isOpen: true,
                                        action: 'bulk_delete',
                                        vendor: null,
                                        selectedVendors: validSelected
                                    })
                                }
                                disabled={bulkLoading}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 rounded-lg text-xs font-mono transition-all cursor-pointer disabled:opacity-50"
                            >
                                <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    setConfirmModal({
                                        isOpen: true,
                                        action: 'bulk_approve',
                                        vendor: null,
                                        selectedVendors: validSelected
                                    })
                                }
                                disabled={bulkLoading}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg text-xs font-mono transition-all cursor-pointer disabled:opacity-50"
                            >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                        </div>
                    );
                }}
                renderExpandableRow={(v) => (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                        <div className="space-y-1.5">
                            <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest border-b border-white/10 pb-1.5 mb-2">
                                Business Details
                            </h4>
                            <p className="text-slate-400"><span className="text-slate-500 inline-block w-32">Vendor ID:</span> {v._id}</p>
                            <p className="text-slate-400"><span className="text-slate-500 inline-block w-32">Business Name:</span> {v.businessName || 'N/A'}</p>
                            <p className="text-slate-400"><span className="text-slate-500 inline-block w-32">Owner Name:</span> {v.ownerName || v.name || 'N/A'}</p>
                            <p className="text-slate-400"><span className="text-slate-500 inline-block w-32">Registration:</span> {v.businessRegistration || 'N/A'}</p>
                            <p className="text-slate-400"><span className="text-slate-500 inline-block w-32">GSTIN:</span> {v.gstNumber || 'N/A'}</p>
                        </div>
                        <div className="space-y-1.5">
                            <h4 className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest border-b border-white/10 pb-1.5 mb-2">
                                Operations & Account
                            </h4>
                            <p className="text-slate-400"><span className="text-slate-500 inline-block w-32">Business Phone:</span> {v.businessNumber || v.phone || 'Not provided'}</p>
                            <p className="text-slate-400 flex items-center gap-1">
                                <span className="text-slate-500 inline-block w-32">Location:</span>
                                <MapPin size={11} className="text-slate-500 shrink-0" />
                                {[v.city, v.state].filter(Boolean).join(', ') || 'Not specified'}
                            </p>
                            <p className="text-slate-400"><span className="text-slate-500 inline-block w-32">Profile Type:</span> {v.profileType || (v.hasProfile ? 'business' : 'Not created')}</p>
                            <p className="text-slate-400"><span className="text-slate-500 inline-block w-32">Account Status:</span> {v.status || 'active'}</p>
                            <p className="text-slate-400">
                                <span className="text-slate-500 inline-block w-32">Registered:</span>
                                {v.createdAt ? new Date(v.createdAt).toLocaleString() : 'N/A'}
                            </p>
                        </div>
                    </div>
                )}
            />

            {/* Add Vendor Modal */}
            <DynamicModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                title="Register New Vendor"
                fields={addVendorFields}
                formData={newVendor}
                onChange={setNewVendor}
                onSubmit={handleAddVendor}
                loading={addLoading}
                submitText="Create Vendor"
            />

            {/* Quick Edit Vendor Modal */}
            <DynamicModal
                isOpen={Boolean(editingVendor)}
                onClose={() => setEditingVendor(null)}
                title="Edit Vendor Details"
                fields={editVendorFields}
                formData={editForm}
                onChange={setEditForm}
                onSubmit={handleEditSubmit}
                loading={editLoading}
                submitText="Save Changes"
            />

            {/* Confirmation Modal */}
            {confirmModal.isOpen && (
                <div
                    className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
                    onClick={closeConfirmModal}
                >
                    <div
                        className="bg-[#111116] border border-white/10 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${confirmCopy.iconClass || 'bg-amber-500/20 text-amber-400'}`}>
                                <AlertTriangle size={20} />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-white">{confirmCopy.title}</h3>
                                <p className="text-xs text-slate-400 mt-0.5">{confirmCopy.subtitle}</p>
                            </div>
                        </div>

                        <p className="text-sm text-slate-300 leading-relaxed">{confirmCopy.body}</p>

                        <div className="flex justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={closeConfirmModal}
                                className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg text-xs font-mono transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={executeConfirmAction}
                                className={`px-4 py-2 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${confirmCopy.btnClass || 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}
                            >
                                {confirmCopy.confirmText || 'Confirm'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
