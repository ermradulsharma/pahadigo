'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/core/Api/index.js';
import CyberTable from '@/components/admin/CyberTable.js';
import { useToast } from '@/components/ui/ToastContext.js';
import {
    ShieldAlert,
    Plus,
    Trash2,
    Edit3,
    Star,
    Sparkles,
    X,
    CheckCircle2,
    Clock,
    AlertCircle,
    Loader2
} from 'lucide-react';

const POLICY_TYPES = [
    { value: 'flexible', label: 'Flexible', hint: 'Short notice free cancellation' },
    { value: 'moderate', label: 'Moderate', hint: 'Balanced window & partial refund' },
    { value: 'strict', label: 'Strict', hint: 'Longer advance notice required' },
    { value: 'non_refundable', label: 'Non-Refundable', hint: 'No refunds after booking' },
    { value: 'custom', label: 'Custom', hint: 'Custom tiered refund slabs' }
];

const TYPE_BADGE_CLASSES = {
    flexible: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
    moderate: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/25',
    strict: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    non_refundable: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
    custom: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/25'
};

const createEmptyRule = () => ({
    hoursBeforeStart: 48,
    refundPercentage: 50,
    deductionFee: 0,
    label: ''
});

const formatWindowBadge = (hours) => {
    if (hours >= 360) return '15d+';
    if (hours >= 168) return '7d+';
    return `${hours}h`;
};

const createInitialFormState = () => ({
    name: '',
    slug: '',
    type: 'custom',
    summary: '',
    description: '',
    isRefundable: true,
    isPlatformFeeRefundable: false,
    freeCancellationHours: 0,
    rules: [
        { hoursBeforeStart: 360, refundPercentage: 95, deductionFee: 0, label: '15d+ (360+ hours) before start' },
        { hoursBeforeStart: 168, refundPercentage: 75, deductionFee: 0, label: '7d+ (168–359 hours) before start' },
        { hoursBeforeStart: 72, refundPercentage: 50, deductionFee: 0, label: '72h to 7d before start' },
        { hoursBeforeStart: 48, refundPercentage: 25, deductionFee: 0, label: '48h to 72h before start' },
        { hoursBeforeStart: 24, refundPercentage: 10, deductionFee: 0, label: '24h to 48h before start' },
        { hoursBeforeStart: 0, refundPercentage: 0, deductionFee: 0, label: 'Less than 24h before start' }
    ],
    isDefault: false,
    sortOrder: 0,
    isActive: true
});

