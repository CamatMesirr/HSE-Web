import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { zoneLabels } from '../data/initialData';
import type { ManHoursRecord, ZoneKey } from '../types/hse';

interface ManHoursModalProps {
  isOpen: boolean;
  currentZone: ZoneKey;
  currentPeriod: string;
  existingRecords: ManHoursRecord[];
  onClose: () => void;
  onSubmit: (record: ManHoursRecord) => void;
  onDelete: (recordId: string) => void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const ZONE_CHOICES: Array<Exclude<ZoneKey, 'ALL'>> = ['EARTHWORK', 'BRIDGE', 'PLANT'];

function toInt(value: string): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
}

/**
 * Input man-hours bulanan per zona beserta jumlah kecelakaan recordable dan
 * LTI. TRIR (= recordable × 200.000 / man-hours) dan LTIFR (= LTI ×
 * 1.000.000 / man-hours) dihitung otomatis dari angka ini — tidak ada angka
 * yang dikarang bila catatan belum diisi.
 */
export const ManHoursModal: React.FC<ManHoursModalProps> = ({
  isOpen,
  currentZone,
  currentPeriod,
  existingRecords,
  onClose,
  onSubmit,
  onDelete,
  onNotify,
}) => {
  const [zone, setZone] = useState<Exclude<ZoneKey, 'ALL'>>('EARTHWORK');
  const [period, setPeriod] = useState(currentPeriod);
  const [manhours, setManhours] = useState('');
  const [recordable, setRecordable] = useState('');
  const [lti, setLti] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const initialZone =
      currentZone !== 'ALL' ? (currentZone as Exclude<ZoneKey, 'ALL'>) : 'EARTHWORK';
    setZone(initialZone);
    setPeriod(currentPeriod);
    const existing = existingRecords.find(
      (r) => r.zone === initialZone && r.period === currentPeriod
    );
    setManhours(existing ? String(existing.manhours) : '');
    setRecordable(existing ? String(existing.recordable) : '');
    setLti(existing ? String(existing.lti) : '');
    setNote(existing ? existing.note : '');
  }, [isOpen, currentZone, currentPeriod, existingRecords]);

  if (!isOpen) return null;

  const existingForSelection = existingRecords.find((r) => r.zone === zone && r.period === period);

  const handleZonePeriodChange = (nextZone: Exclude<ZoneKey, 'ALL'>, nextPeriod: string) => {
    setZone(nextZone);
    setPeriod(nextPeriod);
    const existing = existingRecords.find((r) => r.zone === nextZone && r.period === nextPeriod);
    setManhours(existing ? String(existing.manhours) : '');
    setRecordable(existing ? String(existing.recordable) : '');
    setLti(existing ? String(existing.lti) : '');
    setNote(existing ? existing.note : '');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}-\d{2}$/.test(period)) {
      onNotify('Pilih bulan dengan format YYYY-MM (contoh: 2026-11).', 'info');
      return;
    }
    const manhoursValue = toInt(manhours);
    if (manhoursValue <= 0) {
      onNotify('Isi jumlah Safe Man-Hours bulan tersebut (lebih dari 0).', 'info');
      return;
    }
    onSubmit({
      id: `${zone}_${period}`,
      zone,
      period,
      manhours: manhoursValue,
      recordable: toInt(recordable),
      lti: toInt(lti),
      note: note.trim(),
    });
  };

  const handleDelete = () => {
    if (!existingForSelection) return;
    if (
      window.confirm(
        `Hapus catatan man-hours ${zoneLabels[zone]} periode ${period}? Angka TRIR/LTIFR periode itu akan kembali kosong.`
      )
    ) {
      onDelete(existingForSelection.id);
    }
  };

  const inputClassName =
    'w-full bg-[#F6F1E7] focus:bg-paper-2 border border-[#DDD5C2] rounded-[10px] px-3.5 py-2.5 text-sm text-[#28221B] placeholder:text-[#8A8172] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]';

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#28221B]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manhours-modal-title"
    >
      <div className="bg-paper-2 rounded-[14px] shadow-[var(--shadow-float)] border border-[#DDD5C2] max-w-lg w-full overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-5 border-b border-[#EDE6D6] flex items-center justify-between shrink-0">
          <div>
            <h3
              id="manhours-modal-title"
              className="font-display text-base font-semibold text-[#28221B]"
            >
              Input Man-Hours Bulanan
            </h3>
            <p className="text-xs text-[#6E665C] mt-0.5">
              Satu catatan per zona per bulan — dipakai menghitung TRIR &amp; LTIFR
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-[#6E665C] hover:text-[#28221B] hover:bg-[#EDE6D6] transition cursor-pointer shrink-0"
            aria-label="Tutup input man-hours"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="mh-zone"
                className="block text-xs font-medium text-[#453E36] mb-1.5"
              >
                Zona / STA Proyek
              </label>
              <select
                id="mh-zone"
                value={zone}
                onChange={(e) =>
                  handleZonePeriodChange(e.target.value as Exclude<ZoneKey, 'ALL'>, period)
                }
                className={inputClassName}
              >
                {ZONE_CHOICES.map((z) => (
                  <option key={z} value={z}>
                    {zoneLabels[z]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="mh-period"
                className="block text-xs font-medium text-[#453E36] mb-1.5"
              >
                Bulan
              </label>
              <input
                type="month"
                id="mh-period"
                required
                value={period}
                onChange={(e) => handleZonePeriodChange(zone, e.target.value)}
                className={inputClassName}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="mh-manhours"
              className="block text-xs font-medium text-[#453E36] mb-1.5"
            >
              Safe Man-Hours (jam kerja selamat)
            </label>
            <input
              type="number"
              id="mh-manhours"
              required
              min={0}
              step={1}
              inputMode="numeric"
              value={manhours}
              onChange={(e) => setManhours(e.target.value)}
              placeholder="Contoh: 80300"
              className={inputClassName}
            />
            <p className="text-[11px] text-[#6E665C] mt-1">
              Total jam kerja seluruh personel di zona ini selama bulan tersebut.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="mh-recordable"
                className="block text-xs font-medium text-[#453E36] mb-1.5"
              >
                Kecelakaan Recordable
              </label>
              <input
                type="number"
                id="mh-recordable"
                min={0}
                step={1}
                inputMode="numeric"
                value={recordable}
                onChange={(e) => setRecordable(e.target.value)}
                placeholder="0"
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="mh-lti" className="block text-xs font-medium text-[#453E36] mb-1.5">
                Lost-Time Injury (LTI)
              </label>
              <input
                type="number"
                id="mh-lti"
                min={0}
                step={1}
                inputMode="numeric"
                value={lti}
                onChange={(e) => setLti(e.target.value)}
                placeholder="0"
                className={inputClassName}
              />
            </div>
          </div>

          <div>
            <label htmlFor="mh-note" className="block text-xs font-medium text-[#453E36] mb-1.5">
              Catatan (opsional)
            </label>
            <input
              type="text"
              id="mh-note"
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Sesuai rekap absensi & timesheet November"
              className={inputClassName}
            />
          </div>

          <p className="text-[11px] text-[#6E665C] leading-relaxed bg-[#F6F1E7] border border-[#DDD5C2] rounded-[10px] px-3.5 py-2.5">
            TRIR dihitung otomatis: recordable × 200.000 ÷ man-hours. LTIFR: LTI ×
            1.000.000 ÷ man-hours. Rekap tahunan menjumlahkan seluruh catatan bulanan
            di tahun tersebut.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            {existingForSelection ? (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium text-[#9E2B1E] hover:bg-[#F7E4D9] transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus catatan ini</span>
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-md text-xs font-medium text-[#453E36] bg-paper-2 hover:bg-[#EDE6D6] border border-[#DDD5C2] transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-md text-xs font-medium bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] transition cursor-pointer"
              >
                Simpan Man-Hours
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
