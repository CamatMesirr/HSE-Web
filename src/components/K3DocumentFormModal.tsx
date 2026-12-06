import React, { useEffect, useState } from 'react';
import { FilePlus2, FileText, Loader2, Paperclip, Trash2, Upload, X } from 'lucide-react';
import {
  addDaysIso,
  formatBase64DataUrlSize,
  getK3AttachmentMeta,
  getTodayIsoDate,
  K3_ATTACHMENT_ACCEPT,
  K3_DOC_CATEGORY_META,
  readK3AttachmentFile,
} from '../data/initialData';
import type { K3DocCategory, K3DocStatus, K3DocumentRecord, ZoneKey } from '../types/hse';

interface K3DocumentFormModalProps {
  isOpen: boolean;
  currentZone: ZoneKey;
  defaultPreparedBy: string;
  nextSequenceNumber: number;
  onClose: () => void;
  onSubmit: (newDoc: K3DocumentRecord) => Promise<void> | void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const CATEGORIES: K3DocCategory[] = ['JSA', 'PTW', 'CHECKLIST', 'HIRADC', 'SOP', 'TBM'];

export const K3DocumentFormModal: React.FC<K3DocumentFormModalProps> = ({
  isOpen,
  currentZone,
  defaultPreparedBy,
  nextSequenceNumber,
  onClose,
  onSubmit,
  onNotify,
}) => {
  const [category, setCategory] = useState<K3DocCategory>('JSA');
  const [docNumber, setDocNumber] = useState('');
  const [revision, setRevision] = useState('Rev. 00');
  const [title, setTitle] = useState('');
  const [zone, setZone] = useState<ZoneKey>('ALL');
  const [workLocation, setWorkLocation] = useState('');
  const [issueDate, setIssueDate] = useState(getTodayIsoDate());
  const [validUntil, setValidUntil] = useState(addDaysIso(getTodayIsoDate(), 30));
  const [preparedBy, setPreparedBy] = useState('');
  const [approvedBy, setApprovedBy] = useState('Ir. Hendra Kusuma, M.T.');
  const [status, setStatus] = useState<K3DocStatus>('ACTIVE');
  const [summary, setSummary] = useState('');
  const [controlsText, setControlsText] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileData, setFileData] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const suggestNumber = (cat: K3DocCategory, seq: number) => {
    const prefix = K3_DOC_CATEGORY_META[cat].prefix;
    return `${prefix}-${String(seq).padStart(3, '0')}`;
  };

  useEffect(() => {
    if (isOpen) {
      const today = getTodayIsoDate();
      setCategory('JSA');
      setDocNumber(suggestNumber('JSA', nextSequenceNumber));
      setRevision('Rev. 00');
      setTitle('');
      setZone(currentZone);
      setWorkLocation('');
      setIssueDate(today);
      setValidUntil(addDaysIso(today, 30));
      setPreparedBy(defaultPreparedBy || 'Tim HSE PT. DMT');
      setApprovedBy('Ir. Hendra Kusuma, M.T.');
      setStatus('ACTIVE');
      setSummary('');
      setControlsText('');
      setFileName('');
      setFileData('');
      setIsDragging(false);
      setUploadingFile(false);
      setSubmitting(false);
    }
  }, [isOpen, currentZone, defaultPreparedBy, nextSequenceNumber]);

  if (!isOpen) return null;

