import React, { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import {
  addDaysIso,
  APAR_CHECKLIST_META,
  compressImageFile,
  getTodayIsoDate,
  resolveZoneGroup,
} from '../data/initialData';
import type { AparChecklist, AparRecord, AparType, ZoneKey } from '../types/hse';
import { ModalTransition } from './motion/modal-transition';

interface AparFormModalProps {
  isOpen: boolean;
  defaultInspector: string;
  nextSequenceNumber: number;
  onClose: () => void;
  onSubmit: (newApar: AparRecord) => Promise<void>;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const DEFAULT_CHECKLIST: AparChecklist = {
  pressureOk: true,
  pinSealOk: true,
  hoseNozzleOk: true,
  bodyCylinderOk: true,
  accessClearOk: true,
  powderNotClumpedOk: true,
};

export const AparFormModal: React.FC<AparFormModalProps> = ({
  isOpen,
  defaultInspector,
  nextSequenceNumber,
  onClose,
  onSubmit,
  onNotify,
}) => {
  const [code, setCode] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState<AparType>('Dry Chemical Powder');
  const [capacity, setCapacity] = useState('6 kg');
  const [expiryDate, setExpiryDate] = useState('');
  const [nextMaintenanceDate, setNextMaintenanceDate] = useState('');
  const [inspector, setInspector] = useState('');
  const [notes, setNotes] = useState('');
  const [checklist, setChecklist] = useState<AparChecklist>({ ...DEFAULT_CHECKLIST });
  const [submitting, setSubmitting] = useState(false);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoFileName, setPhotoFileName] = useState('');
  const [photoMeta, setPhotoMeta] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const today = getTodayIsoDate();
    // Zona tidak lagi dipilih — diturunkan dari teks lokasi saat simpan.
    setCode(`APAR-EW-${String(nextSequenceNumber).padStart(2, '0')}`);
    setLocation('');
    setType('Dry Chemical Powder');
    setCapacity('6 kg');
    setExpiryDate(addDaysIso(today, 365));
    setNextMaintenanceDate(addDaysIso(today, 30));
    setInspector(defaultInspector || 'Tim HSE PT. DMT');
    setNotes('');
    setChecklist({ ...DEFAULT_CHECKLIST });
    setPhotoDataUrl(null);
    setPhotoFileName('');
    setPhotoMeta('');
    setIsDragOver(false);
  }, [isOpen, defaultInspector, nextSequenceNumber]);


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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const trimmedCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '-');
    const trimmedLocation = location.trim();

    if (!trimmedCode || !trimmedLocation || !expiryDate || !nextMaintenanceDate) {
      onNotify('Lengkapi kode APAR, lokasi penempatan, tanggal EXP, dan jadwal cek.', 'info');
      return;
    }

    // Zona internal diturunkan dari teks lokasi (pola yang sama seperti temuan).
    const zoneGroup: Exclude<ZoneKey, 'ALL'> = resolveZoneGroup(trimmedLocation);
    const zonePrefix = zoneGroup === 'BRIDGE' ? 'BRG' : zoneGroup === 'PLANT' ? 'PLT' : 'EW';
    // Bila kode masih memakai pola otomatis (APAR-EW/BRG/PLT-NN), samakan
    // prefix-nya dengan zona hasil turunan lokasi; kode ketikan bebas dibiarkan.
    const autoCode = trimmedCode.match(/^APAR-(EW|BRG|PLT)-(\d+)$/);
    const finalCode = autoCode ? `APAR-${zonePrefix}-${autoCode[2]}` : trimmedCode;

    setSubmitting(true);
    try {
      await onSubmit({
        code: finalCode,
        zone: zoneGroup,
        location: trimmedLocation,
        type,
        capacity: capacity.trim() || '6 kg',
        expiryDate,
        nextMaintenanceDate,
        lastCheckedDate: getTodayIsoDate(),
        inspector: inspector.trim() || defaultInspector || 'Tim HSE PT. DMT',
        checklist,
        notes: notes.trim(),
        photo: photoDataUrl,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalTransition
      isOpen={isOpen}
      overlayClassName="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/45"
      panelClassName="bg-paper-2 rounded-xl shadow-[var(--shadow-float)] border border-rule max-w-xl w-full overflow-hidden max-h-[92vh] flex flex-col"
      labelledBy="apar-modal-title"
      onOverlayClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
        <div className="px-6 py-5 border-b border-paper-3 flex items-center justify-between shrink-0 bg-paper">
          <div>
            <span className="text-xs font-medium text-danger">Inventaris Proteksi Kebakaran</span>
            <h3
              id="apar-modal-title"
              className="text-base font-semibold text-ink mt-0.5"
            >
              Tambah Unit APAR Baru
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted hover:text-ink hover:bg-rule p-2 rounded-md transition cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
          <div>
            <label htmlFor="apar-code" className="block font-medium text-ink-2 mb-1">
              Kode Unit APAR
            </label>
            <input
              id="apar-code"
              type="text"
              required
              maxLength={32}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Contoh: APAR-EW-03"
              className="w-full bg-paper border border-rule rounded-xl px-3.5 py-2.5 text-xs font-mono text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
            />
          </div>

          <div>
            <label htmlFor="apar-location" className="block font-medium text-ink-2 mb-1">
              Lokasi Penempatan Spesifik
            </label>
            <input
              id="apar-location"
              type="text"
              required
              maxLength={140}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Contoh: Area Parkir Excavator & Tangki BBM STA 13+200"
              className="w-full bg-paper border border-rule rounded-xl px-3.5 py-2.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="apar-type" className="block font-medium text-ink-2 mb-1">
                Jenis Media Pemadam
              </label>
              <select
                id="apar-type"
                value={type}
                onChange={(e) => setType(e.target.value as AparType)}
                className="w-full bg-paper border border-rule rounded-xl px-3.5 py-2.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent cursor-pointer"
              >
                <option value="Dry Chemical Powder">Dry Chemical Powder (ABC)</option>
                <option value="CO2">CO2 (Listrik &amp; Panel)</option>
                <option value="Foam AFFF">Foam AFFF (BBM &amp; Cairan)</option>
                <option value="Clean Agent">Clean Agent (Ruang Kontrol)</option>
              </select>
            </div>

            <div>
              <label htmlFor="apar-capacity" className="block font-medium text-ink-2 mb-1">
                Kapasitas Tabung
              </label>
              <input
                id="apar-capacity"
                type="text"
                required
                maxLength={24}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                placeholder="Contoh: 6 kg / 9 L"
                className="w-full bg-paper border border-rule rounded-xl px-3.5 py-2.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="apar-expiry" className="block font-medium text-ink-2 mb-1">
                Tanggal Kadaluarsa (EXP)
              </label>
              <input
                id="apar-expiry"
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full bg-paper border border-rule rounded-xl px-3.5 py-2.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
              />
            </div>

            <div>
              <label htmlFor="apar-maint" className="block font-medium text-ink-2 mb-1">
                Jadwal Maintenance Berikutnya
              </label>
              <input
                id="apar-maint"
                type="date"
                required
                value={nextMaintenanceDate}
                onChange={(e) => setNextMaintenanceDate(e.target.value)}
                className="w-full bg-paper border border-rule rounded-xl px-3.5 py-2.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="apar-inspector" className="block font-medium text-ink-2 mb-1">
                Petugas Inspeksi
              </label>
              <input
                id="apar-inspector"
                type="text"
                maxLength={120}
                value={inspector}
                onChange={(e) => setInspector(e.target.value)}
                className="w-full bg-paper border border-rule rounded-xl px-3.5 py-2.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
              />
            </div>

            <div>
              <label htmlFor="apar-notes" className="block font-medium text-ink-2 mb-1">
                Catatan Lapangan (Opsional)
              </label>
              <input
                id="apar-notes"
                type="text"
                maxLength={400}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Terpasang dalam box pelindung"
                className="w-full bg-paper border border-rule rounded-xl px-3.5 py-2.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
              />
            </div>
          </div>

          {/* Foto Unit APAR */}
          <div>
            <span className="block font-medium text-ink-2 mb-1">
              Foto Unit APAR{' '}
              <span className="text-muted font-normal">(Opsional — JPG/PNG/WebP)</span>
            </span>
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
                  Foto unit &amp; lokasi penempatannya — tampil sebagai thumbnail di daftar
                </p>
              </div>
            ) : (
              <div className="mt-2 bg-paper border border-rule rounded-xl p-3">
                <div className="flex items-center gap-3">
                  <img
                    src={photoDataUrl}
                    alt="Pratinjau Foto Unit APAR"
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

          <div className="pt-2 border-t border-paper-3 space-y-2.5">
            <span className="block font-medium text-ink-2">Ceklist Kondisi Awal (6 Poin)</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {APAR_CHECKLIST_META.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-paper border border-rule cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checklist[item.key])}
                    onChange={() =>
                      setChecklist((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                    }
                    className="w-4 h-4 accent-accent cursor-pointer shrink-0"
                  />
                  <span className="text-xs text-ink">{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-paper-3 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-muted hover:bg-paper-3 rounded-md transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-medium bg-accent hover:bg-accent-hover text-white rounded-md transition cursor-pointer disabled:opacity-50 active:scale-[0.98]"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Unit APAR'}
            </button>
          </div>
        </form>
    </ModalTransition>
  );
};
