import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  Loader2,
  MapPin,
  Paperclip,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {
  addDaysIso,
  computeK3DocValidity,
  dataUrlToBlobUrl,
  formatBase64DataUrlSize,
  formatShortIdDate,
  getK3AttachmentMeta,
  getTodayIsoDate,
  isSafeK3AttachmentDataUrl,
  K3_ATTACHMENT_ACCEPT,
  K3_DOC_CATEGORY_META,
  readK3AttachmentFile,
  shortZoneNames,
} from '../data/initialData';
import type { K3DocumentRecord } from '../types/hse';

interface K3DocumentDetailModalProps {
  documentItem: K3DocumentRecord | null;
  approverName: string;
  isReadOnly?: boolean;
  onClose: () => void;
  onUpdateStatus: (
    docNumber: string,
    updates: {
      status: K3DocumentRecord['status'];
      approvedBy?: string;
      validUntil?: string;
    },
    successMessage: string
  ) => Promise<void> | void;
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
  approverName,
  isReadOnly = false,
  onClose,
  onUpdateStatus,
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

  const catMeta = K3_DOC_CATEGORY_META[documentItem.category];
  const validity = computeK3DocValidity(documentItem);
  const attachmentMeta = hasSafeAttachment
    ? getK3AttachmentMeta(documentItem.fileName, documentItem.fileData)
    : null;
  const attachmentSize = hasSafeAttachment ? formatBase64DataUrlSize(documentItem.fileData) : '';
  const isImageAttachment = attachmentMeta?.kind === 'image';
  const isPdfAttachment = attachmentMeta?.kind === 'pdf';

  const statusTone =
    validity.effectiveStatus === 'EXPIRED'
      ? 'text-[#D93025]'
      : validity.effectiveStatus === 'REVIEW' || validity.isExpiringSoon
        ? 'text-[#E37400]'
        : 'text-[#1E8E3E]';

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

