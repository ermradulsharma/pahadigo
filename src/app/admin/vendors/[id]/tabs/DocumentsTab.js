'use client';
import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/core/Api/index.js';
import Image from 'next/image';
import { useToast } from '@/components/ui/ToastContext.js';
import VendorTabs from '@/components/admin/VendorTabs.js';
import { StatusBadge, MainPanelCard, VendorHeader } from '@/components/admin/VendorUIFragments.js';
import { FileText, ShieldCheck, Eye, Check as CheckIcon, X } from 'lucide-react';

export default function DocumentsTab({ vendor, setVendor, id, activeTab, setActiveTab, onRefresh }) {
  const router = useRouter();
  const [previewImage, setPreviewImage] = useState(null);
  const [rejectModal, setRejectModal] = useState({ open: false, docId: null, reason: '' });
  const toast = useToast();

  const verifyCategoryDoc = async (docId, status, reason = '') => {
    try {
      await api.admin.compliance.verifyCategoryDoc({ documentId: docId, status, reason });
      if (onRefresh) onRefresh();
      toast(`Document verification updated.`, "success");
    } catch (e) {
      toast(e.message || 'An error occurred during verification', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-transparent pb-24 relative">
      <VendorHeader vendor={vendor} onBack={() => router.back()} id={id} activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="max-w-[1600px] mx-auto p-4 sm:p-8 relative z-10">
        <MainPanelCard title="Category Compliance Documents" icon={ShieldCheck} colorClass="text-indigo-400">
          <div className="relative z-10">
            {!vendor.categoryDocuments || vendor.categoryDocuments.length === 0 ? (
              <div className="text-center py-20 px-4 border border-white/5 border-dashed rounded-xl bg-black/40">
                <h3 className="text-lg font-bold font-mono text-slate-400 uppercase tracking-widest">No Category Documents</h3>
                <p className="text-slate-600 mt-2 max-w-sm mx-auto text-xs font-mono">This vendor has not uploaded any category-specific permits or documents yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-12">
                {Object.entries(
                  vendor.categoryDocuments.reduce((acc, doc) => {
                    const slug = doc.category_slug || 'general';
                    if (!acc[slug]) acc[slug] = [];
                    acc[slug].push(doc);
                    return acc;
                  }, {})
                ).map(([slug, docs]) => (
                  <CategoryDocumentSection
                    key={slug}
                    title={`Category: ${slug.replace(/-/g, ' ')}`}
                    docs={docs}
                    onVerify={verifyCategoryDoc}
                    onRequestReject={(docId) => setRejectModal({ open: true, docId, reason: '' })}
                    onPreview={setPreviewImage}
                  />
                ))}
              </div>
            )}
          </div>
        </MainPanelCard>
      </main>

      {/* Rejection Reason Modal */}
      {rejectModal.open && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setRejectModal({ open: false, docId: null, reason: '' })}
        >
          <div
            className="bg-[#111116] border border-white/10 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-mono font-bold text-white uppercase tracking-wider">Reject Category Document</h3>
              <button
                type="button"
                onClick={() => setRejectModal({ open: false, docId: null, reason: '' })}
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
                value={rejectModal.reason}
                onChange={(e) => setRejectModal((prev) => ({ ...prev, reason: e.target.value }))}
                placeholder="e.g. Invalid certificate or blurry scan..."
                className="w-full bg-black/50 border border-white/10 rounded-lg px-3.5 py-2.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-rose-500/60"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRejectModal({ open: false, docId: null, reason: '' })}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg text-xs font-mono cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!rejectModal.reason.trim()}
                onClick={() => {
                  const targetDocId = rejectModal.docId;
                  const reason = rejectModal.reason.trim();
                  setRejectModal({ open: false, docId: null, reason: '' });
                  if (targetDocId) verifyCategoryDoc(targetDocId, 'rejected', reason);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-bold cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Preview */}
      {previewImage && (
        <div onClick={() => setPreviewImage(null)} className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 sm:p-12 cursor-zoom-out animate-in fade-in duration-300">
          <div className="relative w-full h-full flex flex-col items-center justify-center max-w-5xl mx-auto">
            <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-[0_0_100px_rgba(34,211,238,0.2)] border border-white/10 bg-[#0a0a0f]">
              <Image src={previewImage?.replace(/\.pdf$/i, '.jpg')} alt="Document Review" fill className="object-contain" priority loading="eager" sizes="100vw" />
            </div>
            <button type="button" onClick={() => setPreviewImage(null)} className="absolute top-2 right-2 bg-black/50 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 p-3 rounded-full transition-all border border-white/10 hover:border-rose-500/30 backdrop-blur-md shadow-[0_0_15px_rgba(0,0,0,0.5)] z-10 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CategoryDocumentSection({ title, docs, onVerify, onRequestReject, onPreview }) {
  if (!docs || docs.length === 0) return null;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-2">
        <h4 className="text-[12px] font-mono font-bold text-indigo-400 uppercase tracking-[0.3em] flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]"></span>
          {title}
        </h4>
        <div className="h-px flex-1 bg-gradient-to-r from-indigo-500/30 to-transparent ml-6"></div>
      </div>
      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6`}>
        {docs.map((doc, idx) => (
          <div key={doc._id || idx} className="group relative bg-black/40 hover:bg-[#0a0a0f] backdrop-blur-xl border border-white/10 rounded-xl overflow-hidden transition-all duration-500 hover:shadow-[0_0_20px_rgba(34,211,238,0.15)] hover:border-cyan-500/30 flex flex-col">
            <div className="absolute top-3 right-3 z-10 scale-90 origin-top-right transition-transform duration-300"> <StatusBadge status={doc.status} /> </div>
            <div className="relative h-48 w-full bg-[#050505] overflow-hidden cursor-zoom-in group-hover:opacity-90 transition-opacity" onClick={() => doc.url && onPreview(doc.url)}>
              {doc.url ? (
                <Image src={doc.url.replace(/\.pdf$/i, '.jpg')} alt={doc.document_slug || 'Category document'} fill priority={idx < 3} loading={idx < 3 ? 'eager' : 'lazy'} className="object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-100" sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-mono text-slate-600">No Preview</div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black to-transparent pointer-events-none"></div>
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="bg-black/50 backdrop-blur-md border border-cyan-500/30 p-2.5 rounded-xl transform scale-50 group-hover:scale-100 transition-all duration-500 shadow-[0_0_20px_rgba(34,211,238,0.3)]">
                  <Eye className="w-5 h-5 text-cyan-400" />
                </div>
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col relative z-10 border-t border-white/5">
              <div className="flex flex-col mb-4">
                <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest leading-none mb-1">Document Type</span>
                <span className="text-[13px] font-mono font-bold text-cyan-50 capitalize truncate">{(doc.document_slug || 'document').replace(/-/g, ' ')}</span>
              </div>

              {doc.rejection_reason && (
                <div className="bg-rose-500/5 border border-rose-500/20 rounded-lg p-3 mb-4 shadow-[inset_0_0_10px_rgba(244,63,94,0.05)]">
                  <div className="text-[9px] font-mono font-bold text-rose-500 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                    Rejection Reason
                  </div>
                  <div className="text-[11px] font-mono text-rose-400 font-medium leading-relaxed">{doc.rejection_reason}</div>
                </div>
              )}

              <div className="mt-auto grid grid-cols-2 gap-3 pt-4 border-t border-white/5">
                {doc.status !== 'verified' && doc.status !== 'approved' && (
                  <button type="button" onClick={() => onVerify(doc._id, 'approved')} className="h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono font-bold uppercase tracking-widest hover:bg-emerald-500/20 hover:border-emerald-400/50 hover:shadow-[0_0_15px_rgba(16,185,129,0.2)] transition-all flex items-center justify-center gap-2 cursor-pointer">
                    <CheckIcon className="w-3.5 h-3.5" />
                    Approve
                  </button>
                )}
                {doc.status !== 'rejected' && (
                  <button type="button" onClick={() => onRequestReject(doc._id)} className="h-10 rounded-lg bg-black/50 border border-rose-500/20 text-rose-400 text-[10px] font-mono font-bold uppercase tracking-widest hover:bg-rose-500/10 hover:border-rose-400/40 hover:shadow-[0_0_15px_rgba(244,63,94,0.15)] transition-all flex items-center justify-center gap-2 cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
