import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileCheck2,
  FilePlus2,
  FileText,
  Loader2,
  Paperclip,
  Search,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import {
  computeK3DocValidity,
  formatBase64DataUrlSize,
  formatShortIdDate,
  getK3AttachmentMeta,
  isSafeK3AttachmentDataUrl,
  K3_ATTACHMENT_ACCEPT,
  K3_DOC_CATEGORY_META,
  readK3AttachmentFile,
  shortZoneNames,
} from '../data/initialData';
import type {
  K3DocCategory,
  K3DocCategoryFilter,
  K3DocStatusFilter,
  K3DocumentRecord,
  ZoneKey,
} from '../types/hse';

interface K3DocumentsSectionProps {
  documents: K3DocumentRecord[];
  currentZone: ZoneKey;
  isReadOnly?: boolean;
  onOpenAddModal: () => void;
  onOpenDetailModal: (docNumber: string) => void;
  onUploadAttachment: (
    docNumber: string,
    fileName: string,
    fileData: string
  ) => Promise<void> | void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const CATEGORY_TABS: Array<{ key: K3DocCategoryFilter; label: string }> = [
  { key: 'ALL', label: 'Semua' },
  { key: 'JSA', label: 'JSA' },
  { key: 'PTW', label: 'Izin Kerja' },
  { key: 'CHECKLIST', label: 'Checklist' },
  { key: 'HIRADC', label: 'HIRADC' },
  { key: 'SOP', label: 'SOP / IK' },
  { key: 'TBM', label: 'TBM & ERP' },
];

export const K3DocumentsSection: React.FC<K3DocumentsSectionProps> = ({
  documents,
  currentZone,
  isReadOnly = false,
  onOpenAddModal,
  onOpenDetailModal,
  onUploadAttachment,
  onNotify,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<K3DocCategoryFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<K3DocStatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploadingDocNumber, setUploadingDocNumber] = useState<string | null>(null);
  const targetDocRef = useRef<string | null>(null);
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);

  const zoneDocs = useMemo(() => {
    return documents
      .filter((doc) => currentZone === 'ALL' || doc.zone === 'ALL' || doc.zone === currentZone)
      .map((doc) => ({ doc, validity: computeK3DocValidity(doc) }));
  }, [documents, currentZone]);

  const summary = useMemo(() => {
    let activeCount = 0;
    let attentionCount = 0;
    let activePtwJsaCount = 0;
    let attachedCount = 0;
    const byCategory: Record<K3DocCategory, number> = {
      JSA: 0,
      PTW: 0,
      CHECKLIST: 0,
      HIRADC: 0,
      SOP: 0,
      TBM: 0,
    };

    for (const { doc, validity } of zoneDocs) {
      byCategory[doc.category] = (byCategory[doc.category] || 0) + 1;
      if (doc.fileData && isSafeK3AttachmentDataUrl(doc.fileData)) {
        attachedCount += 1;
      }
      if (validity.effectiveStatus === 'ACTIVE') {
        activeCount += 1;
        if (doc.category === 'PTW' || doc.category === 'JSA') {
          activePtwJsaCount += 1;
        }
      }
      if (
        validity.effectiveStatus === 'REVIEW' ||
        validity.effectiveStatus === 'EXPIRED' ||
        validity.isExpiringSoon
      ) {
        attentionCount += 1;
      }
    }

    return {
      total: zoneDocs.length,
      activeCount,
      attentionCount,
      activePtwJsaCount,
      attachedCount,
      byCategory,
    };
  }, [zoneDocs]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return zoneDocs
      .filter(({ doc, validity }) => {
        if (categoryFilter !== 'ALL' && doc.category !== categoryFilter) return false;
        if (statusFilter !== 'ALL' && validity.effectiveStatus !== statusFilter) return false;
        if (q) {
          const hay = [
            doc.docNumber,
            doc.title,
            doc.workLocation,
            doc.preparedBy,
            doc.approvedBy,
            doc.fileName,
            K3_DOC_CATEGORY_META[doc.category].label,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const statusRank = { REVIEW: 0, EXPIRED: 1, ACTIVE: 2 };
        if (statusRank[a.validity.effectiveStatus] !== statusRank[b.validity.effectiveStatus]) {
          return statusRank[a.validity.effectiveStatus] - statusRank[b.validity.effectiveStatus];
        }
        return b.doc.issueDate.localeCompare(a.doc.issueDate);
      });
  }, [zoneDocs, categoryFilter, statusFilter, searchQuery]);

  const handleTriggerQuickUpload = (docNumber: string) => {
    if (isReadOnly || uploadingDocNumber) return;
    targetDocRef.current = docNumber;
    quickFileInputRef.current?.click();
  };

  const handleQuickFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetDocNumber = targetDocRef.current;
    e.target.value = '';
    if (!file || !targetDocNumber) return;

    setUploadingDocNumber(targetDocNumber);
    try {
      const result = await readK3AttachmentFile(file);
      await onUploadAttachment(targetDocNumber, result.fileName, result.dataUrl);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengunggah berkas.', 'error');
    } finally {
      setUploadingDocNumber(null);
      targetDocRef.current = null;
    }
  };

