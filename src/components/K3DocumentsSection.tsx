import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  FilePlus2,
  FileText,
  Loader2,
  Paperclip,
  Search,
  Upload,
} from 'lucide-react';
import {
  formatBase64DataUrlSize,
  getK3AttachmentMeta,
  isSafeK3AttachmentDataUrl,
  K3_ATTACHMENT_ACCEPT,
  getK3DocCategoryMeta,
  readK3AttachmentFile,
} from '../data/initialData';
import type {
  K3DocCategoryFilter,
  K3DocKind,
  K3DocumentRecord,
  ZoneKey,
} from '../types/hse';

interface K3DocumentsSectionProps {
  documents: K3DocumentRecord[];
  currentZone: ZoneKey;
  isReadOnly?: boolean;
  onOpenAddModal: (kind: K3DocKind) => void;
  onOpenDetailModal: (docNumber: string) => void;
  onUploadAttachment: (
    docNumber: string,
    fileName: string,
    fileData: string
  ) => Promise<void> | void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const KIND_TABS: Array<{ key: K3DocKind; label: string; hint: string }> = [
  {
    key: 'TEMPLATE',
    label: 'Template Dokumen',
    hint: 'Format kosong yang bisa dipakai ulang untuk pekerjaan berikutnya.',
  },
  {
    key: 'ARCHIVE',
    label: 'Arsip Dokumen',
    hint: 'Dokumen yang sudah terisi dan pernah digunakan di lapangan.',
  },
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
  const [activeKind, setActiveKind] = useState<K3DocKind>('TEMPLATE');
  const [categoryFilter, setCategoryFilter] = useState<K3DocCategoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploadingDocNumber, setUploadingDocNumber] = useState<string | null>(null);
  const targetDocRef = useRef<string | null>(null);
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);

  const zoneDocs = useMemo(() => {
    return documents
      .filter((doc) => currentZone === 'ALL' || doc.zone === 'ALL' || doc.zone === currentZone)
      .map((doc) => ({
        ...doc,
        // Dokumen lama tanpa kind diperlakukan sebagai arsip.
        kind: (doc.kind === 'TEMPLATE' ? 'TEMPLATE' : 'ARCHIVE') as K3DocKind,
      }));
  }, [documents, currentZone]);

  const summary = useMemo(() => {
    let templateCount = 0;
    let archiveCount = 0;
    let attachedCount = 0;
    // Hitungan per jenis dihitung dinamis dari jenis yang benar-benar ada.
    const byKindCategory: Record<K3DocKind, Record<string, number>> = {
      TEMPLATE: {},
      ARCHIVE: {},
    };

    for (const doc of zoneDocs) {
      byKindCategory[doc.kind][doc.category] =
        (byKindCategory[doc.kind][doc.category] || 0) + 1;
      if (doc.kind === 'TEMPLATE') templateCount += 1;
      else archiveCount += 1;
      if (doc.fileData && isSafeK3AttachmentDataUrl(doc.fileData)) {
        attachedCount += 1;
      }
    }

    return {
      total: zoneDocs.length,
      templateCount,
      archiveCount,
      attachedCount,
      byKindCategory,
    };
  }, [zoneDocs]);

  const activeKindMeta = KIND_TABS.find((tab) => tab.key === activeKind) ?? KIND_TABS[0];

  // Tab jenis dokumen dinamis: hanya jenis yang benar-benar ada di data
  // tab yang aktif, terurut abjad; bila belum ada dokumen, hanya ada "Semua".
  const availableCategories = useMemo(() => {
    const seen = new Set<string>();
    for (const doc of zoneDocs) {
      if (doc.kind !== activeKind) continue;
      const clean = (doc.category || '').trim();
      if (clean) seen.add(clean);
    }
    return [...seen].sort((a, b) => a.localeCompare(b, 'id'));
  }, [zoneDocs, activeKind]);

  // Bila filter lama tidak ada lagi di daftar dinamis, anggap "Semua".
  const effectiveCategoryFilter =
    categoryFilter !== 'ALL' && !availableCategories.includes(categoryFilter)
      ? 'ALL'
      : categoryFilter;

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return zoneDocs
      .filter((doc) => {
        if (doc.kind !== activeKind) return false;
        if (effectiveCategoryFilter !== 'ALL' && doc.category !== effectiveCategoryFilter)
          return false;
        if (q) {
          const hay = [
            doc.title,
            doc.description,
            doc.fileName,
            doc.category,
            getK3DocCategoryMeta(doc.category).label,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [zoneDocs, activeKind, effectiveCategoryFilter, searchQuery]);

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

  const addLabel = activeKind === 'TEMPLATE' ? 'Tambah Template' : 'Tambah Arsip';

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
            Template dokumen K3 dan arsip dokumen yang sudah terisi dan digunakan di proyek tol
            PT. DMT.
          </p>
        </div>

        {!isReadOnly && (
          <button
            type="button"
            onClick={() => onOpenAddModal(activeKind)}
            className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover text-white px-5 py-2.5 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>{addLabel}</span>
          </button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-paper-2 rounded-xl p-5 border border-rule flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">Template Dokumen</span>
            <FileText className="w-4 h-4 text-accent-deep shrink-0" />
          </div>
          <div className="mt-3">
            <p className="text-2xl font-semibold text-ink tabular-nums">
              {summary.templateCount}
            </p>
            <p className="text-xs text-muted mt-1">Format siap dipakai ulang</p>
          </div>
        </div>

        <div className="bg-paper-2 rounded-xl p-5 border border-rule flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">Arsip Dokumen</span>
            <FileText className="w-4 h-4 text-accent-deep shrink-0" />
          </div>
          <div className="mt-3">
            <p className="text-2xl font-semibold text-ink tabular-nums">
              {summary.archiveCount}
            </p>
            <p className="text-xs text-muted mt-1">Sudah terisi &amp; digunakan</p>
          </div>
        </div>

        <div className="bg-paper-2 rounded-xl p-5 border border-rule flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted">Berkas Terlampir</span>
            <Paperclip className="w-4 h-4 text-accent-deep shrink-0" />
          </div>
          <div className="mt-3">
            <p className="text-2xl font-semibold text-ink tabular-nums">
              {summary.attachedCount}
            </p>
            <p className="text-xs text-muted mt-1 tabular-nums">
              dari {summary.total} dokumen tercatat
            </p>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-paper-2 rounded-xl border border-rule overflow-hidden">
        {/* Kind Tabs */}
        <div className="px-4 sm:px-5 pt-4 sm:pt-5">
          <div className="inline-flex bg-paper-3 p-1 rounded-md gap-1" role="tablist">
            {KIND_TABS.map((tab) => {
              const active = activeKind === tab.key;
              const count = tab.key === 'TEMPLATE' ? summary.templateCount : summary.archiveCount;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveKind(tab.key);
                    setCategoryFilter('ALL');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-paper-2 text-ink shadow-[0_1px_2px_rgba(27,31,28,0.12)]'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="text-xs tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted mt-2.5">{activeKindMeta.hint}</p>
        </div>

        {/* Filter Toolbar */}
        <div className="p-4 sm:p-5 border-b border-paper-3 space-y-3.5">
          {/* Category Segmented Controls (dinamis dari jenis yang ada di data) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {[
              { key: 'ALL' as K3DocCategoryFilter, label: 'Semua' },
              ...availableCategories.map((cat) => ({
                key: cat as K3DocCategoryFilter,
                label: getK3DocCategoryMeta(cat).shortLabel,
              })),
            ].map((tab) => {
              const active = effectiveCategoryFilter === tab.key;
              const count =
                tab.key === 'ALL'
                  ? activeKind === 'TEMPLATE'
                    ? summary.templateCount
                    : summary.archiveCount
                  : summary.byKindCategory[activeKind][tab.key] || 0;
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

          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, deskripsi, jenis dokumen, atau nama file..."
              aria-label="Cari dokumen K3"
              className="w-full bg-paper border border-rule focus:bg-paper-2 focus:border-accent focus:ring-2 focus:ring-accent/20 rounded-md pl-10 pr-4 py-2 text-xs text-ink placeholder:text-muted focus:outline-none transition"
            />
          </div>
        </div>

        {/* Document Rows */}
        {filteredDocs.length === 0 ? (
          <div className="px-6 py-14 text-center space-y-3">
            <FileText className="w-6 h-6 text-muted mx-auto" />
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-sm font-semibold text-ink">
                {summary.total === 0
                  ? 'Belum ada dokumen K3'
                  : `Belum ada ${activeKind === 'TEMPLATE' ? 'template' : 'arsip'} yang sesuai filter`}
              </h3>
              <p className="text-xs text-muted">
                {summary.total === 0
                  ? 'Tambah template dokumen atau arsip dokumen pertama untuk proyek ini.'
                  : 'Ubah kata kunci pencarian atau kategori, atau tambah dokumen baru.'}
              </p>
            </div>
            {!isReadOnly && (
              <button
                type="button"
                onClick={() => onOpenAddModal(activeKind)}
                className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white px-4 py-2 rounded-md text-xs font-medium transition cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>{addLabel}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-paper-3 bg-paper text-xs font-semibold text-muted">
                  <th className="py-3 px-5">Judul &amp; Deskripsi</th>
                  <th className="py-3 px-4 whitespace-nowrap">Jenis</th>
                  <th className="py-3 px-4">Berkas</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-3 text-xs">
                {filteredDocs.map((doc) => {
                  const catMeta = getK3DocCategoryMeta(doc.category);
                  const hasAttachment = Boolean(
                    doc.fileData && isSafeK3AttachmentDataUrl(doc.fileData)
                  );
                  const attachmentMeta = hasAttachment
                    ? getK3AttachmentMeta(doc.fileName, doc.fileData)
                    : null;
                  const attachmentSize = hasAttachment ? formatBase64DataUrlSize(doc.fileData) : '';
                  const isUploadingThisRow = uploadingDocNumber === doc.docNumber;

                  return (
                    <tr
                      key={doc.docNumber}
                      className="hover:bg-paper/80 transition-colors align-top"
                    >
                      <td className="py-4 px-5 min-w-[260px] max-w-md">
                        <button
                          type="button"
                          onClick={() => onOpenDetailModal(doc.docNumber)}
                          className="text-left font-medium text-ink hover:text-accent-deep transition cursor-pointer leading-snug"
                        >
                          {doc.title}
                        </button>
                        {doc.description ? (
                          <p className="text-xs text-muted mt-1 leading-relaxed line-clamp-2">
                            {doc.description}
                          </p>
                        ) : (
                          <p className="text-xs text-muted mt-1 italic">
                            Belum ada deskripsi singkat.
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className="inline-block max-w-[160px] truncate align-middle font-medium text-accent-deep"
                          title={catMeta.shortLabel}
                        >
                          {catMeta.shortLabel}
                        </span>
                      </td>

                      <td className="py-4 px-4 min-w-[180px]">
                        {hasAttachment && attachmentMeta ? (
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-1.5 py-0.5 rounded text-xs font-semibold shrink-0 ${attachmentMeta.toneClass}`}
                            >
                              {attachmentMeta.badge}
                            </span>
                            <span className="truncate max-w-[180px] text-ink">
                              {doc.fileName}
                            </span>
                            {attachmentSize && (
                              <span className="text-muted tabular-nums shrink-0">
                                ({attachmentSize})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted">Belum ada berkas</span>
                        )}
                      </td>

                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {hasAttachment ? (
                            <a
                              href={doc.fileData}
                              download={doc.fileName || 'dokumen-k3'}
                              title={`Unduh ${doc.fileName || 'dokumen'}`}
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