export default function CancellationPoliciesClientWrapper({
    initialPolicies = []
}) {
    const router = useRouter();
    const toast = useToast();
    const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

    const [policies, setPolicies] = useState(initialPolicies);
    const [searchQuery, setSearchQuery] = useState('');
    const [editingPolicy, setEditingPolicy] = useState(null);
    const [formData, setFormData] = useState(createInitialFormState);
    const [touchedFields, setTouchedFields] = useState({});
    const [fieldErrors, setFieldErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [seeding, setSeeding] = useState(false);
    const [pendingDelete, setPendingDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const formDialogRef = useRef(null);
    const deleteDialogRef = useRef(null);
    const nameInputRef = useRef(null);
    const summaryInputRef = useRef(null);
    const freeHoursInputRef = useRef(null);

    const modalTitleId = `${uid}-modal-title`;
    const deleteTitleId = `${uid}-delete-title`;
    const nameId = `${uid}-name`;
    const nameHintId = `${uid}-name-hint`;
    const nameErrorId = `${uid}-name-error`;
    const slugId = `${uid}-slug`;
    const slugHintId = `${uid}-slug-hint`;
    const summaryId = `${uid}-summary`;
    const summaryErrorId = `${uid}-summary-error`;
    const descriptionId = `${uid}-description`;
    const freeHoursId = `${uid}-free-hours`;
    const freeHoursErrorId = `${uid}-free-hours-error`;
    const sortOrderId = `${uid}-sort-order`;
    const rulesErrorId = `${uid}-rules-error`;

    // Progressive-enhancement fallback for browsers lacking native <dialog closedby="any">
    useEffect(() => {
        if (typeof HTMLDialogElement === 'undefined' || 'closedBy' in HTMLDialogElement.prototype) return;

        const attachLightDismiss = (dialogEl) => {
            if (!dialogEl) return () => {};
            let pressedOutside = false;
            const isOutside = (event) => {
                const rect = dialogEl.getBoundingClientRect();
                return (
                    event.clientX < rect.left ||
                    event.clientX > rect.right ||
                    event.clientY < rect.top ||
                    event.clientY > rect.bottom
                );
            };
            const onPointerDown = (event) => {
                pressedOutside = isOutside(event);
            };
            const onPointerUp = (event) => {
                if (pressedOutside && isOutside(event) && dialogEl.open) {
                    dialogEl.close();
                }
                pressedOutside = false;
            };
            dialogEl.addEventListener('pointerdown', onPointerDown);
            dialogEl.addEventListener('pointerup', onPointerUp);
            return () => {
                dialogEl.removeEventListener('pointerdown', onPointerDown);
                dialogEl.removeEventListener('pointerup', onPointerUp);
            };
        };

        const cleanupForm = attachLightDismiss(formDialogRef.current);
        const cleanupDelete = attachLightDismiss(deleteDialogRef.current);
        return () => {
            cleanupForm();
            cleanupDelete();
        };
    }, []);

    const validateFields = (state) => {
        const nextErrors = {};
        const trimmedName = String(state.name || '').trim();
        if (!trimmedName) {
            nextErrors.name = 'Enter a policy name (for example, Flexible or Moderate).';
        } else if (trimmedName.length < 2) {
            nextErrors.name = 'Policy name must be at least 2 characters long.';
        }

        if (state.summary && state.summary.trim().length > 300) {
            nextErrors.summary = 'Summary must be 300 characters or fewer.';
        }

        if (state.isRefundable) {
            const hours = Number(state.freeCancellationHours);
            if (Number.isNaN(hours) || hours < 0) {
                nextErrors.freeCancellationHours = 'Enter 0 or a positive number of hours.';
            }

            if (!Array.isArray(state.rules) || state.rules.length === 0) {
                nextErrors.rules = 'Add at least one refund slab for a refundable policy.';
            } else {
                const invalidRule = state.rules.some((rule) => {
                    const h = Number(rule.hoursBeforeStart);
                    const pct = Number(rule.refundPercentage);
                    const fee = Number(rule.deductionFee ?? 0);
                    return (
                        Number.isNaN(h) || h < 0 ||
                        Number.isNaN(pct) || pct < 0 || pct > 100 ||
                        Number.isNaN(fee) || fee < 0
                    );
                });
                if (invalidRule) {
                    nextErrors.rules = 'Each slab requires hours >= 0, refund percentage between 0 and 100, and fee >= 0.';
                }
            }
        }

        return nextErrors;
    };

    const handleFieldBlur = (fieldName) => {
        setTouchedFields((prev) => ({ ...prev, [fieldName]: true }));
        const nextErrors = validateFields(formData);
        setFieldErrors((prev) => ({
            ...prev,
            [fieldName]: nextErrors[fieldName] || undefined
        }));
    };

    const updateFormField = (fieldName, value) => {
        setFormData((prev) => {
            const updated = { ...prev, [fieldName]: value };
            if (fieldName === 'type' && value === 'non_refundable') {
                updated.isRefundable = false;
                updated.freeCancellationHours = 0;
                updated.rules = [];
            } else if (fieldName === 'isRefundable' && !value) {
                updated.freeCancellationHours = 0;
                updated.rules = [];
            }

            // Clear resolved error immediately during input without introducing premature errors
            if (fieldErrors[fieldName]) {
                const nextErrors = validateFields(updated);
                if (!nextErrors[fieldName]) {
                    setFieldErrors((curr) => {
                        const copy = { ...curr };
                        delete copy[fieldName];
                        return copy;
                    });
                }
            }
            return updated;
        });
    };

    const refreshPolicies = async () => {
        const res = await api.admin.cancellationPolicies.getAll();
        if (res?.success) {
            setPolicies(res.data?.policies || []);
        }
        router.refresh();
    };

    const openModal = (policy = null) => {
        setEditingPolicy(policy);
        setTouchedFields({});
        setFieldErrors({});

        if (policy) {
            setFormData({
                name: policy.name || '',
                slug: policy.slug || '',
                type: policy.type || 'custom',
                summary: policy.summary || '',
                description: policy.description || '',
                isRefundable: policy.isRefundable !== undefined ? Boolean(policy.isRefundable) : true,
                isPlatformFeeRefundable: Boolean(policy.isPlatformFeeRefundable),
                freeCancellationHours: policy.freeCancellationHours ?? 0,
                rules: Array.isArray(policy.rules) && policy.rules.length > 0
                    ? policy.rules.map((r) => ({
                        hoursBeforeStart: r.hoursBeforeStart ?? 0,
                        refundPercentage: r.refundPercentage ?? 0,
                        deductionFee: r.deductionFee ?? 0,
                        label: r.label || ''
                    }))
                    : [],
                isDefault: Boolean(policy.isDefault),
                sortOrder: policy.sortOrder ?? 0,
                isActive: policy.isActive !== undefined ? Boolean(policy.isActive) : true
            });
        } else {
            setFormData(createInitialFormState());
        }

        if (formDialogRef.current && !formDialogRef.current.open) {
            formDialogRef.current.showModal();
        }
    };

    const closeModal = () => {
        if (formDialogRef.current?.open) {
            formDialogRef.current.close();
        }
    };

    const handleFormDialogClose = () => {
        if (formDialogRef.current) {
            formDialogRef.current.returnValue = '';
        }
        setEditingPolicy(null);
        setTouchedFields({});
        setFieldErrors({});
    };

    const openDeleteConfirm = (policy) => {
        setPendingDelete(policy);
        if (deleteDialogRef.current && !deleteDialogRef.current.open) {
            deleteDialogRef.current.showModal();
        }
    };

    const closeDeleteConfirm = () => {
        if (deleteDialogRef.current?.open) {
            deleteDialogRef.current.close();
        }
    };

    const handleDeleteDialogClose = () => {
        if (deleteDialogRef.current) {
            deleteDialogRef.current.returnValue = '';
        }
        setPendingDelete(null);
    };

    const handleAddRule = () => {
        setFormData((prev) => ({
            ...prev,
            rules: [...prev.rules, createEmptyRule()]
        }));
        if (fieldErrors.rules) {
            setFieldErrors((prev) => {
                const copy = { ...prev };
                delete copy.rules;
                return copy;
            });
        }
    };

    const handleRemoveRule = (index) => {
        setFormData((prev) => ({
            ...prev,
            rules: prev.rules.filter((_, i) => i !== index)
        }));
    };

    const handleRuleChange = (index, key, value) => {
        setFormData((prev) => {
            const updatedRules = prev.rules.map((rule, i) => (
                i === index ? { ...rule, [key]: value } : rule
            ));
            const updatedState = { ...prev, rules: updatedRules };
            if (fieldErrors.rules) {
                const nextErrors = validateFields(updatedState);
                if (!nextErrors.rules) {
                    setFieldErrors((curr) => {
                        const copy = { ...curr };
                        delete copy.rules;
                        return copy;
                    });
                }
            }
            return updatedState;
        });
    };

    const focusFirstError = (errors) => {
        if (errors.name && nameInputRef.current) {
            nameInputRef.current.focus();
        } else if (errors.summary && summaryInputRef.current) {
            summaryInputRef.current.focus();
        } else if (errors.freeCancellationHours && freeHoursInputRef.current) {
            freeHoursInputRef.current.focus();
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const errors = validateFields(formData);
        if (Object.keys(errors).length > 0) {
            setTouchedFields({ name: true, summary: true, freeCancellationHours: true, rules: true });
            setFieldErrors(errors);
            focusFirstError(errors);
            return;
        }

        const payload = {
            name: formData.name.trim(),
            ...(formData.slug.trim() ? { slug: formData.slug.trim() } : {}),
            type: formData.type,
            summary: formData.summary.trim() || null,
            description: formData.description.trim() || null,
            isRefundable: Boolean(formData.isRefundable),
            isPlatformFeeRefundable: Boolean(formData.isRefundable && formData.isPlatformFeeRefundable),
            freeCancellationHours: formData.isRefundable ? Number(formData.freeCancellationHours) || 0 : 0,
            rules: formData.isRefundable
                ? formData.rules.map((rule) => ({
                    hoursBeforeStart: Number(rule.hoursBeforeStart) || 0,
                    refundPercentage: Number(rule.refundPercentage) || 0,
                    deductionFee: Number(rule.deductionFee) || 0,
                    label: (rule.label || '').trim() || null
                }))
                : [],
            isDefault: Boolean(formData.isDefault),
            sortOrder: Number(formData.sortOrder) || 0,
            isActive: Boolean(formData.isActive)
        };

        setSaving(true);
        try {
            if (editingPolicy) {
                await api.admin.cancellationPolicies.update(editingPolicy._id, payload);
                toast('Cancellation policy updated successfully.', 'success');
            } else {
                await api.admin.cancellationPolicies.create(payload);
                toast('Cancellation policy created successfully.', 'success');
            }
            await refreshPolicies();
            closeModal();
        } catch (error) {
            toast(error?.message || 'Failed to save cancellation policy.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!pendingDelete) return;
        setDeleting(true);
        try {
            await api.admin.cancellationPolicies.delete(pendingDelete._id);
            toast('Cancellation policy deleted.', 'success');
            await refreshPolicies();
            closeDeleteConfirm();
        } catch (error) {
            toast(error?.message || 'Unable to delete cancellation policy.', 'error');
        } finally {
            setDeleting(false);
        }
    };

    const handleToggleActive = async (policy) => {
        try {
            await api.admin.cancellationPolicies.update(policy._id, { isActive: !policy.isActive });
            toast(`Policy marked as ${!policy.isActive ? 'Active' : 'Inactive'}.`, 'success');
            await refreshPolicies();
        } catch (error) {
            toast(error?.message || 'Failed to update status.', 'error');
        }
    };

    const handleSetDefault = async (policy) => {
        try {
            await api.admin.cancellationPolicies.update(policy._id, { isDefault: true, isActive: true });
            toast(`"${policy.name}" set as default cancellation policy.`, 'success');
            await refreshPolicies();
        } catch (error) {
            toast(error?.message || 'Failed to set default policy.', 'error');
        }
    };

    const handleSeedPresets = async () => {
        setSeeding(true);
        try {
            await api.admin.cancellationPolicies.seed();
            toast('Standard cancellation presets seeded.', 'success');
            await refreshPolicies();
        } catch (error) {
            toast(error?.message || 'Failed to seed preset policies.', 'error');
        } finally {
            setSeeding(false);
        }
    };

    const columns = [
        {
            header: 'Policy',
            accessor: 'name',
            render: (p) => (
                <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-100">{p.name}</span>
                        {p.isDefault && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                Default
                            </span>
                        )}
                        {p.isSystem && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-white/5 text-slate-400 border border-white/10">
                                Preset
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-1">{p.summary || p.slug}</p>
                </div>
            )
        },
        {
            header: 'Tier',
            accessor: 'type',
            render: (p) => {
                const badgeClass = TYPE_BADGE_CLASSES[p.type] || TYPE_BADGE_CLASSES.custom;
                return (
                    <span className={`px-2.5 py-1 rounded text-[10px] font-mono uppercase tracking-widest border ${badgeClass}`}>
                        {String(p.type || 'custom').replace('_', ' ')}
                    </span>
                );
            }
        },
        {
            header: 'Refund Slabs',
            render: (p) => {
                if (!p.isRefundable) {
                    return <span className="text-xs font-mono text-rose-400">0% (Non-Refundable)</span>;
                }
                if (!Array.isArray(p.rules) || p.rules.length === 0) {
                    return <span className="text-xs text-slate-500">No slabs configured</span>;
                }
                return (
                    <div className="flex flex-wrap gap-1.5">
                        {p.rules.map((r, idx) => (
                            <span key={idx} className="px-2 py-0.5 rounded bg-black/50 border border-white/10 text-[11px] font-mono text-slate-300">
                                {r.refundPercentage}% @ {formatWindowBadge(r.hoursBeforeStart)}
                            </span>
                        ))}
                    </div>
                );
            }
        },
        {
            header: 'Fee & Tax Rule',
            render: (p) => {
                if (!p.isRefundable) {
                    return <span className="text-[11px] font-mono text-slate-400">Platform Fee Retained</span>;
                }
                return (
                    <div className="space-y-1">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider border ${
                            p.isPlatformFeeRefundable
                                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                                : 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                        }`}>
                            {p.isPlatformFeeRefundable ? 'Platform Fee Refundable' : 'Platform Fee Non-Refundable'}
                        </span>
                        <div className="text-[11px] text-slate-400 font-mono">Base + Proportional GST</div>
                    </div>
                );
            }
        },
        {
            header: 'Status',
            render: (p) => (
                <button
                    type="button"
                    onClick={() => handleToggleActive(p)}
                    className={`px-2.5 py-1 rounded-sm text-[10px] font-mono tracking-widest uppercase transition-all cursor-pointer ${
                        p.isActive
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20'
                    }`}
                >
                    {p.isActive ? 'Active' : 'Inactive'}
                </button>
            )
        },
        {
            header: 'Actions',
            className: 'text-right',
            tdClassName: 'text-right',
            render: (p) => (
                <div className="flex justify-end gap-2">
                    {!p.isDefault && (
                        <button
                            type="button"
                            onClick={() => handleSetDefault(p)}
                            title="Set as default policy"
                            aria-label={`Set ${p.name} as default policy`}
                            className="text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 p-2 rounded-lg border border-transparent hover:border-amber-500/20 transition-colors cursor-pointer"
                        >
                            <Star className="h-4 w-4" />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => openModal(p)}
                        title="Edit policy"
                        aria-label={`Edit ${p.name}`}
                        className="text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 p-2 rounded-lg border border-transparent hover:border-indigo-500/20 transition-colors cursor-pointer"
                    >
                        <Edit3 className="h-4 w-4" />
                    </button>
                    {!p.isSystem && (
                        <button
                            type="button"
                            onClick={() => openDeleteConfirm(p)}
                            title="Delete policy"
                            aria-label={`Delete ${p.name}`}
                            className="text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 p-2 rounded-lg border border-transparent hover:border-rose-500/20 transition-colors cursor-pointer"
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                    )}
                </div>
            )
        }
    ];

    const renderExpandableRow = (policy) => (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-sm">
            <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block">Slug &amp; Sort Order</span>
                        <p className="text-slate-200 font-mono text-xs mt-1">
                            {policy.slug} &bull; Order #{policy.sortOrder ?? 0}
                        </p>
                    </div>
                    <div>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block">Free Cancellation Window</span>
                        <p className="text-slate-200 font-mono text-xs mt-1">
                            {policy.isRefundable ? `${policy.freeCancellationHours ?? 0} hours before start` : 'Non-refundable'}
                        </p>
                    </div>
                </div>
                <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block">GST &amp; Platform Charge Rule</span>
                    <p className="text-slate-200 text-xs mt-1">
                        {policy.isRefundable
                            ? `Refund % applies to Vendor Base + Proportional Item GST. Platform Charge (Service Fee) is ${policy.isPlatformFeeRefundable ? 'refundable' : 'non-refundable on customer cancellation'}.`
                            : 'Non-refundable (0% refund on base, GST, and platform charge unless vendor/weather cancellation).'}
                    </p>
                </div>
                <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block">Description</span>
                    <p className="text-slate-300 text-xs leading-relaxed mt-1">
                        {policy.description || policy.summary || 'No extended description provided.'}
                    </p>
                </div>
                {(policy.createdAt || policy.updatedAt) && (
                    <div className="text-[11px] font-mono text-slate-500 pt-1">
                        {policy.createdAt ? `Created: ${new Date(policy.createdAt).toLocaleString()}` : ''}
                        {policy.updatedAt ? ` • Updated: ${new Date(policy.updatedAt).toLocaleString()}` : ''}
                    </div>
                )}
            </div>

            <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block mb-2">Configured Refund Windows</span>
                {!policy.isRefundable ? (
                    <div className="p-3 rounded-lg bg-rose-500/5 border border-rose-500/20 text-xs text-rose-300">
                        Non-refundable policy: 0% refund on cancellation.
                    </div>
                ) : (policy.rules || []).length === 0 ? (
                    <div className="p-3 rounded-lg bg-white/5 border border-white/10 text-xs text-slate-400">
                        No refund slabs defined.
                    </div>
                ) : (
                    <div className="space-y-2">
                        {policy.rules.map((rule, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-4 px-3 py-2 rounded-lg bg-black/50 border border-white/10 text-xs">
                                <span className="text-slate-300 flex items-center gap-2">
                                    <Clock className="w-3.5 h-3.5 text-indigo-400" />
                                    {rule.label || `${rule.hoursBeforeStart}+ hours before start`}
                                </span>
                                <span className="font-mono text-emerald-400 font-semibold">
                                    {rule.refundPercentage}% refund{rule.deductionFee > 0 ? ` (-₹${rule.deductionFee})` : ''}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );

    const activeCount = policies.filter((p) => p.isActive).length;
    const defaultPolicy = policies.find((p) => p.isDefault);

    return (
        <div className="p-8 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center mb-6 gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">
                        <ShieldAlert className="w-7 h-7 text-indigo-400 opacity-90" />
                        Cancellation Policies
                    </h1>
                    <p className="text-xs font-mono text-slate-500 tracking-widest uppercase mt-1">
                        Vendor Package Cancellation &amp; Refund Matrix
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <search>
                        <input
                            type="search"
                            aria-label="Search cancellation policies"
                            placeholder="Filter policies..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="bg-[#0a0a0c]/80 backdrop-blur-xl px-4 py-2.5 min-h-[44px] border border-white/10 rounded-lg outline-none focus:border-indigo-500/50 text-sm text-slate-200 w-56 sm:w-64 placeholder:text-slate-600"
                        />
                    </search>

                    <button
                        type="button"
                        onClick={handleSeedPresets}
                        disabled={seeding}
                        className="flex items-center gap-2 bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 px-4 py-2.5 min-h-[44px] rounded-lg hover:bg-cyan-500/20 transition-all text-sm font-medium disabled:opacity-50 cursor-pointer"
                    >
                        {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        <span>Seed Presets</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => openModal()}
                        className="flex items-center gap-2 bg-indigo-600/20 text-indigo-300 border border-indigo-500/40 px-4 py-2.5 min-h-[44px] rounded-lg hover:bg-indigo-600/40 hover:text-white transition-all text-sm font-semibold cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Add Cancellation Policy</span>
                    </button>
                </div>
            </div>

            {/* Summary Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <div className="bg-[#0a0a0c]/80 border border-white/10 rounded-xl p-4">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block">Total Policies</span>
                    <span className="text-2xl font-bold text-white mt-1 block">{policies.length}</span>
                </div>
                <div className="bg-[#0a0a0c]/80 border border-white/10 rounded-xl p-4">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block">Active for Vendors</span>
                    <span className="text-2xl font-bold text-emerald-400 mt-1 block">{activeCount}</span>
                </div>
                <div className="bg-[#0a0a0c]/80 border border-white/10 rounded-xl p-4">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 block">Default Package Policy</span>
                    <span className="text-lg font-bold text-amber-300 mt-1 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                        {defaultPolicy ? defaultPolicy.name : 'None Selected'}
                    </span>
                </div>
            </div>

            <div className="mb-6 p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/20 text-xs text-slate-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span>
                    <strong className="text-indigo-300">Refund Calculation Rule:</strong> Policy refund percentages apply to{' '}
                    <strong className="text-white">Vendor Base + Proportional Item GST</strong>. Platform Charge (Service Fee) is retained unless marked refundable or cancelled by vendor/weather.
                </span>
                <span className="font-mono text-[11px] text-slate-400 shrink-0">Vendors select per item</span>
            </div>

            {/* Table */}
            <CyberTable
                data={policies}
                columns={columns}
                itemsPerPage={10}
                searchTerm={searchQuery}
                searchKeys={['name', 'slug', 'type', 'summary']}
                emptyText="No cancellation policies configured yet. Add one or click Seed Presets."
                exportFilename="cancellation_policies"
                renderExpandableRow={renderExpandableRow}
            />

            {/* Create / Edit Modal (<dialog>) */}
            <dialog
                ref={formDialogRef}
                closedby="any"
                aria-labelledby={modalTitleId}
                onClose={handleFormDialogClose}
                className="m-auto w-[calc(100%-2rem)] max-w-2xl max-h-[90vh] bg-[#0a0a0c] border border-white/10 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.9)] text-slate-200 p-0 overflow-hidden backdrop:bg-black/80 backdrop:backdrop-blur-md"
            >
                <div className="flex flex-col max-h-[90vh]">
                    <div className="p-5 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
                        <h1 id={modalTitleId} className="text-sm font-mono text-indigo-400 uppercase tracking-widest font-bold">
                            {editingPolicy ? `Edit Cancellation Policy: ${editingPolicy.name}` : 'Create Cancellation Policy'}
                        </h1>
                        <button
                            type="button"
                            onClick={closeModal}
                            aria-label="Close cancellation policy dialog"
                            className="text-slate-400 hover:text-rose-400 p-2 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        noValidate
                        aria-labelledby={modalTitleId}
                        className="p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar"
                    >
                        {/* Policy Name */}
                        <div className="space-y-1.5">
                            <label htmlFor={nameId} className="block text-xs font-mono text-slate-300 uppercase tracking-wider">
                                Policy Name <span aria-hidden="true" className="text-rose-400">*</span>
                            </label>
                            <span id={nameHintId} className="block text-xs text-slate-500">
                                Shown to vendors when creating package items and to travellers at checkout.
                            </span>
                            <input
                                ref={nameInputRef}
                                id={nameId}
                                name="name"
                                type="text"
                                required
                                minLength={2}
                                autoFocus
                                value={formData.name}
                                onChange={(e) => updateFormField('name', e.target.value)}
                                onBlur={() => handleFieldBlur('name')}
                                aria-invalid={touchedFields.name && fieldErrors.name ? 'true' : 'false'}
                                aria-describedby={touchedFields.name && fieldErrors.name ? `${nameHintId} ${nameErrorId}` : nameHintId}
                                placeholder="e.g., Super Flexible 24h"
                                className="w-full min-h-[48px] bg-black/50 px-4 py-2.5 border border-white/10 rounded-lg text-base text-slate-100 outline-none focus:border-indigo-500 transition-colors"
                            />
                            {touchedFields.name && fieldErrors.name && (
                                <p id={nameErrorId} className="text-xs text-rose-400 flex items-center gap-1.5 mt-1">
                                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span>{fieldErrors.name}</span>
                                </p>
                            )}
                        </div>

                        {/* Optional Custom Slug */}
                        <div className="space-y-1.5">
                            <label htmlFor={slugId} className="block text-xs font-mono text-slate-300 uppercase tracking-wider">
                                Custom Slug (Optional)
                            </label>
                            <span id={slugHintId} className="block text-xs text-slate-500">
                                Auto-generated from Policy Name if left blank.
                            </span>
                            <input
                                id={slugId}
                                name="slug"
                                type="text"
                                autoCorrect="off"
                                autoCapitalize="none"
                                spellCheck={false}
                                value={formData.slug}
                                onChange={(e) => updateFormField('slug', e.target.value)}
                                aria-describedby={slugHintId}
                                placeholder="e.g., super-flexible-24h"
                                className="w-full min-h-[48px] bg-black/50 px-4 py-2.5 border border-white/10 rounded-lg text-base font-mono text-slate-200 outline-none focus:border-indigo-500 transition-colors"
                            />
                        </div>

                        {/* Policy Tier Selection (5 exclusive options -> radio fieldset) */}
                        <fieldset className="space-y-2.5">
                            <legend className="text-xs font-mono text-slate-300 uppercase tracking-wider mb-1">
                                Policy Tier
                            </legend>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {POLICY_TYPES.map((option) => {
                                    const radioId = `${uid}-type-${option.value}`;
                                    const checked = formData.type === option.value;
                                    return (
                                        <div
                                            key={option.value}
                                            className={`flex items-start gap-3 p-3 rounded-xl border transition-colors ${
                                                checked
                                                    ? 'bg-indigo-500/15 border-indigo-500/50 text-white'
                                                    : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/20'
                                            }`}
                                        >
                                            <input
                                                id={radioId}
                                                name="type"
                                                type="radio"
                                                value={option.value}
                                                checked={checked}
                                                onChange={(e) => updateFormField('type', e.target.value)}
                                                className="mt-1 accent-indigo-500 w-4 h-4 shrink-0 cursor-pointer"
                                            />
                                            <label htmlFor={radioId} className="flex-1 cursor-pointer">
                                                <span className="block text-sm font-semibold">{option.label}</span>
                                                <span className="block text-xs text-slate-400">{option.hint}</span>
                                            </label>
                                        </div>
                                    );
                                })}
                            </div>
                        </fieldset>

                        {/* Summary & Description */}
                        <div className="space-y-1.5">
                            <label htmlFor={summaryId} className="block text-xs font-mono text-slate-300 uppercase tracking-wider">
                                Short Summary
                            </label>
                            <input
                                ref={summaryInputRef}
                                id={summaryId}
                                name="summary"
                                type="text"
                                maxLength={300}
                                value={formData.summary}
                                onChange={(e) => updateFormField('summary', e.target.value)}
                                onBlur={() => handleFieldBlur('summary')}
                                aria-invalid={touchedFields.summary && fieldErrors.summary ? 'true' : 'false'}
                                aria-describedby={touchedFields.summary && fieldErrors.summary ? summaryErrorId : undefined}
                                placeholder="e.g., Full refund up to 48 hours before check-in."
                                className="w-full min-h-[48px] bg-black/50 px-4 py-2.5 border border-white/10 rounded-lg text-base text-slate-100 outline-none focus:border-indigo-500 transition-colors"
                            />
                            {touchedFields.summary && fieldErrors.summary && (
                                <p id={summaryErrorId} className="text-xs text-rose-400 flex items-center gap-1.5 mt-1">
                                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span>{fieldErrors.summary}</span>
                                </p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor={descriptionId} className="block text-xs font-mono text-slate-300 uppercase tracking-wider">
                                Detailed Policy Terms
                            </label>
                            <textarea
                                id={descriptionId}
                                name="description"
                                rows={3}
                                maxLength={2000}
                                value={formData.description}
                                onChange={(e) => updateFormField('description', e.target.value)}
                                placeholder="Explain weather exceptions, cut-off timings, or processing fees..."
                                className="w-full bg-black/50 px-4 py-3 border border-white/10 rounded-lg text-base text-slate-100 outline-none focus:border-indigo-500 transition-colors"
                            />
                        </div>

                        {/* Refundable Toggle & Free Cancellation Hours */}
                        <div className="space-y-4 p-4 rounded-xl bg-white/[0.02] border border-white/10">
                            <div className="flex items-center gap-3">
                                <input
                                    id={`${uid}-refundable`}
                                    name="isRefundable"
                                    type="checkbox"
                                    checked={Boolean(formData.isRefundable)}
                                    onChange={(e) => updateFormField('isRefundable', e.target.checked)}
                                    className="w-4 h-4 accent-indigo-500 cursor-pointer"
                                />
                                <label htmlFor={`${uid}-refundable`} className="text-sm font-medium text-slate-200 cursor-pointer">
                                    This policy allows partial or full refunds
                                </label>
                            </div>

                            {formData.isRefundable && (
                                <>
                                    <div className="flex items-center gap-3">
                                        <input
                                            id={`${uid}-platform-fee`}
                                            name="isPlatformFeeRefundable"
                                            type="checkbox"
                                            checked={Boolean(formData.isPlatformFeeRefundable)}
                                            onChange={(e) => updateFormField('isPlatformFeeRefundable', e.target.checked)}
                                            className="w-4 h-4 accent-indigo-500 cursor-pointer"
                                        />
                                        <label htmlFor={`${uid}-platform-fee`} className="text-sm text-slate-300 cursor-pointer">
                                            Also refund Platform Charge (Service Fee) on customer-initiated cancellation
                                        </label>
                                    </div>
                                    <div className="space-y-1.5">
                                    <label htmlFor={freeHoursId} className="block text-xs font-mono text-slate-300 uppercase tracking-wider">
                                        Free Cancellation Window (Hours Before Start)
                                    </label>
                                    <input
                                        ref={freeHoursInputRef}
                                        id={freeHoursId}
                                        name="freeCancellationHours"
                                        type="number"
                                        min={0}
                                        value={formData.freeCancellationHours}
                                        onChange={(e) => updateFormField('freeCancellationHours', e.target.value)}
                                        onBlur={() => handleFieldBlur('freeCancellationHours')}
                                        aria-invalid={touchedFields.freeCancellationHours && fieldErrors.freeCancellationHours ? 'true' : 'false'}
                                        aria-describedby={touchedFields.freeCancellationHours && fieldErrors.freeCancellationHours ? freeHoursErrorId : undefined}
                                        className="w-full min-h-[48px] bg-black/50 px-4 py-2.5 border border-white/10 rounded-lg text-base text-slate-100 outline-none focus:border-indigo-500 transition-colors"
                                    />
                                    {touchedFields.freeCancellationHours && fieldErrors.freeCancellationHours && (
                                        <p id={freeHoursErrorId} className="text-xs text-rose-400 flex items-center gap-1.5 mt-1">
                                            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                            <span>{fieldErrors.freeCancellationHours}</span>
                                        </p>
                                    )}
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Tiered Refund Rules Builder */}
                        {formData.isRefundable && (
                            <fieldset className="space-y-3 p-4 rounded-xl bg-white/[0.02] border border-white/10" aria-describedby={touchedFields.rules && fieldErrors.rules ? rulesErrorId : undefined}>
                                <legend className="text-xs font-mono text-indigo-300 uppercase tracking-wider px-1">
                                    Refund Slabs (Evaluated by Hours Before Start)
                                </legend>

                                <div className="flex items-center justify-between gap-3">
                                    <p className="text-xs text-slate-400">
                                        Define refund percentages for each notice window (sorted automatically on save).
                                    </p>
                                    <button
                                        type="button"
                                        onClick={handleAddRule}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/25 text-xs font-mono uppercase tracking-wider cursor-pointer shrink-0"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        Add Slab
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {formData.rules.map((rule, index) => (
                                        <div key={index} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-lg bg-black/50 border border-white/10 items-end">
                                            <div className="sm:col-span-2 space-y-1">
                                                <label htmlFor={`${uid}-rule-h-${index}`} className="block text-[11px] font-mono text-slate-400">
                                                    Hours &gt;=
                                                </label>
                                                <input
                                                    id={`${uid}-rule-h-${index}`}
                                                    type="number"
                                                    min={0}
                                                    value={rule.hoursBeforeStart}
                                                    onChange={(e) => handleRuleChange(index, 'hoursBeforeStart', e.target.value)}
                                                    className="w-full min-h-[44px] bg-black/60 px-3 py-2 border border-white/10 rounded-lg text-sm text-slate-100 outline-none focus:border-indigo-500"
                                                />
                                            </div>
                                            <div className="sm:col-span-2 space-y-1">
                                                <label htmlFor={`${uid}-rule-pct-${index}`} className="block text-[11px] font-mono text-slate-400">
                                                    Refund %
                                                </label>
                                                <input
                                                    id={`${uid}-rule-pct-${index}`}
                                                    type="number"
                                                    min={0}
                                                    max={100}
                                                    value={rule.refundPercentage}
                                                    onChange={(e) => handleRuleChange(index, 'refundPercentage', e.target.value)}
                                                    className="w-full min-h-[44px] bg-black/60 px-3 py-2 border border-white/10 rounded-lg text-sm text-slate-100 outline-none focus:border-indigo-500"
                                                />
                                            </div>
                                            <div className="sm:col-span-3 space-y-1">
                                                <label htmlFor={`${uid}-rule-fee-${index}`} className="block text-[11px] font-mono text-slate-400">
                                                    Flat Fee (₹)
                                                </label>
                                                <input
                                                    id={`${uid}-rule-fee-${index}`}
                                                    type="number"
                                                    min={0}
                                                    value={rule.deductionFee ?? 0}
                                                    onChange={(e) => handleRuleChange(index, 'deductionFee', e.target.value)}
                                                    className="w-full min-h-[44px] bg-black/60 px-3 py-2 border border-white/10 rounded-lg text-sm text-slate-100 outline-none focus:border-indigo-500"
                                                />
                                            </div>
                                            <div className="sm:col-span-4 space-y-1">
                                                <label htmlFor={`${uid}-rule-lbl-${index}`} className="block text-[11px] font-mono text-slate-400">
                                                    Window Label
                                                </label>
                                                <input
                                                    id={`${uid}-rule-lbl-${index}`}
                                                    type="text"
                                                    value={rule.label}
                                                    onChange={(e) => handleRuleChange(index, 'label', e.target.value)}
                                                    placeholder="e.g., 7+ days prior"
                                                    className="w-full min-h-[44px] bg-black/60 px-3 py-2 border border-white/10 rounded-lg text-sm text-slate-100 outline-none focus:border-indigo-500"
                                                />
                                            </div>
                                            <div className="sm:col-span-1 flex justify-end">
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveRule(index)}
                                                    aria-label={`Remove slab ${index + 1}`}
                                                    className="p-2.5 min-h-[44px] text-rose-400 hover:bg-rose-500/15 rounded-lg transition-colors cursor-pointer"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {touchedFields.rules && fieldErrors.rules && (
                                    <p id={rulesErrorId} className="text-xs text-rose-400 flex items-center gap-1.5">
                                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                        <span>{fieldErrors.rules}</span>
                                    </p>
                                )}
                            </fieldset>
                        )}

                        {/* Ordering & Status Controls */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center pt-2 border-t border-white/10">
                            <div className="space-y-1">
                                <label htmlFor={sortOrderId} className="block text-xs font-mono text-slate-400 uppercase tracking-wider">
                                    Sort Order
                                </label>
                                <input
                                    id={sortOrderId}
                                    name="sortOrder"
                                    type="number"
                                    min={0}
                                    value={formData.sortOrder}
                                    onChange={(e) => updateFormField('sortOrder', e.target.value)}
                                    className="w-full min-h-[44px] bg-black/50 px-3 py-2 border border-white/10 rounded-lg text-sm text-slate-100 outline-none focus:border-indigo-500"
                                />
                            </div>

                            <div className="flex items-center gap-2.5 pt-4">
                                <input
                                    id={`${uid}-default`}
                                    name="isDefault"
                                    type="checkbox"
                                    checked={Boolean(formData.isDefault)}
                                    onChange={(e) => updateFormField('isDefault', e.target.checked)}
                                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                                />
                                <label htmlFor={`${uid}-default`} className="text-sm text-slate-200 cursor-pointer">
                                    Default Policy
                                </label>
                            </div>

                            <div className="flex items-center gap-2.5 pt-4">
                                <input
                                    id={`${uid}-active`}
                                    name="isActive"
                                    type="checkbox"
                                    checked={Boolean(formData.isActive)}
                                    onChange={(e) => updateFormField('isActive', e.target.checked)}
                                    className="w-4 h-4 accent-emerald-500 cursor-pointer"
                                />
                                <label htmlFor={`${uid}-active`} className="text-sm text-slate-200 cursor-pointer">
                                    Active for Vendors
                                </label>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="pt-4 flex gap-3 border-t border-white/10">
                            <button
                                type="button"
                                onClick={closeModal}
                                className="flex-1 min-h-[48px] px-4 py-2.5 bg-white/5 border border-white/10 text-slate-300 font-mono text-xs uppercase tracking-wider rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600/25 text-indigo-100 border border-indigo-500/40 hover:bg-indigo-600/45 font-mono text-xs uppercase tracking-wider rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                                {editingPolicy ? 'Save Changes' : 'Create Policy'}
                            </button>
                        </div>
                    </form>
                </div>
            </dialog>

            {/* Delete Confirmation Modal (<dialog>) */}
            <dialog
                ref={deleteDialogRef}
                closedby="any"
                aria-labelledby={deleteTitleId}
                onClose={handleDeleteDialogClose}
                className="m-auto w-[calc(100%-2rem)] max-w-md bg-[#0a0a0c] border border-white/10 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.9)] text-slate-200 p-6 backdrop:bg-black/80 backdrop:backdrop-blur-md"
            >
                <div className="space-y-4">
                    <h1 id={deleteTitleId} className="text-base font-bold text-white">
                        Delete Cancellation Policy?
                    </h1>
                    <p className="text-sm text-slate-400 leading-relaxed">
                        {pendingDelete
                            ? `This will remove "${pendingDelete.name}" from vendor package creation options. Existing packages referencing it will retain their snapshot.`
                            : 'Confirm deleting this cancellation policy.'}
                    </p>
                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            autoFocus
                            onClick={closeDeleteConfirm}
                            className="flex-1 min-h-[44px] px-4 py-2 bg-white/5 border border-white/10 text-slate-200 text-xs font-mono uppercase tracking-wider rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleConfirmDelete}
                            disabled={deleting}
                            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-rose-600/25 border border-rose-500/40 text-rose-200 text-xs font-mono uppercase tracking-wider rounded-lg hover:bg-rose-600/40 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            Delete Policy
                        </button>
                    </div>
                </div>
            </dialog>
        </div>
    );
}
