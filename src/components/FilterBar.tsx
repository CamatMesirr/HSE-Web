import React from 'react';
import type { PeriodMode } from '../types/hse';

interface FilterBarProps {
  idPrefix: string;
  layout: 'horizontal' | 'vertical';
  periodMode: PeriodMode;
  onPeriodModeChange: (mode: PeriodMode) => void;
  currentPeriod: string;
  onMonthChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  currentYear: string;
  onYearChange: (year: string) => void;
}

const YEAR_OPTIONS = ['2026', '2025', '2024'];

const selectClassName =
  'w-full bg-paper border border-rule hover:border-rule-strong rounded-xl px-3 py-2 text-xs font-medium text-ink focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition cursor-pointer';

/**
 * Kontrol filter periode yang sama dipakai di sidebar (vertikal) dan di atas
 * beranda (horizontal). Dashboard ini mencakup seluruh proyek tol — tidak ada
 * lagi filter lokasi/zona. Terhubung ke state yang sama di App, jadi mengubah
 * di mana pun memfilter semua angka, tabel, dan diagram.
 */
export const FilterBar: React.FC<FilterBarProps> = ({
  idPrefix,
  layout,
  periodMode,
  onPeriodModeChange,
  currentPeriod,
  onMonthChange,
  currentYear,
  onYearChange,
}) => {
  const periodId = `${idPrefix}filter-period`;
  const yearId = `${idPrefix}filter-year`;
  const isHorizontal = layout === 'horizontal';

  return (
    <div
      className={
        isHorizontal
          ? 'bg-paper-2 rounded-xl border border-rule px-4 sm:px-5 py-4 flex flex-col md:flex-row md:items-end gap-4'
          : 'pt-4 border-t border-rule px-1 space-y-3'
      }
    >
      {!isHorizontal && (
        <p className="px-2 text-xs font-medium text-muted">Filter Periode</p>
      )}

      <div className={isHorizontal ? 'flex-1 min-w-52' : undefined}>
        <div className="flex items-center justify-between px-2 mb-1.5">
          <label
            htmlFor={periodMode === 'MONTHLY' ? periodId : yearId}
            className="text-xs text-muted"
          >
            {periodMode === 'MONTHLY' ? 'Bulan' : 'Tahun'}
          </label>
          <div className="inline-flex bg-paper-3 p-0.5 rounded-md text-xs">
            <button
              type="button"
              onClick={() => onPeriodModeChange('MONTHLY')}
              aria-pressed={periodMode === 'MONTHLY'}
              className={`px-2.5 py-0.5 rounded-md font-medium transition cursor-pointer ${
                periodMode === 'MONTHLY'
                  ? 'bg-white text-ink ring-1 ring-inset ring-rule'
                  : 'text-muted hover:text-ink'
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
                  ? 'bg-white text-ink ring-1 ring-inset ring-rule'
                  : 'text-muted hover:text-ink'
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