  const handleApproveAndActivate = async () => {
    if (isReadOnly || busy) return;
    setBusy(true);
    try {
      const nextValidUntil =
        validity.daysRemaining !== null && validity.daysRemaining < 0
          ? addDaysIso(getTodayIsoDate(), documentItem.category === 'PTW' ? 7 : 30)
          : documentItem.validUntil;
      await onUpdateStatus(
        documentItem.docNumber,
        {
          status: 'ACTIVE',
          approvedBy: approverName || documentItem.approvedBy || 'Admin HSE PT. DMT',
          validUntil: nextValidUntil,
        },
        `Dokumen ${documentItem.docNumber} telah disahkan dan berstatus Aktif.`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleExtendValidity = async () => {
    if (isReadOnly || busy) return;
    setBusy(true);
    try {
      const days = documentItem.category === 'PTW' ? 7 : 30;
      const nextValidUntil = addDaysIso(getTodayIsoDate(), days);
      await onUpdateStatus(
        documentItem.docNumber,
        {
          status: 'ACTIVE',
          validUntil: nextValidUntil,
          approvedBy: approverName || documentItem.approvedBy || 'Admin HSE PT. DMT',
        },
        `Masa berlaku ${documentItem.docNumber} diperpanjang +${days} hari hingga ${formatShortIdDate(nextValidUntil)}.`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleMarkReview = async () => {
    if (isReadOnly || busy) return;
    setBusy(true);
    try {
      await onUpdateStatus(
        documentItem.docNumber,
        { status: 'REVIEW' },
        `Dokumen ${documentItem.docNumber} ditandai Perlu Review.`
      );
    } finally {
      setBusy(false);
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

  const handleDownloadSummaryText = () => {
    const lines = [
      `DOKUMEN K3 — PT. DAYA MULIA TURANGGA (PT. DMT)`,
      `====================================================`,
      `Nomor Dokumen : ${documentItem.docNumber} (${documentItem.revision || 'Rev. 00'})`,
      `Kategori      : ${catMeta.label}`,
      `Judul         : ${documentItem.title}`,
      `Status        : ${validity.statusLabel} (${validity.validityLabel})`,
      `Zona Proyek   : ${shortZoneNames[documentItem.zone]}`,
      `Lokasi Kerja  : ${documentItem.workLocation || '-'}`,
      `Tanggal Terbit: ${formatShortIdDate(documentItem.issueDate)}`,
      `Berlaku s/d   : ${documentItem.validUntil ? formatShortIdDate(documentItem.validUntil) : 'Berlaku Tetap'}`,
      `Disusun Oleh  : ${documentItem.preparedBy || '-'}`,
      `Disahkan Oleh : ${documentItem.approvedBy || '-'}`,
      `Lampiran File : ${documentItem.fileName || 'Belum ada file'}`,
      ``,
      `RINGKASAN LINGKUP & BAHAYA:`,
      documentItem.summary || '-',
      ``,
      `POIN PENGENDALIAN BAHAYA / CHECKLIST K3:`,
      ...(documentItem.keyControls.length > 0
        ? documentItem.keyControls.map((ctrl, idx) => `${idx + 1}. ${ctrl}`)
        : ['-']),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${documentItem.docNumber}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#202124]/45 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="k3doc-detail-title"
    >
      <div
        className="bg-white rounded-[28px] border border-[#E8EAED] shadow-[var(--shadow-float)] w-full max-w-2xl my-6 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-6 py-5 border-b border-[#F1F3F4] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <span className="font-mono font-semibold text-[#1967D2] tabular-nums">
                {documentItem.docNumber}
              </span>
              <span className="text-[#DADCE0]" aria-hidden="true">
                ·
              </span>
              <span className="font-medium text-[#3C4043]">{catMeta.label}</span>
              <span className="text-[#DADCE0]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#5F6368]">{documentItem.revision || 'Rev. 00'}</span>
            </div>
            <h3
              id="k3doc-detail-title"
              className="font-display text-lg font-semibold text-[#202124] leading-snug"
            >
              {documentItem.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[#5F6368] hover:bg-[#F1F3F4] hover:text-[#202124] transition cursor-pointer shrink-0"
            aria-label="Tutup detail dokumen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Document Sheet */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Status & Validity Strip */}
          <div className="bg-[#F8F9FA] rounded-2xl border border-[#E8EAED] p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <span className="text-[11px] text-[#5F6368]">Status Dokumen</span>
              <div className={`flex items-center gap-1.5 font-semibold ${statusTone}`}>
                {validity.effectiveStatus === 'EXPIRED' ? (
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                ) : validity.effectiveStatus === 'REVIEW' || validity.isExpiringSoon ? (
                  <Clock className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>{validity.statusLabel}</span>
              </div>
              <p className="text-[11px] text-[#5F6368] tabular-nums">{validity.validityLabel}</p>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-[#5F6368]">Tanggal &amp; Masa Berlaku</span>
              <p className="font-medium text-[#202124] tabular-nums">
                Terbit: {formatShortIdDate(documentItem.issueDate)}
              </p>
              <p className="text-[11px] text-[#5F6368] tabular-nums">
                Berlaku s/d:{' '}
                {documentItem.validUntil
                  ? formatShortIdDate(documentItem.validUntil)
                  : 'Selama Proyek'}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-[#5F6368]">Lokasi &amp; Penanggung Jawab</span>
              <p className="font-medium text-[#202124] flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#5F6368] shrink-0" />
                <span className="truncate">
                  {documentItem.workLocation || shortZoneNames[documentItem.zone]}
                </span>
              </p>
              <p className="text-[11px] text-[#5F6368] flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-[#5F6368] shrink-0" />
                <span className="truncate">{documentItem.approvedBy || 'Belum disahkan'}</span>
              </p>
            </div>
          </div>

          {/* Summary */}
          <div className="space-y-1.5">
            <h4 className="font-display text-xs font-semibold text-[#202124]">
              Ringkasan Lingkup Pekerjaan &amp; Potensi Bahaya
            </h4>
            <p className="text-xs text-[#3C4043] leading-relaxed">
              {documentItem.summary || 'Tidak ada ringkasan tambahan yang dicatat.'}
            </p>
            <p className="text-[11px] text-[#5F6368] pt-1">
              Zona: {shortZoneNames[documentItem.zone]} · Disusun oleh: {documentItem.preparedBy}
            </p>
          </div>

          {/* Key Controls / Checklist Items */}
          <div className="space-y-2.5 pt-4 border-t border-[#F1F3F4]">
            <h4 className="font-display text-xs font-semibold text-[#202124]">
              Poin Pengendalian Bahaya / Item Checklist ({documentItem.keyControls.length})
            </h4>
            {documentItem.keyControls.length === 0 ? (
              <p className="text-xs text-[#5F6368]">Belum ada poin pengendalian yang dicatat.</p>
            ) : (
              <ol className="space-y-2">
                {documentItem.keyControls.map((control, idx) => (
                  <li
                    key={`${documentItem.docNumber}-ctrl-${idx}`}
                    className="flex items-start gap-3 text-xs text-[#202124] leading-relaxed"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#E8F0FE] text-[#1967D2] font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="flex-1">{control}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* File Attachment Upload, Preview & Download Section */}
          <div className="space-y-3 pt-4 border-t border-[#F1F3F4]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-xs font-semibold text-[#202124] flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-[#1967D2]" />
                <span>Lampiran Berkas Dokumen K3</span>
              </h4>

              {!isReadOnly && hasSafeAttachment && (
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    disabled={uploadingFile || busy}
                    onClick={() => replaceInputRef.current?.click()}
                    className="inline-flex items-center gap-1 font-medium text-[#1967D2] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${uploadingFile ? 'animate-spin' : ''}`} />
                    <span>Ganti Berkas</span>
                  </button>
                  <button
                    type="button"
                    disabled={uploadingFile || busy}
                    onClick={handleRemoveAttachment}
                    className="inline-flex items-center gap-1 font-medium text-[#D93025] hover:underline cursor-pointer disabled:opacity-50"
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
                <div className="rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold tracking-wide shrink-0 ${attachmentMeta.toneClass}`}
                    >
                      {attachmentMeta.badge}
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium text-[#202124] truncate">
                        {documentItem.fileName || `${documentItem.docNumber}`}
                      </p>
                      <p className="text-[11px] text-[#5F6368] tabular-nums">
                        {attachmentSize ? `${attachmentSize} · ` : ''}Tersimpan di Cloud Firestore
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isPdfAttachment && pdfBlobUrl && (
                      <button
                        type="button"
                        onClick={() => setShowPdfPreview((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#DADCE0] hover:bg-[#F1F3F4] text-xs font-medium text-[#3C4043] transition cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{showPdfPreview ? 'Tutup Pratinjau' : 'Pratinjau PDF'}</span>
                      </button>
                    )}
                    <a
                      href={pdfBlobUrl || documentItem.fileData}
                      download={documentItem.fileName || documentItem.docNumber}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium transition whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh Berkas</span>
                    </a>
                  </div>
                </div>

                {isImageAttachment && (
                  <div className="rounded-2xl border border-[#E8EAED] overflow-hidden bg-[#F8F9FA]">
                    <img
                      src={documentItem.fileData}
                      alt={documentItem.fileName || documentItem.title}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-80 object-contain mx-auto"
                    />
                  </div>
                )}

                {isPdfAttachment && showPdfPreview && pdfBlobUrl && (
                  <div className="rounded-2xl border border-[#E8EAED] overflow-hidden bg-[#F8F9FA]">
                    <iframe
                      src={pdfBlobUrl}
                      title={documentItem.fileName || documentItem.title}
                      className="w-full h-96 border-0"
                    />
                  </div>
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
                className={`flex flex-col items-center justify-center gap-2 border border-dashed rounded-2xl px-5 py-6 text-center transition cursor-pointer ${
                  isDragging
                    ? 'border-[#1A73E8] bg-[#E8F0FE]/60 text-[#1967D2]'
                    : 'border-[#BDC1C6] hover:border-[#1A73E8] bg-[#F8F9FA] hover:bg-[#E8F0FE]/30 text-[#5F6368]'
                }`}
              >
                {uploadingFile ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-[#1A73E8]" />
                    <span className="text-xs font-medium text-[#1967D2]">
                      Mengunggah berkas ke Cloud Firestore...
                    </span>
                  </>
                ) : (
                  <>
                    <div className="w-9 h-9 rounded-full bg-white border border-[#E8EAED] text-[#1A73E8] flex items-center justify-center">
                      <Upload className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-medium text-[#202124]">
                        Klik untuk pilih file atau tarik &amp; lepas ke sini
                      </p>
                      <p className="text-[11px] text-[#5F6368]">
                        PDF, Word (.doc/.docx), Excel (.xls/.xlsx), CSV/TXT maks. 500 KB · Foto Scan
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
              <div className="rounded-2xl border border-[#E8EAED] bg-[#F8F9FA] px-4 py-3 flex items-center gap-2.5 text-xs text-[#5F6368]">
                <FileText className="w-4 h-4 text-[#80868B] shrink-0" />
                <span>Belum ada berkas lampiran pada dokumen ini.</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#F1F3F4] bg-[#F8F9FA] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleDownloadSummaryText}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#F1F3F4] border border-[#DADCE0] text-xs font-medium text-[#3C4043] transition cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh Ringkasan</span>
          </button>

          {!isReadOnly && (
            <div className="flex flex-wrap items-center gap-2">
              {confirmDelete ? (
                <>
                  <button
                    type="button"
                    disabled={busy || uploadingFile}
                    onClick={() => setConfirmDelete(false)}
                    className="px-3.5 py-2 rounded-full text-xs font-medium text-[#5F6368] hover:bg-[#E8EAED] transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={busy || uploadingFile}
                    onClick={handleConfirmDelete}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D93025] hover:bg-[#B3261E] text-white text-xs font-medium transition cursor-pointer disabled:opacity-60"
                  >
                    {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Konfirmasi Hapus</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={busy || uploadingFile}
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium text-[#D93025] hover:bg-[#FCE8E6] transition cursor-pointer"
                    title="Hapus dokumen K3"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>

                  {validity.effectiveStatus === 'ACTIVE' && (
                    <button
                      type="button"
                      disabled={busy || uploadingFile}
                      onClick={handleMarkReview}
                      className="px-3.5 py-2 rounded-full bg-white hover:bg-[#FEF7E0] border border-[#DADCE0] text-xs font-medium text-[#3C4043] transition cursor-pointer whitespace-nowrap"
                    >
                      Tandai Review
                    </button>
                  )}

                  {validity.effectiveStatus !== 'ACTIVE' ? (
                    <button
                      type="button"
                      disabled={busy || uploadingFile}
                      onClick={handleApproveAndActivate}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1E8E3E] hover:bg-[#137333] text-white text-xs font-medium transition cursor-pointer whitespace-nowrap disabled:opacity-60"
                    >
                      {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Sahkan &amp; Aktifkan</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy || uploadingFile}
                      onClick={handleExtendValidity}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-medium transition cursor-pointer whitespace-nowrap disabled:opacity-60"
                    >
                      {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <CalendarClock className="w-3.5 h-3.5" />
                      <span>
                        Perpanjang +{documentItem.category === 'PTW' ? '7' : '30'} Hari
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
