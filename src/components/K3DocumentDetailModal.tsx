import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  FileText,
  Loader2,
  Paperclip,
  Pencil,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  dataUrlToBlobUrl,
  formatBase64DataUrlSize,
  getK3AttachmentMeta,
  isSafeK3AttachmentDataUrl,
  K3_ATTACHMENT_ACCEPT,
  getK3DocCategoryMeta,
  readK3AttachmentFile,
} from '../data/initialData';
import type { K3DocumentRecord } from '../types/hse';
import { ModalTransition } from './motion/modal-transition';

interface K3DocumentDetailModalProps {
  documentItem: K3DocumentRecord | null;
  isReadOnly?: boolean;
  onClose: () => void;
  onEdit: (doc: K3DocumentRecord) => void;
  onUploadAttachment: (
    docNumber: string,
    fileName: string,
    fileData: string
  ) => Promise<void> | void;
  onDelete: (docNumber: string) => Promise<void> | void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export const K3DocumentDetailModal: React.FC<K3DocumentDetailModalProps> = ({
  documentItem,
  isReadOnly = false,
  onClose,
  onEdit,
  onUploadAttachment,
  onDelete,
  onNotify,
}) => {
  const [busy, setBusy] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setConfirmDelete(false);
    setBusy(false);
    setUploadingFile(false);
    setIsDragging(false);
    setShowPdfPreview(false);
  }, [documentItem?.docNumber]);

  const hasSafeAttachment = Boolean(
    documentItem?.fileData && isSafeK3AttachmentDataUrl(documentItem.fileData)
  );

  const pdfBlobUrl = useMemo(() => {
    if (!documentItem?.fileData || !hasSafeAttachment) return null;
    if (!documentItem.fileData.startsWith('data:application/pdf')) return null;
    return dataUrlToBlobUrl(documentItem.fileData);
  }, [documentItem?.fileData, hasSafeAttachment]);

  useEffect(() => {
    return () => {
      if (pdfBlobUrl) {
        URL.revokeObjectURL(pdfBlobUrl);
      }
    };
  }, [pdfBlobUrl]);

  if (!documentItem) return null;

  const catMeta = getK3DocCategoryMeta(documentItem.category);
  const isTemplate = documentItem.kind === 'TEMPLATE';
  const attachmentMeta = hasSafeAttachment
    ? getK3AttachmentMeta(documentItem.fileName, documentItem.fileData)
    : null;
  const attachmentSize = hasSafeAttachment ? formatBase64DataUrlSize(documentItem.fileData) : '';
  const isImageAttachment = attachmentMeta?.kind === 'image';
  const isPdfAttachment = attachmentMeta?.kind === 'pdf';

  const processFileUpload = async (file: File) => {
    if (isReadOnly || uploadingFile || busy) return;
    setUploadingFile(true);
    try {
      const result = await readK3AttachmentFile(file);
      await onUploadAttachment(documentItem.docNumber, result.fileName, result.dataUrl);
      setShowPdfPreview(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengunggah berkas.', 'error');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFileUpload(file);
    e.target.value = '';
  };

  const handleDropFile = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processFileUpload(file);
  };

  const handleRemoveAttachment = async () => {
    if (isReadOnly || uploadingFile || busy) return;
    setUploadingFile(true);
    try {
      await onUploadAttachment(documentItem.docNumber, '', '');
      setShowPdfPreview(false);
    } finally {
      setUploadingFile(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (isReadOnly || busy) return;
    setBusy(true);
    try {
      await onDelete(documentItem.docNumber);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalTransition
      isOpen={!!documentItem}
      overlayClassName="fixed inset-0 z-50 bg-ink/45 flex items-center justify-center p-4 overflow-y-auto"
      panelClassName="bg-paper-2 rounded-xl border border-rule shadow-[var(--shadow-float)] w-full max-w-2xl my-6 overflow-hidden flex flex-col max-h-[90vh]"
      labelledBy="k3doc-detail-title"
      onOverlayClick={onClose}
      onPanelClick={(e) => e.stopPropagation()}
    >
        {/* Top Bar */}
        <div className="px-6 py-5 border-b border-paper-3 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded-md bg-accent-soft text-accent-deep font-semibold">
                {isTemplate ? 'Template Dokumen' : 'Arsip Dokumen'}
              </span>
              <span className="font-medium text-ink-2">{catMeta.label}</span>
            </div>
            <h3 id="k3doc-detail-title" className="text-lg font-semibold text-ink leading-snug">
              {documentItem.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-muted hover:bg-paper-3 hover:text-ink transition cursor-pointer shrink-0"
            aria-label="Tutup detail dokumen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Deskripsi singkat */}
          <div className="space-y-1.5">
            <h4 className="text-xs font-semibold text-ink">
              {isTemplate
                ? 'Deskripsi singkat'
                : 'Deskripsi singkat — untuk apa dan pekerjaan apa'}
            </h4>
            <p className="text-xs text-ink-2 leading-relaxed">
              {documentItem.description || 'Tidak ada deskripsi yang dicatat.'}
            </p>
          </div>

          {/* File Attachment Preview & Download */}
          <div className="space-y-3 pt-4 border-t border-paper-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-ink flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-accent-deep" />
                <span>Berkas Dokumen</span>
              </h4>

              {!isReadOnly && hasSafeAttachment && (
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    disabled={uploadingFile || busy}
                    onClick={() => replaceInputRef.current?.click()}
                    className="inline-flex items-center gap-1 font-medium text-accent-deep hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${uploadingFile ? 'animate-spin' : ''}`} />
                    <span>Ganti Berkas</span>
                  </button>
                  <button
                    type="button"
                    disabled={uploadingFile || busy}
                    onClick={handleRemoveAttachment}
                    className="inline-flex items-center gap-1 font-medium text-danger hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              )}
            </div>

            {/* Hidden input for Replace File action */}
            {!isReadOnly && (
              <input
                ref={replaceInputRef}
                type="file"
                accept={K3_ATTACHMENT_ACCEPT}
                onChange={handleFileInputChange}
                className="hidden"
                disabled={uploadingFile || busy}
              />
            )}

            {hasSafeAttachment && attachmentMeta ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-rule bg-paper px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`px-2 py-1 rounded-md text-xs font-semibold tracking-normal shrink-0 ${attachmentMeta.toneClass}`}
                    >
                      {attachmentMeta.badge}
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium text-ink truncate">
                        {documentItem.fileName || 'Berkas dokumen'}
                      </p>
                      <p className="text-xs text-muted tabular-nums">
                        {attachmentSize ? `${attachmentSize} — ` : ''}Tersimpan di Cloud Firestore
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isPdfAttachment && pdfBlobUrl && (
                      <button
                        type="button"
                        onClick={() => setShowPdfPreview((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-paper-2 border border-rule hover:bg-paper-3 text-xs font-medium text-ink-2 transition cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{showPdfPreview ? 'Tutup Pratinjau' : 'Pratinjau PDF'}</span>
                      </button>
                    )}
                    <a
                      href={pdfBlobUrl || documentItem.fileData}
                      download={documentItem.fileName || 'dokumen-k3'}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-medium transition whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh Berkas</span>
                    </a>
                  </div>
                </div>

                {isImageAttachment && (
                  <div className="rounded-xl border border-rule overflow-hidden bg-paper">
                    <img
                      src={documentItem.fileData}
                      alt={documentItem.fileName || documentItem.title}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-80 object-contain mx-auto"
                    />
                  </div>
                )}

                {isPdfAttachment && showPdfPreview && pdfBlobUrl && (
                  <div className="rounded-xl border border-rule overflow-hidden bg-paper">
                    <iframe
                      src={pdfBlobUrl}
                      title={documentItem.fileName || documentItem.title}
                      className="w-full h-96 border-0"
                    />
                  </div>
                )}

                {!isImageAttachment && !isPdfAttachment && (
                  <p className="text-xs text-muted">
                    Pratinjau tidak tersedia untuk format ini — unduh berkas untuk membukanya.
                  </p>
                )}
              </div>
            ) : !isReadOnly ? (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDropFile}
                className={`flex flex-col items-center justify-center gap-2 border border-dashed rounded-xl px-5 py-6 text-center transition cursor-pointer ${
                  isDragging
                    ? 'border-accent bg-accent-soft/60 text-accent-deep'
                    : 'border-rule-strong hover:border-accent bg-paper hover:bg-accent-soft/30 text-muted'
                }`}
              >
                {uploadingFile ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-accent-deep" />
                    <span className="text-xs font-medium text-accent-deep">
                      Mengunggah berkas ke Cloud Firestore...
                    </span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 text-accent-deep" />
                    <div className="space-y-0.5">
                      <p className="text-xs font-medium text-ink">
                        Klik untuk pilih file atau tarik &amp; lepas ke sini
                      </p>
                      <p className="text-xs text-muted">
                        PDF, Word (.doc/.docx), Excel (.xls/.xlsx), CSV/TXT maks. 500 KB — Foto Scan
                        JPG/PNG otomatis dikompresi
                      </p>
                    </div>
                  </>
                )}
                <input
                  type="file"
                  accept={K3_ATTACHMENT_ACCEPT}
                  onChange={handleFileInputChange}
                  className="hidden"
                  disabled={uploadingFile || busy}
                />
              </label>
            ) : (
              <div className="rounded-xl border border-rule bg-paper px-4 py-3 flex items-center gap-2.5 text-xs text-muted">
                <FileText className="w-4 h-4 text-muted shrink-0" />
                <span>Belum ada berkas pada dokumen ini.</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-paper-3 bg-paper flex flex-wrap items-center justify-between gap-3 shrink-0">
          {!isReadOnly ? (
            <button
              type="button"
              disabled={busy || uploadingFile}
              onClick={() => onEdit(documentItem)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-paper-2 hover:bg-paper-3 border border-rule text-xs font-medium text-ink-2 transition cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Ubah Dokumen</span>
            </button>
          ) : (
            <span />
          )}

          {!isReadOnly && (
            <div className="flex flex-wrap items-center gap-2">
              {confirmDelete ? (
                <>
                  <button
                    type="button"
                    disabled={busy || uploadingFile}
                    onClick={() => setConfirmDelete(false)}
                    className="px-3.5 py-2 rounded-md text-xs font-medium text-muted hover:bg-rule transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={busy || uploadingFile}
                    onClick={handleConfirmDelete}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-danger hover:bg-danger-deep text-paper-2 text-xs font-medium transition cursor-pointer disabled:opacity-60"
                  >
                    {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Konfirmasi Hapus</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={busy || uploadingFile}
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium text-danger hover:bg-danger-soft transition cursor-pointer"
                  title="Hapus dokumen K3"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
          )}
        </div>
    </ModalTransition>
  );
};
