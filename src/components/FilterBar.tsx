import React from 'react';
import type { PeriodMode, ZoneKey } from '../types/hse';

interface FilterBarProps {
  idPrefix: string;
  layout: 'horizontal' | 'vertical';
  currentZone: ZoneKey;
  onZoneChange: (zone: ZoneKey) => void;
  periodMode: PeriodMode;
  onPeriodModeChange: (mode: PeriodMode) => void;
  currentPeriod: string;
  onMonthChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  currentYear: string;
  onYearChange: (year: string) => void;
}

const ZONE_OPTIONS: Array<{ value: ZoneKey; label: string }> = [
  { value: 'ALL', label: 'Semua Zona Proyek Tol' },
  { value: 'EARTHWORK', label: 'STA 12+400 – Earthwork' },
  { value: 'BRIDGE', label: 'STA 15+800 – Jembatan & Girder' },
  { value: 'PLANT', label: 'Batching Plant & Workshop' },
];

const YEAR_OPTIONS = ['2026', '2025', '2024'];

const selectClassName =
  'w-full bg-[#F6F1E7] border border-[#DDD5C2] hover:border-[#C9BFA9] rounded-[10px] px-3 py-2 text-xs font-medium text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E] transition cursor-pointer';

/**
 * Kontrol filter lokasi & periode yang sama dipakai di sidebar (vertikal)
 * dan di atas beranda (horizontal). Terhubung ke state yang sama di App,
 * jadi mengubah di mana pun memfilter semua angka, tabel, dan diagram.
 */
export const FilterBar: React.FC<FilterBarProps> = ({
  idPrefix,
  layout,
  currentZone,
  onZoneChange,
  periodMode,
  onPeriodModeChange,
  currentPeriod,
  onMonthChange,
  currentYear,
  onYearChange,
}) => {
  const zoneId = `${idPrefix}filter-zone`;
  const periodId = `${idPrefix}filter-period`;
  const yearId = `${idPrefix}filter-year`;
  const isHorizontal = layout === 'horizontal';

  return (
    <div
      className={
        isHorizontal
          ? 'bg-paper-2 rounded-[10px] border border-[#DDD5C2] px-4 sm:px-5 py-4 flex flex-col md:flex-row md:items-end gap-4'
          : 'pt-4 border-t border-[#DDD5C2] px-1 space-y-3'
      }
    >
      {!isHorizontal && (
        <p className="px-2 text-[11px] font-medium text-[#6E665C]">Filter Lokasi &amp; Periode</p>
      )}

      <div className={isHorizontal ? 'flex-1 min-w-52' : undefined}>
        <label htmlFor={zoneId} className="block px-2 text-[11px] text-[#6E665C] mb-1">
          Zona / STA Proyek
        </label>
        <select
          id={zoneId}
          value={currentZone}
          onChange={(e) => onZoneChange(e.target.value as ZoneKey)}
          aria-label="Pilih Zona Proyek Konstruksi Tol"
          className={selectClassName}
        >
          {ZONE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className={isHorizontal ? 'flex-1 min-w-52' : undefined}>
        <div className="flex items-center justify-between px-2 mb-1.5">
          <label
            htmlFor={periodMode === 'MONTHLY' ? periodId : yearId}
            className="text-[11px] text-[#6E665C]"
          >
            {periodMode === 'MONTHLY' ? 'Bulan' : 'Tahun'}
          </label>
          <div className="inline-flex bg-[#EDE6D6] p-0.5 rounded-md text-[11px]">
            <button
              type="button"
              onClick={() => onPeriodModeChange('MONTHLY')}
              aria-pressed={periodMode === 'MONTHLY'}
              className={`px-2.5 py-0.5 rounded-md font-medium transition cursor-pointer ${
                periodMode === 'MONTHLY'
                  ? 'bg-paper-2 text-[#7A4A12] shadow-xs'
                  : 'text-[#6E665C] hover:text-[#28221B]'
              }`}
            >
              Bulanan
            </button>
            <button
              type="button"
              onClick={() => onPeriodModeChange('YEARLY')}
              aria-pressed={periodMode === 'YEARLY'}
              className={`px-2.5 py-0.5 rounded-md font-medium transition cursor-pointer ${
                periodMode === 'YEARLY'
                  ? 'bg-paper-2 text-[#7A4A12] shadow-xs'
                  : 'text-[#6E665C] hover:text-[#28221B]'
              }`}
            >
              Tahunan
            </button>
          </div>
        </div>

        {periodMode === 'MONTHLY' ? (
          <input
            type="month"
            id={periodId}
            value={currentPeriod}
            onChange={onMonthChange}
            placeholder="YYYY-MM"
            aria-label="Pilih Bulan Kalender"
            className={selectClassName}
          />
        ) : (
          <select
            id={yearId}
            value={currentYear}
            onChange={(e) => onYearChange(e.target.value)}
            aria-label="Pilih Tahun Kalender"
            className={selectClassName}
          >
            {YEAR_OPTIONS.map((year) => (
              <option key={year} value={year}>
                Tahun {year} (Full Year)
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
};
