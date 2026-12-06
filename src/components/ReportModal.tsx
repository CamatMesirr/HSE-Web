import React, { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { compressImageFile, getTodayIsoDate, resolveZoneGroup } from '../data/initialData';
import type { CapaItem, HazardCategory } from '../types/hse';
import { ModalTransition } from './motion/modal-transition';

interface ReportModalProps {
  isOpen: boolean;
  nextIdNumber: number;
  hazardCategories: HazardCategory[];
  onClose: () => void;
  onSubmit: (entry: CapaItem, hasPhoto: boolean) => void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  nextIdNumber,
  hazardCategories,
  onClose,
  onSubmit,
  onNotify,
}) => {
  const [site, setSite] = useState('');
  const [dateIso, setDateIso] = useState(getTodayIsoDate());
  const [type, setType] = useState<
    'Unsafe Condition' | 'Unsafe Act' | 'Near Miss' | 'Kecelakaan Kerja'
  >('Unsafe Condition');
  const [hazard, setHazard] = useState('');
  const [pic, setPic] = useState('');
  const [desc, setDesc] = useState('');
  const [action, setAction] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoFileName, setPhotoFileName] = useState('');
  const [photoMeta, setPhotoMeta] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      // Lokasi selalu diisi manual — tidak ada lagi isian otomatis dari filter zona.
      setSite('');
      setDateIso(getTodayIsoDate());
    } else {
      setSite('');
      setDateIso(getTodayIsoDate());
      setType('Unsafe Condition');
      setHazard('');
      setPic('');
      setDesc('');
      setAction('');
      setPhotoDataUrl(null);
      setPhotoFileName('');
      setPhotoMeta('');
      setIsDragOver(false);
    }
  }, [isOpen]);


  const processSelectedPhoto = async (file: File) => {
    try {
      const compressed = await compressImageFile(file);
      setPhotoDataUrl(compressed);
      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      setPhotoFileName(file.name);
      setPhotoMeta(`Ukuran asli ${sizeKb} KB — Terkompresi otomatis`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Format gambar tidak didukung.',
        'info'
      );
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processSelectedPhoto(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processSelectedPhoto(file);
  };

  const clearPhoto = () => {
    setPhotoDataUrl(null);
    setPhotoFileName('');
    setPhotoMeta('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawZone = site.trim();
    const zoneGroup = resolveZoneGroup(rawZone);
    const newId = `DMT-HSE-${String(nextIdNumber).padStart(2, '0')}`;

    const newEntry: CapaItem = {
      id: newId,
      // Tanggal ISO nyata — dipakai filter periode & grafik tren.
      date: /^\d{4}-\d{2}-\d{2}$/.test(dateIso) ? dateIso : getTodayIsoDate(),
      zone: zoneGroup,
      zoneLabel: rawZone,
      type,
      hazard: hazard.trim(),
      desc: desc.trim(),
      action: action.trim(),
      pic: pic.trim(),
      status: 'OPEN',
      beforePhoto: photoDataUrl,
      afterPhoto: null,
    };

    onSubmit(newEntry, Boolean(photoDataUrl));
  };

  return (
    <ModalTransition
      isOpen={isOpen}
      overlayClassName="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40"
      panelClassName="bg-paper-2 rounded-xl shadow-[var(--shadow-float)] border border-rule max-w-lg w-full overflow-hidden max-h-[92vh] flex flex-col"
      labelledBy="report-modal-title"
      onOverlayClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
        <div className="px-6 py-5 border-b border-paper-3 flex items-center justify-between shrink-0">
          <div>
            <h3
              id="report-modal-title"
              className="text-base font-semibold text-ink"
            >
              Catat Temuan Inspeksi Lapangan
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Input temuan K3 beserta dokumentasi foto ruas tol PT. DMT
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted hover:text-ink hover:bg-paper-3 p-2 rounded-md transition cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="inp-site"
                className="block text-xs font-medium text-ink-2 mb-1.5"
              >
                Lokasi
              </label>
              <input
                type="text"
                id="inp-site"
                list="location-suggestions"
                required
                maxLength={140}
                value={site}
                onChange={(e) => setSite(e.target.value)}
                placeholder="Contoh: STA 13+250 – Underpass"
                className="w-full bg-paper focus:bg-paper-2 border border-rule rounded-xl px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
              />
              <datalist id="location-suggestions">
                <option value="STA 12+400 – Pekerjaan Tanah & Timbunan (Earthwork)" />
                <option value="STA 15+800 – Struktur Jembatan & Erection Girder" />
                <option value="Batching Plant & Workshop Alat Berat" />
                <option value="STA 14+200 – Pekerjaan Box Culvert & Drainase" />
                <option value="STA 16+500 – Pengecoran Rigid Pavement" />
              </datalist>
            </div>
            <div>
              <label
                htmlFor="inp-type"
                className="block text-xs font-medium text-ink-2 mb-1.5"
              >
                Jenis Temuan K3
              </label>
              <select
                id="inp-type"
                required
                value={type}
                onChange={(e) =>
                  setType(
                    e.target.value as
                      | 'Unsafe Condition'
                      | 'Unsafe Act'
                      | 'Near Miss'
                      | 'Kecelakaan Kerja'
                  )
                }
                className="w-full bg-paper focus:bg-paper-2 border border-rule rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
              >
                <option value="Unsafe Condition">Unsafe Condition</option>
                <option value="Unsafe Act">Unsafe Act</option>
                <option value="Near Miss">Near Miss</option>
                <option value="Kecelakaan Kerja">Kecelakaan Kerja</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="inp-date"
              className="block text-xs font-medium text-ink-2 mb-1.5"
            >
              Tanggal Temuan
            </label>
            <input
              type="date"
              id="inp-date"
              required
              value={dateIso}
              onChange={(e) => setDateIso(e.target.value)}
              className="w-full bg-paper focus:bg-paper-2 border border-rule rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
            />
            <p className="text-xs text-muted mt-1">
              Tanggal ini menentukan periode &amp; grafik tren temuan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="inp-hazard"
                className="block text-xs font-medium text-ink-2 mb-1.5"
              >
                Kategori Bahaya
              </label>
              <input
                type="text"
                id="inp-hazard"
                list="hazard-suggestions"
                required
                maxLength={120}
                value={hazard}
                onChange={(e) => setHazard(e.target.value)}
                placeholder="Contoh: Blind Spot Alat Berat"
                className="w-full bg-paper focus:bg-paper-2 border border-rule rounded-xl px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
              />
              <datalist id="hazard-suggestions">
                {hazardCategories.map((category) => (
                  <option key={category.id} value={category.label} />
                ))}
              </datalist>
            </div>
            <div>
              <label
                htmlFor="inp-pic"
                className="block text-xs font-medium text-ink-2 mb-1.5"
              >
                PIC Tindak Lanjut
              </label>
              <input
                type="text"
                id="inp-pic"
                required
                maxLength={120}
                value={pic}
                onChange={(e) => setPic(e.target.value)}
                placeholder="Contoh: Pelaksana Struktur / Tim Alat"
                className="w-full bg-paper focus:bg-paper-2 border border-rule rounded-xl px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="inp-desc"
              className="block text-xs font-medium text-ink-2 mb-1.5"
            >
              Deskripsi Temuan di Lapangan
            </label>
            <textarea
              id="inp-desc"
              rows={2}
              required
              maxLength={600}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Contoh: Rambu peringatan area blind spot excavator di STA 13+100 roboh akibat angin kencang..."
              className="w-full bg-paper focus:bg-paper-2 border border-rule rounded-xl px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
            />
          </div>

          <div>
            <label
              htmlFor="inp-action"
              className="block text-xs font-medium text-ink-2 mb-1.5"
            >
              Tindakan Korektif &amp; Pencegahan (CAPA)
            </label>
            <input
              type="text"
              id="inp-action"
              required
              maxLength={600}
              value={action}
              onChange={(e) => setAction(e.target.value)}
              placeholder="Contoh: Pemasangan ulang rambu dengan pemberat beton dan penempatan flagman"
              className="w-full bg-paper focus:bg-paper-2 border border-rule rounded-xl px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
            />
          </div>

          {/* Photo Upload Dropzone */}
          <div>
            <label className="block text-xs font-medium text-ink-2 mb-1.5">
              Foto Bukti Temuan Lapangan{' '}
              <span className="text-muted font-normal">(Opsional — JPG/PNG/WebP)</span>
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            {!photoDataUrl ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                }}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-4 text-center transition cursor-pointer ${
                  isDragOver
                    ? 'border-accent bg-accent-soft/60'
                    : 'border-rule hover:border-accent/60 bg-paper hover:bg-accent-soft/30'
                }`}
              >
                <Camera className="w-4 h-4 text-accent-deep mx-auto" />
                <p className="text-xs font-medium text-ink">
                  Klik untuk pilih foto atau seret gambar ke sini
                </p>
                <p className="text-xs text-muted mt-0.5">
                  Mendukung kamera ponsel maupun unggah file dari komputer
                </p>
              </div>
            ) : (
              <div className="mt-2 bg-paper border border-rule rounded-xl p-3">
                <div className="flex items-center gap-3">
                  <img
                    src={photoDataUrl}
                    alt="Pratinjau Foto Temuan"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover border border-rule shrink-0 bg-paper-2"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-ink truncate">{photoFileName}</p>
                    <p className="text-xs text-green mt-0.5">{photoMeta}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs font-medium text-accent-deep hover:underline underline-offset-2 cursor-pointer"
                      >
                        Ganti Foto
                      </button>
                      <button
                        type="button"
                        onClick={clearPhoto}
                        className="text-xs font-medium text-danger hover:underline cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 flex items-center justify-end gap-2.5 border-t border-paper-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-muted hover:text-ink hover:bg-paper-3 rounded-md transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs sm:text-sm font-medium bg-accent hover:bg-accent-hover text-white rounded-md transition cursor-pointer active:scale-[0.98]"
            >
              Simpan Temuan
            </button>
          </div>
        </form>
    </ModalTransition>
  );
};
