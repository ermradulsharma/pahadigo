'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { VendorHeader, StatusBadge } from '@/components/admin/VendorUIFragments.js';
import PackageCard from '@/components/admin/PackageCard.js';
import api from '@/core/Api/index.js';
import { Layers, Mountain, Home, Car, Tent, Map, Zap, Bike, Building, Waves, Milestone, Luggage, FileText, Search, X, Check, X as XIcon, Clock, AlertCircle } from 'lucide-react';
import Image from 'next/image';
import { useToast } from '@/components/ui/ToastContext.js';

export const VERIFICATION_STATUS = {
    PENDING: 'pending',
    VERIFIED: 'verified',
    REJECTED: 'rejected'
};

export default function PackageTab({ vendor, packages, setPackages, id, activeTab, setActiveTab, onRefresh }) {
    const router = useRouter();
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [viewingDocs, setViewingDocs] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const [rejectDocModal, setRejectDocModal] = useState({ open: false, doc: null, reason: '' });
    const toast = useToast();

    const vendorProfile = vendor?.vendorProfile || vendor;
    const vendorCategories = vendorProfile?.category || [];
    const vendorPackages = vendor?.VendorPackage || {};

    const getCategoryBucket = (slug) => {
        const mapping = {
            'trekking': 'trekking',
            'homestay': 'homestay',
            'hotel': 'hotel',
            'camping': 'camping',
            'rafting': 'rafting',
            'bungee-jumping': 'bungeeJumping',
            'taxi-rental': 'vehicleRental',
            'bike-scooter-rental': 'vehicleRental', // Both might point here
            'chardham-tour': 'chardhamTour',
            'custom-trip': 'customTrip',
            'skiing': 'skiing',
            'paragliding': 'paragliding',
            'tour-package': 'tourPackage'
        };
        return mapping[slug] || slug;
    };

    const getCategoryIcon = (slug) => {
        const icons = {
            'trekking': Mountain,
            'homestay': Home,
            'hotel': Building,
            'taxi-rental': Car,
            'bike-scooter-rental': Bike,
            'camping': Tent,
            'rafting': Waves,
            'bungee-jumping': Zap,
            'chardham-tour': Milestone,
            'custom-trip': Luggage,
            'tour-package': Map,
        };
        const Icon = icons[slug] || Layers;
        return <Icon className="w-6 h-6" />;
    };

    const handleDocsClick = (cat) => {
        const categoryDocs = (vendor?.vendorDocuments || []).filter(doc => doc.category_slug === cat.slug);
        setViewingDocs({
            categorySlug: cat.slug,
            categoryName: cat.name,
            docs: categoryDocs
        });
    };

    const updateDocumentStatus = async (doc, newStatus, customReason = null) => {
        if (newStatus === VERIFICATION_STATUS.REJECTED && !customReason) {
            setRejectDocModal({ open: true, doc, reason: '' });
            return;
        }
        const reason = newStatus === VERIFICATION_STATUS.REJECTED ? customReason.trim() : null;

        // Optimistic UI update
        if (viewingDocs) {
            const updatedDocs = viewingDocs.docs.map(d =>
                d._id === doc._id ? { ...d, status: newStatus, rejection_reason: reason } : d
            );
            setViewingDocs({ ...viewingDocs, docs: updatedDocs });
        }

        try {
            await api.admin.compliance.verifyCategoryDoc({
                documentId: doc._id,
                userId: doc.user_id,
                vendorId: doc.vendor_id,
                status: newStatus,
                reason: reason
            });
            toast(`Document ${newStatus} successfully.`, "success");
            if (onRefresh) onRefresh();
        } catch (error) {
            toast("Network Error: Failed to update document status.", "error");
            handleDocsClick({ slug: viewingDocs.categorySlug, name: viewingDocs.categoryName });
        }
    };

    const handlePackageToggleStatus = async (pkg, newActive) => {
        try {
            const catBucket = getCategoryBucket(selectedCategory);
            await api.admin.packages.updateStatus(pkg._id, {
                vendorId: vendorProfile._id,
                userId: vendorProfile.user,
                serviceId: pkg._id,
                status: newActive,
                serviceType: catBucket
            });
            if (onRefresh) onRefresh();
            toast("Package status updated.", "success");
        } catch (err) {
            toast("Failed to toggle status: " + (err.message || ""), "error");
        }
    };

    return (
        <div className="min-h-screen bg-transparent pb-20 relative text-left">
            <VendorHeader vendor={vendor} onBack={() => selectedCategory ? setSelectedCategory(null) : router.back()} id={id} activeTab={activeTab} setActiveTab={setActiveTab} />

            <main className="max-w-[1600px] mx-auto px-4 sm:px-8 py-8 relative z-10">
                {!selectedCategory ? (
                    vendorCategories.length === 0 ? (
                        <div className="bg-[#111116] border border-white/10 rounded-xl p-12 text-center">
                            <Layers className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                            <h3 className="text-base font-bold font-mono text-white uppercase tracking-wider">No Categories Assigned</h3>
                            <p className="text-xs font-mono text-slate-500 mt-2 max-w-md mx-auto">
                                This vendor has not selected any service categories or listed packages yet.
                            </p>
                        </div>
                    ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {vendorCategories.map((cat) => (
                            <div key={cat.slug} className="group bg-[#111116] p-8 rounded-xl border border-white/10 shadow-[0_0_20px_rgba(0,0,0,0.5)] hover:border-indigo-500/50 transition-all text-left relative overflow-hidden">
                                <div className="relative z-10">
                                    <div className='flex justify-between items-start mb-6'>
                                        <div className="w-12 h-12 bg-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-400 border border-indigo-500/30">{getCategoryIcon(cat.slug)}</div>
                                        <div className="flex gap-2">
                                            <button type="button" onClick={() => handleDocsClick(cat)} className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[9px] font-mono font-bold hover:bg-indigo-500/20 transition-all cursor-pointer uppercase">DOCS</button>
                                            <button type="button" onClick={() => setSelectedCategory(cat.slug)} className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[9px] font-mono font-bold hover:bg-cyan-500/20 transition-all cursor-pointer uppercase">PACKAGES</button>
                                        </div>
                                    </div>
                                    <h3 className="text-lg font-bold font-mono text-cyan-50 mb-1 uppercase tracking-tight group-hover:text-indigo-400 transition-colors">{cat.name}</h3>
                                    <p className="text-slate-500 text-[10px] font-mono font-bold uppercase tracking-widest">
                                        {(vendorPackages[getCategoryBucket(cat.slug)] || []).length} Packages
                                    </p>
                                </div>
                                <div className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-indigo-500/40 to-transparent group-hover:via-cyan-400 transition-all"></div>
                            </div>
                        ))}
                    </div>
                    )
                ) : (
                    <div className="space-y-8">
                        <div className="flex items-center gap-4">
                            <button type="button" onClick={() => setSelectedCategory(null)} className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-400 border border-white/10 rounded-lg text-[10px] font-mono font-bold uppercase tracking-widest transition-all cursor-pointer">Back to Categories</button>
                            <div className="h-4 w-[1px] bg-white/10"></div>
                            <h2 className="text-sm font-bold font-mono text-cyan-400 uppercase tracking-widest">Category: {selectedCategory.replace(/-/g, ' ')}</h2>
                        </div>
                        {(vendorPackages[getCategoryBucket(selectedCategory)] || []).length === 0 ? (
                            <div className="bg-[#111116] border border-white/10 rounded-xl p-12 text-center">
                                <Layers className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                                <h3 className="text-sm font-bold font-mono text-white uppercase tracking-wider">No Packages in Category</h3>
                                <p className="text-xs font-mono text-slate-500 mt-1">This vendor has not created any listings in this category yet.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {(vendorPackages[getCategoryBucket(selectedCategory)] || []).map((pkg) => (
                                    <PackageCard key={pkg._id} pkg={pkg} category={selectedCategory.replace(/-/g, ' ')} inspectHref={`/admin/packages/item/${pkg._id}`} onToggleStatus={handlePackageToggleStatus} />
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* Admin Verification Modal with Mandatory Rejection Reason */}
            {viewingDocs && (
                <div id="docs-modal" tabIndex="-1" role="dialog" aria-modal="true" className="fixed inset-0 z-[100] flex justify-center items-center backdrop-blur-sm bg-black/60 p-4 md:pl-64 overflow-hidden animate-in fade-in duration-200">
                    <div className="relative w-full max-w-5xl max-h-[95vh] animate-in zoom-in-95 duration-200">
                        <div className="relative bg-[#0a0a0f] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
                            <div className="flex items-center justify-between border-b border-white/10 p-5 bg-white/[0.02]">
                                <h3 className="text-lg font-bold text-white flex items-center gap-3 font-mono uppercase tracking-[0.2em]"><FileText className="w-5 h-5 text-cyan-400" /> {viewingDocs.categoryName} <span className='text-slate-500'>/</span> Verification</h3>
                                <button onClick={() => setViewingDocs(null)} type="button" className="text-slate-500 hover:text-white transition-all bg-white/5 p-2 rounded-lg"><X size={20} /></button>
                            </div>
                            <div className="p-6 md:p-8 overflow-y-auto max-h-[75vh]">
                                {viewingDocs.docs && viewingDocs.docs.length > 0 ? (
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                        {viewingDocs.docs.map((doc, idx) => (
                                            <div key={idx} className="bg-black/20 border border-white/5 rounded-2xl overflow-hidden flex flex-col group hover:border-white/10 transition-all">
                                                <div className="p-4 border-b border-white/5 flex items-center justify-between">
                                                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">{doc.document_slug.replace(/-/g, ' ')}</span>
                                                    <StatusBadge status={doc.status} />
                                                </div>
                                                <div className="relative h-48 w-full bg-black cursor-zoom-in" onClick={() => setPreviewImage(doc.url)}>
                                                    <Image src={doc.url} alt="doc" fill priority={idx < 2} loading={idx < 2 ? 'eager' : 'lazy'} sizes="(max-width: 1024px) 100vw, 500px" className="object-cover opacity-70 group-hover:opacity-100 transition-all" />
                                                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40"><Search size={24} className="text-white" /></div>
                                                </div>
                                                <div className="p-4 bg-white/[0.02] flex flex-col gap-3 border-t border-white/5">
                                                    <div className='flex items-center gap-2 justify-center'>
                                                        <span className="text-[9px] font-mono font-bold text-slate-600 uppercase mr-auto hidden sm:block">Control:</span>
                                                        <button onClick={() => updateDocumentStatus(doc, VERIFICATION_STATUS.VERIFIED)} className={`px-3 py-1 rounded-full text-[9px] font-mono font-bold uppercase transition-all flex items-center gap-1.5 ${doc.status === VERIFICATION_STATUS.VERIFIED ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'text-slate-500 border border-white/10 hover:bg-green-500/10 hover:text-green-400'}`}><Check size={10} /> {VERIFICATION_STATUS.VERIFIED}</button>
                                                        <button onClick={() => updateDocumentStatus(doc, VERIFICATION_STATUS.PENDING)} className={`px-3 py-1 rounded-full text-[9px] font-mono font-bold uppercase transition-all flex items-center gap-1.5 ${doc.status === VERIFICATION_STATUS.PENDING ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-slate-500 border border-white/10 hover:bg-amber-500/10 hover:text-amber-400'}`}><Clock size={10} /> {VERIFICATION_STATUS.PENDING}</button>
                                                        <button onClick={() => updateDocumentStatus(doc, VERIFICATION_STATUS.REJECTED)} className={`px-3 py-1 rounded-full text-[9px] font-mono font-bold uppercase transition-all flex items-center gap-1.5 ${doc.status === VERIFICATION_STATUS.REJECTED ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'text-slate-500 border border-white/10 hover:bg-rose-500/10 hover:text-rose-400'}`}><XIcon size={10} /> {VERIFICATION_STATUS.REJECTED}</button>
                                                    </div>
                                                    {doc.status === VERIFICATION_STATUS.REJECTED && doc.rejection_reason && (
                                                        <div className="px-3 py-2 bg-rose-500/5 border border-rose-500/10 rounded-lg flex items-start gap-2">
                                                            <AlertCircle size={12} className="text-rose-400 mt-0.5" />
                                                            <p className="text-[10px] text-rose-400/80 font-mono italic">Reason: {doc.rejection_reason}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-20 border border-dashed border-white/10 rounded-2xl bg-white/[0.01]">
                                        <Search className="w-12 h-12 text-slate-800 mx-auto mb-4 opacity-40" />
                                        <p className="text-xs font-mono text-slate-500 uppercase tracking-widest">No Sector Compliance Found</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Preview Overlay */}
            {previewImage && (
                <div onClick={() => setPreviewImage(null)} className="fixed inset-0 z-[1000] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-4 sm:p-12 cursor-zoom-out animate-in fade-in duration-300">
                    <div className="relative w-full h-full flex flex-col items-center justify-center max-w-5xl">
                        <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-[0_0_100px_rgba(34,211,238,0.2)] border border-white/10 bg-[#0a0a0f]">
                            <Image src={previewImage} alt="Document Review" fill sizes="100vw" className="object-contain" priority loading="eager" />
                        </div>
                        <button type="button" onClick={() => setPreviewImage(null)} className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white p-2 rounded-full border border-white/10 backdrop-blur-md cursor-pointer">
                            <X size={20} />
                        </button>
                    </div>
                </div>
            )}

            {/* Document Rejection Modal */}
            {rejectDocModal.open && (
                <div
                    className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
                    onClick={() => setRejectDocModal({ open: false, doc: null, reason: '' })}
                >
                    <div
                        className="bg-[#111116] border border-white/10 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-mono font-bold text-white uppercase tracking-wider">Reject Category Document</h3>
                            <button
                                type="button"
                                onClick={() => setRejectDocModal({ open: false, doc: null, reason: '' })}
                                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div>
                            <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2">
                                Rejection Reason (Required)
                            </label>
                            <textarea
                                rows={3}
                                value={rejectDocModal.reason}
                                onChange={(e) => setRejectDocModal((prev) => ({ ...prev, reason: e.target.value }))}
                                placeholder="e.g. Document is expired or unreadable..."
                                className="w-full bg-black/50 border border-white/10 rounded-lg px-3.5 py-2.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-rose-500/60"
                            />
                        </div>
                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setRejectDocModal({ open: false, doc: null, reason: '' })}
                                className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg text-xs font-mono cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={!rejectDocModal.reason.trim()}
                                onClick={() => {
                                    const targetDoc = rejectDocModal.doc;
                                    const reason = rejectDocModal.reason.trim();
                                    setRejectDocModal({ open: false, doc: null, reason: '' });
                                    if (targetDoc) updateDocumentStatus(targetDoc, VERIFICATION_STATUS.REJECTED, reason);
                                }}
                                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-bold cursor-pointer"
                            >
                                Confirm Rejection
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