  return (
    <section aria-label="Dokumen dan Administrasi K3" className="space-y-6">
      {/* Shared Hidden File Input for 1-Click Row Upload */}
      {!isReadOnly && (
        <input
          ref={quickFileInputRef}
          type="file"
          accept={K3_ATTACHMENT_ACCEPT}
          onChange={handleQuickFileSelected}
          className="hidden"
          disabled={Boolean(uploadingDocNumber)}
        />
      )}

      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
            Dokumen &amp; Administrasi K3
          </h2>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Repositori terpusat JSA, Izin Kerja (PTW), Checklist K3, HIRADC, SOP, dan TBM/ERP proyek
            tol PT. DMT.
          </p>
        </div>

        {!isReadOnly && (
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover text-white px-5 py-2.5 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Tambah &amp; Upload Dokumen</span>
          </button>
        )}
      </div>

      {/* 4 Single-Elevation Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-paper-2 rounded-xl p-5 border border-rule flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">Total Dokumen K3</span>
            <FileText className="w-4 h-4 text-accent-deep shrink-0" />
          </div>
          <div className="mt-3">
            <p className="text-2xl font-semibold text-ink tabular-nums">
              {summary.total}
            </p>
            <p className="text-xs text-muted mt-1 tabular-nums">
              {summary.attachedCount} berkas terlampir — 6 kategori SMK3
            </p>
          </div>
        </div>

        <div className="bg-paper-2 rounded-xl p-5 border border-rule flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">Aktif &amp; Berlaku</span>
            <CheckCircle2 className="w-4 h-4 text-green shrink-0" />
          </div>
          <div className="mt-3">
            <p className="text-2xl font-semibold text-ink tabular-nums">
              {summary.activeCount}
            </p>
            <p className="text-xs text-green font-medium mt-1">
              Siap digunakan di lapangan
            </p>
          </div>
        </div>

        <div className="bg-paper-2 rounded-xl p-5 border border-rule flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">JSA &amp; Izin Kerja Aktif</span>
            <FileCheck2 className="w-4 h-4 text-accent-deep shrink-0" />
          </div>
          <div className="mt-3">
            <p className="text-2xl font-semibold text-ink tabular-nums">
              {summary.activePtwJsaCount}
            </p>
            <p className="text-xs text-muted mt-1 tabular-nums">
              {summary.byCategory.JSA} JSA — {summary.byCategory.PTW} Izin Kerja (PTW)
            </p>
          </div>
        </div>

        <div className="bg-paper-2 rounded-xl p-5 border border-rule flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">Perlu Review / Habis</span>
            <AlertTriangle
              className={`w-4 h-4 shrink-0 ${
                summary.attentionCount > 0 ? 'text-warn' : 'text-green'
              }`}
            />
          </div>
          <div className="mt-3">
            <p className="text-2xl font-semibold text-ink tabular-nums">
              {summary.attentionCount}
            </p>
            <p className="text-xs text-muted mt-1">
              {summary.attentionCount > 0
                ? 'Menunggu pengesahan atau pembaruan'
                : 'Semua dokumen terpantau berlaku'}
            </p>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-paper-2 rounded-xl border border-rule overflow-hidden">
        {/* Filter Toolbar */}
        <div className="p-4 sm:p-5 border-b border-paper-3 space-y-3.5">
          {/* Category Segmented Controls */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORY_TABS.map((tab) => {
              const active = categoryFilter === tab.key;
              const count =
                tab.key === 'ALL' ? summary.total : summary.byCategory[tab.key] || 0;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setCategoryFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-accent-soft text-accent-deep'
                      : 'text-muted hover:bg-paper-3 hover:text-ink'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-xs tabular-nums ${
                      active ? 'text-accent-deep' : 'text-muted'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Status Filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nomor dokumen, judul JSA / PTW, nama file, lokasi STA, atau penyusun..."
                aria-label="Cari dokumen K3"
                className="w-full bg-paper border border-rule focus:bg-paper-2 focus:border-accent focus:ring-2 focus:ring-accent/20 rounded-md pl-10 pr-4 py-2 text-xs text-ink placeholder:text-muted focus:outline-none transition"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="k3doc-status-filter" className="text-xs text-muted shrink-0">
                Status:
              </label>
              <select
                id="k3doc-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as K3DocStatusFilter)}
                className="bg-paper border border-rule hover:border-rule-strong rounded-md px-3.5 py-2 text-xs font-medium text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition cursor-pointer"
              >
                <option value="ALL">Semua Status</option>
                <option value="ACTIVE">Aktif</option>
                <option value="REVIEW">Perlu Review</option>
                <option value="EXPIRED">Kedaluwarsa</option>
              </select>
            </div>
          </div>
        </div>

        {/* Document Rows */}
        {filteredDocs.length === 0 ? (
          <div className="px-6 py-14 text-center space-y-3">
            <FileText className="w-6 h-6 text-muted mx-auto" />
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-sm font-semibold text-ink">
                Belum ada dokumen K3 yang sesuai filter
              </h3>
              <p className="text-xs text-muted">
                Ubah kata kunci pencarian, kategori, atau unggah dokumen JSA, Izin Kerja, maupun
                Checklist K3 baru.
              </p>
            </div>
            {!isReadOnly && (
              <button
                type="button"
                onClick={onOpenAddModal}
                className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white px-4 py-2 rounded-md text-xs font-medium transition cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Tambah &amp; Upload Dokumen</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-paper-3 bg-paper text-xs font-semibold text-muted">
                  <th className="py-3 px-5 whitespace-nowrap">Nomor &amp; Kategori</th>
                  <th className="py-3 px-4">Judul Dokumen &amp; Lampiran</th>
                  <th className="py-3 px-4 whitespace-nowrap">Masa Berlaku</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-3 text-xs">
                {filteredDocs.map(({ doc, validity }) => {
                  const catMeta = K3_DOC_CATEGORY_META[doc.category];
                  const isExpired = validity.effectiveStatus === 'EXPIRED';
                  const isReview = validity.effectiveStatus === 'REVIEW';
                  const hasAttachment = Boolean(
                    doc.fileData && isSafeK3AttachmentDataUrl(doc.fileData)
                  );
                  const attachmentMeta = hasAttachment
                    ? getK3AttachmentMeta(doc.fileName, doc.fileData)
                    : null;
                  const attachmentSize = hasAttachment ? formatBase64DataUrlSize(doc.fileData) : '';
                  const isUploadingThisRow = uploadingDocNumber === doc.docNumber;

                  const statusTone = isExpired
                    ? 'text-danger'
                    : isReview || validity.isExpiringSoon
                      ? 'text-warn'
                      : 'text-green';

                  return (
                    <tr
                      key={doc.docNumber}
                      className="hover:bg-paper/80 transition-colors align-top"
                    >
                      <td className="py-4 px-5 whitespace-nowrap">
                        <div className="font-mono font-semibold text-ink tabular-nums">
                          {doc.docNumber}
                        </div>
                        <div className="text-xs text-muted mt-1 flex items-center gap-1.5">
                          <span className="font-medium text-accent-deep">{catMeta.shortLabel}</span>
                          <span aria-hidden="true">—</span>
                          <span>{doc.revision || 'Rev. 00'}</span>
                        </div>
                      </td>

                      <td className="py-4 px-4 min-w-[260px] max-w-md">
                        <button
                          type="button"
                          onClick={() => onOpenDetailModal(doc.docNumber)}
                          className="text-left font-medium text-ink hover:text-accent-deep transition cursor-pointer leading-snug"
                        >
                          {doc.title}
                        </button>
                        <div className="text-xs text-muted mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span>{doc.workLocation || shortZoneNames[doc.zone]}</span>
                          <span aria-hidden="true">—</span>
                          <span>Penyusun: {doc.preparedBy}</span>
                        </div>
                        {hasAttachment && attachmentMeta && (
                          <div className="mt-1.5 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenDetailModal(doc.docNumber)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-deep hover:underline cursor-pointer max-w-full"
                            >
                              <Paperclip className="w-3 h-3 shrink-0" />
                              <span
                                className={`px-1.5 py-0.5 rounded text-xs font-semibold ${attachmentMeta.toneClass}`}
                              >
                                {attachmentMeta.badge}
                              </span>
                              <span className="truncate max-w-[180px]">{doc.fileName}</span>
                              {attachmentSize && (
                                <span className="text-muted font-normal tabular-nums shrink-0">
                                  ({attachmentSize})
                                </span>
                              )}
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap tabular-nums">
                        <div className="text-ink font-medium">
                          {doc.validUntil ? formatShortIdDate(doc.validUntil) : 'Berlaku Tetap'}
                        </div>
                        <div className={`text-xs mt-0.5 ${statusTone}`}>
                          {validity.validityLabel}
                        </div>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className={`inline-flex items-center gap-1.5 font-medium ${statusTone}`}>
                          {isExpired ? (
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                          ) : isReview || validity.isExpiringSoon ? (
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{validity.statusLabel}</span>
                        </div>
                        <div className="text-xs text-muted mt-0.5 tabular-nums">
                          {doc.keyControls.length} poin kontrol
                        </div>
                      </td>

                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {hasAttachment ? (
                            <a
                              href={doc.fileData}
                              download={doc.fileName || doc.docNumber}
                              title={`Unduh ${doc.fileName || doc.docNumber}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium text-ink-2 bg-paper-2 border border-rule hover:bg-paper-3 transition"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span className="hidden xl:inline">Unduh</span>
                            </a>
                          ) : (
                            !isReadOnly && (
                              <button
                                type="button"
                                disabled={Boolean(uploadingDocNumber)}
                                onClick={() => handleTriggerQuickUpload(doc.docNumber)}
                                title="Upload berkas PDF, Word, Excel, atau foto scan untuk dokumen ini"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium text-ink-2 bg-paper-2 border border-rule hover:border-accent hover:text-accent-deep hover:bg-accent-soft/40 transition cursor-pointer disabled:opacity-50"
                              >
                                {isUploadingThisRow ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-accent-deep" />
                                ) : (
                                  <Upload className="w-3.5 h-3.5" />
                                )}
                                <span>{isUploadingThisRow ? 'Mengunggah...' : 'Upload File'}</span>
                              </button>
                            )
                          )}

                          <button
                            type="button"
                            onClick={() => onOpenDetailModal(doc.docNumber)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium text-accent-deep bg-accent-soft hover:bg-accent-soft transition cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Lihat</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
