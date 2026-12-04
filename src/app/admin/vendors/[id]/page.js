'use client';
import { useEffect, useState, use, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/core/Api/index.js';
import Image from 'next/image';
import {
    DetailItem,
    Badge,
    SidebarCard,
    UnifiedStatusMenu,
    ProgressItem,
    DocumentSection,
    MainPanelCard,
    VendorHeader
} from '@/components/admin/VendorUIFragments.js';
import { useToast } from '@/components/ui/ToastContext.js';
import {
    AlertTriangle,
    ShieldCheck,
    UserCheck,
    Zap,
    Award,
    CheckCircle2,
    XCircle,
    FileCheck,
    RefreshCw,
    X
} from 'lucide-react';
import Loading from '@/components/admin/Loading.js';
import PersonalTab from './tabs/PersonalTab.js';
import BusinessTab from './tabs/BusinessTab.js';
import PackageTab from './tabs/PackageTab.js';
import BookingsTab from './tabs/BookingsTab.js';
import PayoutsTab from './tabs/PayoutsTab.js';
import ReviewsTab from './tabs/ReviewsTab.js';
import DocumentsTab from './tabs/DocumentsTab.js';

export default function VendorDetailsPage({ params }) {
    const resolvedParams = use(params);
    const { id } = resolvedParams;

    const router = useRouter();
    const [activeTab, setActiveTab] = useState('overview');
    const [vendor, setVendor] = useState(null);
    const [packages, setPackages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState(null);
    const [verifying, setVerifying] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const [showStatusMenu, setShowStatusMenu] = useState(false);
    const [showProfileStatusMenu, setShowProfileStatusMenu] = useState(false);

    // Custom approval/rejection modal state
    const [approvalModal, setApprovalModal] = useState({
        open: false,
        status: null, // 'verified' | 'rejected'
        reason: '',
        submitting: false
    });

    const toast = useToast();

    const triggerRefresh = useCallback(() => {
        setRefreshKey((old) => old + 1);
    }, []);

    useEffect(() => {
        let isMounted = true;
        const fetchVendor = async () => {
            setFetchError(null);
            try {
                const data = await api.admin.vendors.getById(id);
                if (!isMounted) return;
                setVendor(data?.data || null);
            } catch (e) {
                if (isMounted) {
                    const msg = e?.message || 'Failed to load vendor details';
                    setFetchError(msg);
                    toast(msg, 'error');
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        fetchVendor();
        return () => {
            isMounted = false;
        };
    }, [id, refreshKey, toast]);

    const verifyDocument = async (field, status, reason = '', index = null) => {
        try {
            await api.admin.compliance.verifyDocument({
                vendorId: id,
                documentField: field,
                status,
                reason: reason || '',
                index
            });
            triggerRefresh();
            setVerifying(null);
            toast(`Document ${status === 'rejected' ? 'rejected' : 'verified'} successfully.`, 'success');
        } catch (e) {
            toast(e.message || 'An error occurred during verification', 'error');
        }
    };

    const triggerOCR = async (field, index = null) => {
        try {
            setVerifying(`${field}-${index !== null ? index : '0'}`);
            const data = await api.admin.compliance.triggerOCR({ vendorId: id, documentField: field, index });
            if (data?.data?.queued) {
                toast('OCR verification queued. Status will update once processing completes.', 'success');
            } else {
                toast(
                    `OCR Success!\nName: ${data.data?.identity?.name || 'N/A'}\nID: ${data.data?.identity?.idNumber || 'N/A'}`,
                    'success'
                );
            }
            triggerRefresh();
        } catch (e) {
            toast('OCR Failed: ' + (e.message || 'Unknown error'), 'error');
        } finally {
            setVerifying(null);
        }
    };

    const handleGlobalApprovalSubmit = async () => {
        if (!approvalModal.status) return;
        if (approvalModal.status === 'rejected' && !approvalModal.reason.trim()) {
            toast('Please enter a rejection reason.', 'error');
            return;
        }
        setApprovalModal((prev) => ({ ...prev, submitting: true }));
        try {
            await api.admin.vendors.globalApprove({
                vendorId: id,
                status: approvalModal.status,
                reason: approvalModal.reason.trim() || undefined
            });
            setApprovalModal({ open: false, status: null, reason: '', submitting: false });
            triggerRefresh();
            toast(
                approvalModal.status === 'verified' ? 'Vendor approved successfully.' : 'Vendor profile rejected.',
                'success'
            );
        } catch (e) {
            toast(e.message || 'Failed to update vendor approval status', 'error');
            setApprovalModal((prev) => ({ ...prev, submitting: false }));
        }
    };

    const toggleVerification = async (field, forceValue = null) => {
        if (!vendor) return;
        const profileOnlyFields = ['isApproved', 'isOperating', 'profileStatus'];
        if (profileOnlyFields.includes(field) && !vendor.vendorProfile?._id) {
            toast('Vendor has not created a business profile yet.', 'error');
            return;
        }

        try {
            let currentValue;
            if (field === 'profileStatus') {
                currentValue = vendor.vendorProfile?.status;
            } else {
                currentValue = vendor[field] !== undefined ? vendor[field] : vendor.vendorProfile?.[field];
            }

            const value = forceValue !== null ? forceValue : !currentValue;
            await api.admin.vendors.update(id, { [field]: value });
            triggerRefresh();
            toast('Vendor status updated.', 'success');
        } catch (e) {
            toast(e.message || 'An error occurred during update', 'error');
        }
    };

    const calculateKYCProgress = () => {
        const docs = vendor?.vendorProfile?.documents || vendor?.documents;
        if (!docs) return 0;
        const mandatory = ['aadharCard', 'panCard', 'businessRegistration', 'gstRegistration'];
        const uploaded = mandatory.filter((key) => {
            const doc = docs[key];
            if (Array.isArray(doc)) return doc.length > 0 && doc.some((d) => d?.url);
            return doc && doc.url;
        });
        return Math.round((uploaded.length / mandatory.length) * 100);
    };

    const calculateBankProgress = () => {
        if (!vendor?.vendorProfile?.bankDetails?.accountNumber && !vendor?.bankDetails?.accountNumber) return 0;
        return 100;
    };

    const calculateProfileProgress = () => {
        const vp = vendor?.vendorProfile;
        if (!vp) return 0;
        const checks = [
            Boolean(vp.businessName),
            Boolean(vp.ownerName),
            Boolean(vp.businessNumber),
            Boolean(vp.address?.city),
            Array.isArray(vp.category) && vp.category.length > 0
        ];
        const passed = checks.filter(Boolean).length;
        return Math.round((passed / checks.length) * 100);
    };

    if (loading) return <Loading message="Loading Vendor Profile..." />;

    if (fetchError && !vendor) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center p-8">
                <div className="text-center max-w-md bg-[#111116] border border-rose-500/20 shadow-[0_0_30px_rgba(244,63,94,0.1)] rounded-xl p-8 space-y-4">
                    <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto" />
                    <h2 className="text-lg font-bold font-mono text-rose-400 uppercase tracking-wider">Failed to Load Vendor</h2>
                    <p className="text-xs font-mono text-slate-400">{fetchError}</p>
                    <div className="flex justify-center gap-3 pt-2">
                        <Link href="/admin/vendors" className="px-5 py-2 border border-white/10 text-slate-300 hover:text-white rounded-lg text-xs font-mono hover:bg-white/5 transition">
                            All Vendors
                        </Link>
                        <button
                            type="button"
                            onClick={() => {
                                setLoading(true);
                                triggerRefresh();
                            }}
                            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-mono flex items-center gap-2 cursor-pointer"
                        >
                            <RefreshCw size={13} /> Retry
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (!vendor) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center p-8">
                <div className="text-center max-w-md bg-[#111116] border border-rose-500/20 shadow-[0_0_30px_rgba(244,63,94,0.1)] rounded-xl p-8">
                    <h2 className="text-xl font-bold font-mono text-rose-500 mb-2 uppercase tracking-widest">Vendor Not Found</h2>
                    <p className="text-xs font-mono text-slate-400 mb-6">No vendor record matches ID {id}.</p>
                    <div className="flex justify-center gap-3">
                        <Link href="/admin/vendors" className="px-6 py-2.5 bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 hover:text-white rounded-lg text-xs font-mono hover:bg-indigo-500/30 transition uppercase tracking-widest">
                            Vendor Directory
                        </Link>
                        <button type="button" onClick={() => router.back()} className="px-6 py-2.5 border border-white/10 text-slate-300 hover:text-white rounded-lg text-xs font-mono hover:bg-white/5 transition uppercase tracking-widest cursor-pointer">
                            Go Back
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (activeTab === 'personal') return <PersonalTab vendor={vendor} setVendor={setVendor} id={id} activeTab={activeTab} setActiveTab={setActiveTab} onRefresh={triggerRefresh} />;
    if (activeTab === 'business') return <BusinessTab vendor={vendor.vendorProfile || {}} userVendor={vendor} setVendor={setVendor} id={id} activeTab={activeTab} setActiveTab={setActiveTab} onRefresh={triggerRefresh} />;
    if (activeTab === 'package') return <PackageTab vendor={vendor} packages={packages} setPackages={setPackages} id={id} activeTab={activeTab} setActiveTab={setActiveTab} onRefresh={triggerRefresh} />;
    if (activeTab === 'bookings') return <BookingsTab vendor={vendor} id={id} activeTab={activeTab} setActiveTab={setActiveTab} onRefresh={triggerRefresh} />;
    if (activeTab === 'payouts') return <PayoutsTab vendor={vendor} id={id} activeTab={activeTab} setActiveTab={setActiveTab} onRefresh={triggerRefresh} />;
    if (activeTab === 'reviews') return <ReviewsTab vendor={vendor} id={id} activeTab={activeTab} setActiveTab={setActiveTab} onRefresh={triggerRefresh} />;
    if (activeTab === 'documents') return <DocumentsTab vendor={vendor} setVendor={setVendor} id={id} activeTab={activeTab} setActiveTab={setActiveTab} onRefresh={triggerRefresh} />;

    const kycDocs = vendor.vendorProfile?.documents || vendor.documents || {};
    const hasAadhar = Array.isArray(kycDocs.aadharCard)
        ? kycDocs.aadharCard.some((d) => d?.url)
        : Boolean(kycDocs.aadharCard?.url);
    const hasPan = Boolean(kycDocs.panCard?.url);
    const hasBizReg = Boolean(kycDocs.businessRegistration?.url);
    const hasGst = Boolean(kycDocs.gstRegistration?.url);
    const hasPermit = Boolean(kycDocs.travelAgentPermit?.url);
    const hasAnyKycDocs = hasAadhar || hasPan || hasBizReg || hasGst || hasPermit;

    const headerActions = vendor.vendorProfile ? (
        <div className="flex items-center gap-2.5">
            {!vendor.vendorProfile.isApproved && (
                <button
                    type="button"
                    onClick={() => setApprovalModal({ open: true, status: 'verified', reason: '', submitting: false })}
                    className="px-4 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
                >
                    <CheckCircle2 size={14} /> Approve Vendor
                </button>
            )}
            <button
                type="button"
                onClick={() => setApprovalModal({ open: true, status: 'rejected', reason: '', submitting: false })}
                className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 rounded-lg text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
            >
                <XCircle size={14} /> {vendor.vendorProfile.isApproved ? 'Suspend' : 'Reject'}
            </button>
        </div>
    ) : null;

    return (
        <div className="min-h-screen bg-transparent relative">
            <VendorHeader vendor={vendor} onBack={() => router.back()} id={id} activeTab={activeTab} setActiveTab={setActiveTab} actions={headerActions} />
            <main className="max-w-[1600px] mx-auto p-4 sm:p-8">
                <div className="grid grid-cols-12 gap-6 lg:gap-8">
                    <div className="col-span-12 lg:col-span-4 space-y-6">
                        <SidebarCard title="Account Owner" icon={UserCheck} colorClass="text-cyan-500" accentColor="via-cyan-500/50">
                            <DetailItem label="Full Name" value={vendor.name} mono />
                            <DetailItem label="Phone Number" value={vendor.phone} mono />
                            <DetailItem label="Email Address" value={vendor.email} mono />
                            <div className="flex flex-wrap gap-2">
                                <button type="button" onClick={() => toggleVerification('isVerified')} className="transition-transform active:scale-95 group cursor-pointer">
                                    <Badge color={vendor.isVerified ? 'indigo' : 'slate'} icon={UserCheck}>
                                        {vendor.isVerified ? `Verified ${vendor.role}` : `Unverified ${vendor.role}`}
                                    </Badge>
                                </button>
                                <button type="button" onClick={() => toggleVerification('isVendorVerified')} className="transition-transform active:scale-95 group cursor-pointer">
                                    <Badge color={vendor.isVendorVerified ? 'emerald' : 'slate'} icon={ShieldCheck}>
                                        {vendor.isVendorVerified ? 'Identity Verified' : 'Identity Unverified'}
                                    </Badge>
                                </button>
                            </div>
                            <UnifiedStatusMenu
                                label="Account Status"
                                currentStatus={vendor.status}
                                isOpen={showStatusMenu}
                                onToggle={() => setShowStatusMenu(!showStatusMenu)}
                                onSelect={(s) => toggleVerification('status', s)}
                                colorTheme="indigo"
                            />
                        </SidebarCard>

                        <SidebarCard title="Business Profile" icon={Award} colorClass="text-indigo-400" accentColor="via-indigo-500/50">
                            {vendor.vendorProfile ? (
                                <>
                                    <DetailItem label="Business Name" value={vendor.vendorProfile.businessName} mono />
                                    <DetailItem label="Owner Name" value={vendor.vendorProfile.ownerName} mono />
                                    <DetailItem label="Registration No." value={vendor.vendorProfile.businessRegistration} mono />
                                    <DetailItem label="Business Phone" value={vendor.vendorProfile.businessNumber} mono />

                                    {vendor.vendorProfile.profileType === 'individual' ? (
                                        vendor.vendorProfile.personalPanCard && <DetailItem label="PAN Card" value={vendor.vendorProfile.personalPanCard} mono />
                                    ) : (
                                        vendor.vendorProfile.gstNumber && <DetailItem label="GSTIN" value={vendor.vendorProfile.gstNumber} mono />
                                    )}

                                    <div className="flex flex-wrap gap-2">
                                        <button type="button" onClick={() => toggleVerification('isApproved')} className="transition-transform active:scale-95 group cursor-pointer">
                                            <Badge color={vendor.vendorProfile.isApproved ? 'indigo' : 'slate'} icon={ShieldCheck}>
                                                {vendor.vendorProfile.isApproved ? 'Business Approved' : 'Approval Pending'}
                                            </Badge>
                                        </button>
                                        <button type="button" onClick={() => toggleVerification('isOperating')} className="transition-transform active:scale-95 group cursor-pointer">
                                            <Badge color={vendor.vendorProfile.isOperating ? 'emerald' : 'slate'} icon={Zap}>
                                                {vendor.vendorProfile.isOperating ? 'Operational' : 'Non-Operational'}
                                            </Badge>
                                        </button>
                                    </div>
                                    <UnifiedStatusMenu
                                        label="Profile Status"
                                        currentStatus={vendor.vendorProfile.status}
                                        isOpen={showProfileStatusMenu}
                                        onToggle={() => setShowProfileStatusMenu(!showProfileStatusMenu)}
                                        onSelect={(s) => toggleVerification('profileStatus', s)}
                                        colorTheme="cyan"
                                    />
                                </>
                            ) : (
                                <p className="text-xs font-mono text-slate-500 italic">
                                    Vendor has not completed business onboarding yet.
                                </p>
                            )}
                        </SidebarCard>

                        <SidebarCard title="Onboarding Progress" icon={Zap} colorClass="text-indigo-300" accentColor="via-indigo-500/50">
                            <div className="space-y-5 relative z-10">
                                <ProgressItem label="KYC Documents" percent={calculateKYCProgress()} color="bg-cyan-500 shadow-[0_0_10px_rgba(34,211,238,0.8)]" />
                                <ProgressItem label="Bank Details" percent={calculateBankProgress()} color="bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
                                <ProgressItem label="Profile Completeness" percent={calculateProfileProgress()} color="bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]" />
                            </div>
                        </SidebarCard>
                    </div>

                    <div className="col-span-12 lg:col-span-8">
                        <MainPanelCard title="KYC & Verification Documents" icon={ShieldCheck} description="Review government-issued IDs and business registration certificates.">
                            {hasAnyKycDocs ? (
                                <div className="grid grid-cols-1 gap-8">
                                    <DocumentSection title="Aadhar Card" docs={kycDocs.aadharCard} field="aadharCard" onVerify={verifyDocument} onOCR={triggerOCR} verifying={verifying} onPreview={setPreviewImage} ocr priority />
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <DocumentSection title="PAN Card" docs={kycDocs.panCard} field="panCard" onVerify={verifyDocument} onOCR={triggerOCR} verifying={verifying} onPreview={setPreviewImage} ocr priority={!hasAadhar} />
                                        <DocumentSection title="Business Registration" docs={kycDocs.businessRegistration} field="businessRegistration" onVerify={verifyDocument} onPreview={setPreviewImage} compact priority={!hasAadhar && !hasPan} />
                                        <DocumentSection title="GST Certificate" docs={kycDocs.gstRegistration} field="gstRegistration" onVerify={verifyDocument} onPreview={setPreviewImage} compact priority={!hasAadhar && !hasPan && !hasBizReg} />
                                        <DocumentSection title="Travel Agent Permit" docs={kycDocs.travelAgentPermit} field="travelAgentPermit" onVerify={verifyDocument} onPreview={setPreviewImage} priority={!hasAadhar && !hasPan && !hasBizReg && !hasGst} />
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center py-16 px-4 border border-white/5 border-dashed rounded-xl bg-black/30">
                                    <FileCheck className="w-10 h-10 text-slate-700 mx-auto mb-3" />
                                    <h4 className="text-sm font-mono font-bold text-slate-300 uppercase tracking-wider">No KYC Documents Uploaded</h4>
                                    <p className="text-xs font-mono text-slate-500 mt-1.5 max-w-md mx-auto">
                                        This vendor has not uploaded Aadhar, PAN, GST, or Business Registration documents yet.
                                        {Array.isArray(vendor.categoryDocuments) && vendor.categoryDocuments.length > 0 && (
                                            <> Check the <button type="button" onClick={() => setActiveTab('documents')} className="text-cyan-400 hover:underline cursor-pointer">Category Docs</button> tab to review {vendor.categoryDocuments.length} uploaded category certificate(s).</>
                                        )}
                                    </p>
                                </div>
                            )}
                        </MainPanelCard>
                    </div>
                </div>
            </main>

            {previewImage && (
                <div onClick={() => setPreviewImage(null)} className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-4 sm:p-12 cursor-zoom-out animate-in fade-in duration-300">
                    <div className="relative w-full h-full flex flex-col items-center justify-center max-w-5xl">
                        <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.5)] border border-white/5">
                            <Image src={previewImage?.replace(/\.pdf$/i, '.jpg')} alt="Document Review" fill className="object-contain" priority loading="eager" sizes="100vw" />
                        </div>
                        <button type="button" onClick={() => setPreviewImage(null)} className="absolute top-2 right-2 bg-white/10 hover:bg-white/20 text-white p-3 rounded-full transition-all border border-white/10 backdrop-blur-md cursor-pointer">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            )}

            {approvalModal.open && (
                <div
                    className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
                    onClick={() => setApprovalModal({ open: false, status: null, reason: '', submitting: false })}
                >
                    <div
                        className="bg-[#111116] border border-white/10 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-bold text-white">
                                {approvalModal.status === 'verified' ? 'Approve Vendor Profile' : 'Reject / Suspend Vendor'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setApprovalModal({ open: false, status: null, reason: '', submitting: false })}
                                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {approvalModal.status === 'verified' ? (
                            <p className="text-sm text-slate-300">
                                Approve <span className="font-bold text-white">{vendor.vendorProfile?.businessName || vendor.name}</span> to activate listings and bookings on Tripdhara?
                            </p>
                        ) : (
                            <div>
                                <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2">
                                    Rejection / Suspension Reason (Required)
                                </label>
                                <textarea
                                    rows={3}
                                    value={approvalModal.reason}
                                    onChange={(e) => setApprovalModal((prev) => ({ ...prev, reason: e.target.value }))}
                                    placeholder="e.g. Invalid GST certificate or incomplete KYC..."
                                    className="w-full bg-black/50 border border-white/10 rounded-lg px-3.5 py-2.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-rose-500/60"
                                />
                            </div>
                        )}

                        <div className="flex justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => setApprovalModal({ open: false, status: null, reason: '', submitting: false })}
                                className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg text-xs font-mono cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={approvalModal.submitting || (approvalModal.status === 'rejected' && !approvalModal.reason.trim())}
                                onClick={handleGlobalApprovalSubmit}
                                className={`px-4 py-2 rounded-lg text-xs font-mono font-bold cursor-pointer disabled:opacity-50 ${
                                    approvalModal.status === 'verified'
                                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                        : 'bg-rose-600 hover:bg-rose-500 text-white'
                                }`}
                            >
                                {approvalModal.submitting ? 'Updating...' : 'Confirm'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