  const handleCategoryChange = (nextCat: K3DocCategory) => {
    setCategory(nextCat);
    setDocNumber(suggestNumber(nextCat, nextSequenceNumber));
    const today = issueDate || getTodayIsoDate();
    if (nextCat === 'PTW') {
      setValidUntil(addDaysIso(today, 7));
    } else if (nextCat === 'CHECKLIST' || nextCat === 'TBM') {
      setValidUntil(addDaysIso(today, 30));
    } else if (nextCat === 'JSA') {
      setValidUntil(addDaysIso(today, 90));
    } else {
      setValidUntil(addDaysIso(today, 180));
    }
  };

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
    const cleanDocNumber = docNumber
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '-');

    if (!cleanDocNumber || !cleanTitle) {
      onNotify('Nomor dokumen dan judul dokumen K3 wajib diisi.', 'error');
      return;
    }

    const parsedControls = controlsText
      .split('\n')
      .map((line) => line.replace(/^[-•*\d.)\s]+/, '').trim())
      .filter(Boolean)
      .slice(0, 10);

    setSubmitting(true);
    try {
      await onSubmit({
        docNumber: cleanDocNumber,
        category,
        title: cleanTitle,
        zone,
        workLocation: workLocation.trim(),
        revision: revision.trim() || 'Rev. 00',
        issueDate: issueDate || getTodayIsoDate(),
        validUntil: validUntil.trim(),
        preparedBy: preparedBy.trim() || defaultPreparedBy || 'Tim HSE PT. DMT',
        approvedBy: approvedBy.trim(),
        status,
        summary: summary.trim(),
        keyControls: parsedControls,
        fileName,
        fileData,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#28221B]/45 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="k3doc-form-title"
    >
      <div
        className="bg-paper-2 rounded-[14px] border border-[#DDD5C2] shadow-[var(--shadow-float)] w-full max-w-2xl my-6 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#EDE6D6] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-[#FBE3C8] text-[#7A4A12] flex items-center justify-center shrink-0">
              <FilePlus2 className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="k3doc-form-title"
                className="font-display text-base font-semibold text-[#28221B]"
              >
                Tambah Dokumen K3 Baru
              </h3>
              <p className="text-xs text-[#6E665C]">
                Catat JSA, Izin Kerja (PTW), Checklist, HIRADC, SOP, atau TBM proyek PT. DMT
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-[#6E665C] hover:bg-[#EDE6D6] hover:text-[#28221B] transition cursor-pointer"
            aria-label="Tutup form"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label
                htmlFor="k3doc-category"
                className="block text-xs font-medium text-[#453E36] mb-1.5"
              >
                Kategori Dokumen
              </label>
              <select
                id="k3doc-category"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as K3DocCategory)}
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] focus:bg-paper-2 focus:border-[#DF7A2E] rounded-[10px] px-3 py-2 text-xs font-medium text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {K3_DOC_CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="k3doc-number"
                className="block text-xs font-medium text-[#453E36] mb-1.5"
              >
                Nomor Dokumen
              </label>
              <input
                id="k3doc-number"
                type="text"
                required
                maxLength={40}
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                placeholder="JSA-DMT-003"
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] focus:bg-paper-2 focus:border-[#DF7A2E] rounded-[10px] px-3 py-2 text-xs font-mono text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
              />
            </div>

            <div>
              <label
                htmlFor="k3doc-revision"
                className="block text-xs font-medium text-[#453E36] mb-1.5"
              >
                Revisi &amp; Status
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  id="k3doc-revision"
                  type="text"
                  maxLength={20}
                  value={revision}
                  onChange={(e) => setRevision(e.target.value)}
                  placeholder="Rev. 00"
                  className="w-full bg-[#F6F1E7] border border-[#DDD5C2] focus:bg-paper-2 focus:border-[#DF7A2E] rounded-[10px] px-2.5 py-2 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
                />
                <select
                  aria-label="Status Dokumen"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as K3DocStatus)}
                  className="w-full bg-[#F6F1E7] border border-[#DDD5C2] focus:bg-paper-2 focus:border-[#DF7A2E] rounded-[10px] px-2 py-2 text-xs font-medium text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
                >
                  <option value="ACTIVE">Aktif</option>
                  <option value="REVIEW">Review</option>
                  <option value="EXPIRED">Arsip</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="k3doc-title"
              className="block text-xs font-medium text-[#453E36] mb-1.5"
            >
              Judul Dokumen K3
            </label>
            <input
              id="k3doc-title"
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Izin Kerja Ketinggian Pemasangan Guardrail Jembatan STA 15+800"
              className="w-full bg-[#F6F1E7] border border-[#DDD5C2] focus:bg-paper-2 focus:border-[#DF7A2E] rounded-[10px] px-3.5 py-2.5 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="k3doc-zone"
                className="block text-xs font-medium text-[#453E36] mb-1.5"
              >
                Zona Proyek
              </label>
              <select
                id="k3doc-zone"
                value={zone}
                onChange={(e) => setZone(e.target.value as ZoneKey)}
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] focus:bg-paper-2 focus:border-[#DF7A2E] rounded-[10px] px-3 py-2 text-xs font-medium text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
              >
                <option value="ALL">Seluruh Ruas Proyek Tol</option>
                <option value="EARTHWORK">STA 12+400 – Earthwork</option>
                <option value="BRIDGE">STA 15+800 – Jembatan &amp; Girder</option>
                <option value="PLANT">Batching Plant &amp; Workshop</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="k3doc-location"
                className="block text-xs font-medium text-[#453E36] mb-1.5"
              >
                Lokasi Kerja / STA Spesifik
              </label>
              <input
                id="k3doc-location"
                type="text"
                maxLength={140}
                value={workLocation}
                onChange={(e) => setWorkLocation(e.target.value)}
                placeholder="Contoh: Pier Head P15 – STA 15+850"
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] focus:bg-paper-2 focus:border-[#DF7A2E] rounded-[10px] px-3 py-2 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="k3doc-issue"
                className="block text-xs font-medium text-[#453E36] mb-1.5"
              >
                Tanggal Terbit
              </label>
              <input
                id="k3doc-issue"
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] focus:bg-paper-2 focus:border-[#DF7A2E] rounded-[10px] px-3 py-2 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
              />
            </div>

            <div>
              <label
                htmlFor="k3doc-valid"
                className="block text-xs font-medium text-[#453E36] mb-1.5"
              >
                Berlaku Sampai (Opsional)
              </label>
              <input
                id="k3doc-valid"
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] focus:bg-paper-2 focus:border-[#DF7A2E] rounded-[10px] px-3 py-2 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="k3doc-prepared"
                className="block text-xs font-medium text-[#453E36] mb-1.5"
              >
                Disusun Oleh
              </label>
              <input
                id="k3doc-prepared"
                type="text"
                required
                maxLength={120}
                value={preparedBy}
                onChange={(e) => setPreparedBy(e.target.value)}
                placeholder="Nama penyusun / pelaksana"
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] focus:bg-paper-2 focus:border-[#DF7A2E] rounded-[10px] px-3 py-2 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
              />
            </div>

            <div>
              <label
                htmlFor="k3doc-approved"
                className="block text-xs font-medium text-[#453E36] mb-1.5"
              >
                Disahkan / Diperiksa Oleh
              </label>
              <input
                id="k3doc-approved"
                type="text"
                maxLength={120}
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
                placeholder="Contoh: Ir. Hendra Kusuma, M.T."
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] focus:bg-paper-2 focus:border-[#DF7A2E] rounded-[10px] px-3 py-2 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="k3doc-summary"
              className="block text-xs font-medium text-[#453E36] mb-1.5"
            >
              Ringkasan Lingkup Pekerjaan, Potensi Bahaya &amp; APD Wajib
            </label>
            <textarea
              id="k3doc-summary"
              rows={2}
              maxLength={600}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Jelaskan lingkup pekerjaan, bahaya utama, dan APD wajib yang harus digunakan..."
              className="w-full bg-[#F6F1E7] border border-[#DDD5C2] focus:bg-paper-2 focus:border-[#DF7A2E] rounded-[10px] px-3.5 py-2.5 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 resize-none"
            />
          </div>

          <div>
            <label
              htmlFor="k3doc-controls"
              className="block text-xs font-medium text-[#453E36] mb-1.5"
            >
              Poin Pengendalian Bahaya / Item Checklist (1 poin per baris, maks. 10)
            </label>
            <textarea
              id="k3doc-controls"
              rows={4}
              value={controlsText}
              onChange={(e) => setControlsText(e.target.value)}
              placeholder={
                'Pastikan full body harness terpasang ke lifeline\nPasang barikade radius 10m di bawah area kerja\nSiagakan APAR 9 kg & kotak P3K di lokasi'
              }
              className="w-full bg-[#F6F1E7] border border-[#DDD5C2] focus:bg-paper-2 focus:border-[#DF7A2E] rounded-[10px] px-3.5 py-2.5 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
            />
          </div>

          {/* File Attachment Upload (Drag & Drop + Browse) */}
          <div className="pt-2 border-t border-[#EDE6D6]">
            <label className="block text-xs font-medium text-[#453E36] mb-2">
              Upload Berkas Dokumen K3 (PDF, Word, Excel, CSV/TXT maks. 500 KB — Foto Scan JPG/PNG)
            </label>
            {fileName && attachmentMeta ? (
              <div className="bg-[#F6F1E7] border border-[#DDD5C2] rounded-[10px] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0 text-xs text-[#28221B]">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-normal shrink-0 ${attachmentMeta.toneClass}`}
                    >
                      {attachmentMeta.badge}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium flex items-center gap-1">
                        <Paperclip className="w-3.5 h-3.5 text-[#7A4A12] shrink-0" />
                        <span className="truncate">{fileName}</span>
                      </p>
                      <p className="text-[11px] text-[#6E665C] tabular-nums">
                        {attachmentSize || 'Siap diunggah ke Cloud Firestore'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 text-xs">
                    <label className="inline-flex items-center gap-1 font-medium text-[#7A4A12] hover:underline cursor-pointer">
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
                      className="inline-flex items-center gap-1 font-medium text-[#9E2B1E] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>

                {attachmentMeta.kind === 'image' && fileData && (
                  <div className="rounded-[10px] border border-[#DDD5C2] overflow-hidden bg-paper-2">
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
                className={`flex flex-col items-center justify-center gap-1.5 border border-dashed rounded-[10px] px-4 py-5 text-center transition cursor-pointer ${
                  isDragging
                    ? 'border-[#DF7A2E] bg-[#FBE3C8]/60 text-[#7A4A12]'
                    : 'border-[#C9BFA9] hover:border-[#DF7A2E] bg-[#F6F1E7] hover:bg-[#FBE3C8]/30 text-[#6E665C]'
                }`}
              >
                {uploadingFile ? (
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[#7A4A12]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memproses &amp; mengompresi berkas...</span>
                  </div>
                ) : (
                  <>
                    <div className="w-8 h-8 rounded-md bg-paper-2 border border-[#DDD5C2] text-[#7A4A12] flex items-center justify-center">
                      <Upload className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-medium text-[#28221B]">
                      Klik untuk pilih file atau tarik &amp; lepas ke area ini
                    </p>
                    <p className="text-[11px] text-[#6E665C]">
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
          <div className="pt-3 border-t border-[#EDE6D6] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md text-xs font-medium text-[#6E665C] hover:bg-[#EDE6D6] transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingFile}
              className="inline-flex items-center gap-2 bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] px-5 py-2 rounded-md text-xs font-medium transition cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? 'Menyimpan...' : 'Simpan Dokumen K3'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
