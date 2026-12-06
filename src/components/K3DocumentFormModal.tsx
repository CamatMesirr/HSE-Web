import React, { useEffect, useState } from 'react';
import { FilePlus2, FileText, Loader2, Paperclip, Trash2, Upload, X } from 'lucide-react';
import {
  formatBase64DataUrlSize,
  getK3AttachmentMeta,
  K3_ATTACHMENT_ACCEPT,
  K3_DOC_CATEGORY_SUGGESTIONS,
  readK3AttachmentFile,
} from '../data/initialData';
import type { K3DocCategory, K3DocKind, K3DocumentRecord, ZoneKey } from '../types/hse';
import { ModalTransition } from './motion/modal-transition';

interface K3DocumentFormModalProps {
  isOpen: boolean;
  currentZone: ZoneKey;
  /** Jenis yang sudah dipilih di tab aktif saat form dibuka untuk tambah baru. */
  defaultKind: K3DocKind;
  /** Bila diisi, form berada dalam mode ubah dokumen yang sudah ada. */
  editingDoc?: K3DocumentRecord | null;
  onClose: () => void;
  onSubmit: (newDoc: K3DocumentRecord) => Promise<void> | void;
  onUpdate?: (
    docNumber: string,
    updates: {
      kind: K3DocKind;
      category: K3DocCategory;
      title: string;
      description: string;
      fileName: string;
      fileData: string;
    }
  ) => Promise<void> | void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const KIND_COPY: Record<
  K3DocKind,
  { tabLabel: string; formTitle: string; subtitle: string; descLabel: string; descPlaceholder: string }
> = {
  TEMPLATE: {
    tabLabel: 'Template Dokumen',
    formTitle: 'Tambah Template Dokumen',
    subtitle: 'Format kosong yang bisa dipakai ulang untuk pekerjaan berikutnya.',
    descLabel: 'Deskripsi singkat',
    descPlaceholder:
      'Contoh: Format baku JSA untuk pekerjaan ketinggian — diisi per pekerjaan sebelum kerja dimulai.',
  },
  ARCHIVE: {
    tabLabel: 'Arsip Dokumen',
    formTitle: 'Tambah Arsip Dokumen',
    subtitle: 'Dokumen yang sudah terisi dan pernah digunakan di lapangan.',
    descLabel: 'Deskripsi singkat — untuk apa dan pekerjaan apa',
    descPlaceholder:
      'Contoh: JSA yang dipakai untuk pemasangan guardrail jembatan STA 15+800 pada pekerjaan erection girder.',
  },
};

/** Id internal dokumen baru (tidak ditampilkan ke pengguna). */
const generateDocId = () =>
  `K3-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

export const K3DocumentFormModal: React.FC<K3DocumentFormModalProps> = ({
  isOpen,
  currentZone,
  defaultKind,
  editingDoc = null,
  onClose,
  onSubmit,
  onUpdate,
  onNotify,
}) => {
  const [kind, setKind] = useState<K3DocKind>('TEMPLATE');
  // Jenis dokumen diisi manual (teks bebas); default kosong, bukan 'JSA'.
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileData, setFileData] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isEditing = Boolean(editingDoc);

  useEffect(() => {
    if (!isOpen) return;
    if (editingDoc) {
      setKind(editingDoc.kind === 'TEMPLATE' ? 'TEMPLATE' : 'ARCHIVE');
      setCategory(editingDoc.category);
      setTitle(editingDoc.title);
      setDescription(editingDoc.description || '');
      setFileName(editingDoc.fileName || '');
      setFileData(editingDoc.fileData || '');
    } else {
      setKind(defaultKind);
      setCategory('JSA');
      setTitle('');
      setDescription('');
      setFileName('');
      setFileData('');
    }
    setIsDragging(false);
    setUploadingFile(false);
    setSubmitting(false);
  }, [isOpen, defaultKind, editingDoc]);


  const copy = KIND_COPY[kind];

  const processSelectedFile = async (file: File) => {
    setUploadingFile(true);
    try {
      const result = await readK3AttachmentFile(file);
      setFileName(result.fileName);
      setFileData(result.dataUrl);
      setTitle((prev) => {
        if (prev.trim()) return prev;
        const baseName = result.fileName
          .replace(/\.[^.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim();
        return baseName.slice(0, 160);
      });
      onNotify(`Berkas "${result.fileName}" (${result.sizeLabel}) siap disimpan.`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membaca berkas.', 'error');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file || uploadingFile) return;
    await processSelectedFile(file);
  };

  const attachmentMeta = fileName && fileData ? getK3AttachmentMeta(fileName, fileData) : null;
  const attachmentSize = fileData ? formatBase64DataUrlSize(fileData) : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || uploadingFile) return;

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      onNotify('Judul dokumen K3 wajib diisi.', 'error');
      return;
    }
    const cleanCategory = category.trim();
    if (!cleanCategory) {
      onNotify('Jenis dokumen K3 wajib diisi.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing && editingDoc && onUpdate) {
        await onUpdate(editingDoc.docNumber, {
          kind,
          category: cleanCategory,
          title: cleanTitle,
          description: description.trim(),
          fileName,
          fileData,
        });
      } else {
        await onSubmit({
          docNumber: generateDocId(),
          kind,
          category: cleanCategory,
          title: cleanTitle,
          zone: currentZone,
          description: description.trim(),
          fileName,
          fileData,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalTransition
      isOpen={isOpen}
      overlayClassName="fixed inset-0 z-50 bg-ink/45 flex items-center justify-center p-4 overflow-y-auto"
      panelClassName="bg-paper-2 rounded-xl border border-rule shadow-[var(--shadow-float)] w-full max-w-2xl my-6 overflow-hidden flex flex-col max-h-[90vh]"
      labelledBy="k3doc-form-title"
      onOverlayClick={onClose}
      onPanelClick={(e) => e.stopPropagation()}
    >
        {/* Header */}
        <div className="px-6 py-5 border-b border-paper-3 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <FilePlus2 className="w-5 h-5 text-accent-deep shrink-0" />
            <div>
              <h3 id="k3doc-form-title" className="text-base font-semibold text-ink">
                {isEditing ? 'Ubah Dokumen K3' : copy.formTitle}
              </h3>
              <p className="text-xs text-muted">{copy.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-muted hover:bg-paper-3 hover:text-ink transition cursor-pointer"
            aria-label="Tutup form"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Jenis dokumen */}
          <div>
            <span className="block text-xs font-medium text-ink-2 mb-1.5">Jenis Dokumen</span>
            <div className="inline-flex bg-paper-3 p-1 rounded-md gap-1">
              {(['TEMPLATE', 'ARCHIVE'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setKind(option)}
                  aria-pressed={kind === option}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                    kind === option
                      ? 'bg-paper-2 text-ink shadow-[0_1px_2px_rgba(27,31,28,0.12)]'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {KIND_COPY[option].tabLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label htmlFor="k3doc-category" className="block text-xs font-medium text-ink-2 mb-1.5">
                Jenis Dokumen K3
              </label>
              <input
                id="k3doc-category"
                type="text"
                required
                maxLength={50}
                list="k3doc-category-suggestions"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Contoh: Laporan Bulanan K3, JSA, atau Izin Kerja"
                className="w-full bg-paper border border-rule focus:bg-paper-2 focus:border-accent rounded-xl px-3 py-2 text-xs font-medium text-ink focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
              <datalist id="k3doc-category-suggestions">
                {K3_DOC_CATEGORY_SUGGESTIONS.map((suggestion) => (
                  <option key={suggestion} value={suggestion} />
                ))}
              </datalist>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="k3doc-title" className="block text-xs font-medium text-ink-2 mb-1.5">
                Judul Dokumen
              </label>
              <input
                id="k3doc-title"
                type="text"
                required
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  kind === 'ARCHIVE'
                    ? 'Contoh: JSA Pemasangan Guardrail Jembatan STA 15+800'
                    : 'Contoh: Template JSA Pekerjaan Ketinggian'
                }
                className="w-full bg-paper border border-rule focus:bg-paper-2 focus:border-accent rounded-xl px-3.5 py-2.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="k3doc-description" className="block text-xs font-medium text-ink-2 mb-1.5">
              {copy.descLabel}
            </label>
            <textarea
              id="k3doc-description"
              rows={3}
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={copy.descPlaceholder}
              className="w-full bg-paper border border-rule focus:bg-paper-2 focus:border-accent rounded-xl px-3.5 py-2.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 resize-none"
            />
          </div>

          {/* File Attachment Upload (Drag & Drop + Browse) */}
          <div className="pt-2 border-t border-paper-3">
            <label className="block text-xs font-medium text-ink-2 mb-2">
              Upload Dokumen (PDF, Word, Excel, CSV/TXT maks. 500 KB — Foto Scan JPG/PNG)
            </label>
            {fileName && attachmentMeta ? (
              <div className="bg-paper border border-rule rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0 text-xs text-ink">
                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-semibold tracking-normal shrink-0 ${attachmentMeta.toneClass}`}
                    >
                      {attachmentMeta.badge}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium flex items-center gap-1">
                        <Paperclip className="w-3.5 h-3.5 text-accent-deep shrink-0" />
                        <span className="truncate">{fileName}</span>
                      </p>
                      <p className="text-xs text-muted tabular-nums">
                        {attachmentSize || 'Siap diunggah ke Cloud Firestore'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 text-xs">
                    <label className="inline-flex items-center gap-1 font-medium text-accent-deep hover:underline cursor-pointer">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Ganti</span>
                      <input
                        type="file"
                        accept={K3_ATTACHMENT_ACCEPT}
                        onChange={handleFileChange}
                        className="hidden"
                        disabled={uploadingFile}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setFileName('');
                        setFileData('');
                      }}
                      className="inline-flex items-center gap-1 font-medium text-danger hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>

                {attachmentMeta.kind === 'image' && fileData && (
                  <div className="rounded-xl border border-rule overflow-hidden bg-paper-2">
                    <img
                      src={fileData}
                      alt={fileName}
                      className="w-full max-h-40 object-contain mx-auto"
                    />
                  </div>
                )}
              </div>
            ) : (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center gap-1.5 border border-dashed rounded-xl px-4 py-5 text-center transition cursor-pointer ${
                  isDragging
                    ? 'border-accent bg-accent-soft/60 text-accent-deep'
                    : 'border-rule-strong hover:border-accent bg-paper hover:bg-accent-soft/30 text-muted'
                }`}
              >
                {uploadingFile ? (
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-accent-deep">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memproses &amp; mengompresi berkas...</span>
                  </div>
                ) : (
                  <>
                    <Upload className="w-4 h-4 text-accent-deep" />
                    <p className="text-xs font-medium text-ink">
                      Klik untuk pilih file atau tarik &amp; lepas ke area ini
                    </p>
                    <p className="text-xs text-muted">
                      Mendukung PDF, Word (.doc/.docx), Excel (.xls/.xlsx), CSV/TXT &amp; Foto Scan
                      (JPG/PNG)
                    </p>
                  </>
                )}
                <input
                  type="file"
                  accept={K3_ATTACHMENT_ACCEPT}
                  onChange={handleFileChange}
                  className="hidden"
                  disabled={uploadingFile}
                />
              </label>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-paper-3 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md text-xs font-medium text-muted hover:bg-paper-3 transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingFile}
              className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white px-5 py-2 rounded-md text-xs font-medium transition cursor-pointer disabled:opacity-60 active:scale-[0.98]"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? 'Menyimpan...' : isEditing ? 'Simpan Perubahan' : 'Simpan Dokumen'}</span>
            </button>
          </div>
        </form>
    </ModalTransition>
  );
};
