import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { addDaysIso, APAR_CHECKLIST_META, getTodayIsoDate } from '../data/initialData';
import type { AparChecklist, AparRecord, AparType, ZoneKey } from '../types/hse';

interface AparFormModalProps {
  isOpen: boolean;
  currentZone: ZoneKey;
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
  currentZone,
  defaultInspector,
  nextSequenceNumber,
  onClose,
  onSubmit,
  onNotify,
}) => {
  const [zone, setZone] = useState<Exclude<ZoneKey, 'ALL'>>('EARTHWORK');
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

  useEffect(() => {
    if (!isOpen) return;
    const today = getTodayIsoDate();
    const initialZone: Exclude<ZoneKey, 'ALL'> =
      currentZone === 'BRIDGE' || currentZone === 'PLANT' ? currentZone : 'EARTHWORK';
    const prefix = initialZone === 'BRIDGE' ? 'BRG' : initialZone === 'PLANT' ? 'PLT' : 'EW';
    setZone(initialZone);
    setCode(`APAR-${prefix}-${String(nextSequenceNumber).padStart(2, '0')}`);
    setLocation('');
    setType('Dry Chemical Powder');
    setCapacity('6 kg');
    setExpiryDate(addDaysIso(today, 365));
    setNextMaintenanceDate(addDaysIso(today, 30));
    setInspector(defaultInspector || 'Tim HSE PT. DMT');
    setNotes('');
    setChecklist({ ...DEFAULT_CHECKLIST });
  }, [isOpen, currentZone, defaultInspector, nextSequenceNumber]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const trimmedCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '-');
    const trimmedLocation = location.trim();

    if (!trimmedCode || !trimmedLocation || !expiryDate || !nextMaintenanceDate) {
      onNotify('Lengkapi kode APAR, lokasi penempatan, tanggal EXP, dan jadwal cek.', 'info');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        code: trimmedCode,
        zone,
        location: trimmedLocation,
        type,
        capacity: capacity.trim() || '6 kg',
        expiryDate,
        nextMaintenanceDate,
        lastCheckedDate: getTodayIsoDate(),
        inspector: inspector.trim() || defaultInspector || 'Tim HSE PT. DMT',
        checklist,
        notes: notes.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#28221B]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apar-modal-title"
    >
      <div className="bg-paper-2 rounded-[14px] shadow-[var(--shadow-float)] border border-[#DDD5C2] max-w-xl w-full overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-5 border-b border-[#EDE6D6] flex items-center justify-between shrink-0 bg-[#F6F1E7]">
          <div>
            <span className="text-xs font-medium text-[#9E2B1E]">Inventaris Proteksi Kebakaran</span>
            <h3
              id="apar-modal-title"
              className="font-display text-base font-semibold text-[#28221B] mt-0.5"
            >
              Tambah Unit APAR Baru
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#6E665C] hover:text-[#28221B] hover:bg-[#DDD5C2] p-2 rounded-md transition cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="apar-code" className="block font-medium text-[#453E36] mb-1">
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
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] rounded-[10px] px-3.5 py-2.5 text-xs font-mono text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]"
              />
            </div>

            <div>
              <label htmlFor="apar-zone" className="block font-medium text-[#453E36] mb-1">
                Zona / STA Proyek
              </label>
              <select
                id="apar-zone"
                value={zone}
                onChange={(e) => setZone(e.target.value as Exclude<ZoneKey, 'ALL'>)}
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] rounded-[10px] px-3.5 py-2.5 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E] cursor-pointer"
              >
                <option value="EARTHWORK">STA 12+400 – Earthwork</option>
                <option value="BRIDGE">STA 15+800 – Jembatan &amp; Girder</option>
                <option value="PLANT">Batching Plant &amp; Workshop</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="apar-location" className="block font-medium text-[#453E36] mb-1">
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
              className="w-full bg-[#F6F1E7] border border-[#DDD5C2] rounded-[10px] px-3.5 py-2.5 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="apar-type" className="block font-medium text-[#453E36] mb-1">
                Jenis Media Pemadam
              </label>
              <select
                id="apar-type"
                value={type}
                onChange={(e) => setType(e.target.value as AparType)}
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] rounded-[10px] px-3.5 py-2.5 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E] cursor-pointer"
              >
                <option value="Dry Chemical Powder">Dry Chemical Powder (ABC)</option>
                <option value="CO2">CO2 (Listrik &amp; Panel)</option>
                <option value="Foam AFFF">Foam AFFF (BBM &amp; Cairan)</option>
                <option value="Clean Agent">Clean Agent (Ruang Kontrol)</option>
              </select>
            </div>

            <div>
              <label htmlFor="apar-capacity" className="block font-medium text-[#453E36] mb-1">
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
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] rounded-[10px] px-3.5 py-2.5 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="apar-expiry" className="block font-medium text-[#453E36] mb-1">
                Tanggal Kadaluarsa (EXP)
              </label>
              <input
                id="apar-expiry"
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] rounded-[10px] px-3.5 py-2.5 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]"
              />
            </div>

            <div>
              <label htmlFor="apar-maint" className="block font-medium text-[#453E36] mb-1">
                Jadwal Maintenance Berikutnya
              </label>
              <input
                id="apar-maint"
                type="date"
                required
                value={nextMaintenanceDate}
                onChange={(e) => setNextMaintenanceDate(e.target.value)}
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] rounded-[10px] px-3.5 py-2.5 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="apar-inspector" className="block font-medium text-[#453E36] mb-1">
                Petugas Inspeksi
              </label>
              <input
                id="apar-inspector"
                type="text"
                maxLength={120}
                value={inspector}
                onChange={(e) => setInspector(e.target.value)}
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] rounded-[10px] px-3.5 py-2.5 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]"
              />
            </div>

            <div>
              <label htmlFor="apar-notes" className="block font-medium text-[#453E36] mb-1">
                Catatan Lapangan (Opsional)
              </label>
              <input
                id="apar-notes"
                type="text"
                maxLength={400}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Terpasang dalam box pelindung"
                className="w-full bg-[#F6F1E7] border border-[#DDD5C2] rounded-[10px] px-3.5 py-2.5 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#EDE6D6] space-y-2.5">
            <span className="block font-medium text-[#453E36]">Ceklist Kondisi Awal (6 Poin)</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {APAR_CHECKLIST_META.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2.5 p-2.5 rounded-[10px] bg-[#F6F1E7] border border-[#DDD5C2] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checklist[item.key])}
                    onChange={() =>
                      setChecklist((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                    }
                    className="w-4 h-4 accent-[#DF7A2E] cursor-pointer shrink-0"
                  />
                  <span className="text-xs text-[#28221B]">{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#EDE6D6] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#6E665C] hover:bg-[#EDE6D6] rounded-md transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-medium bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] rounded-md transition cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Unit APAR'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
