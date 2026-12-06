// ============================================================================
// ChartsSection — grafik Bklit UI (menggantikan Chart.js).
//   Bklit: https://bklit.com · registry https://ui.bklit.com/r/<item>.json
//   Komponen disalin dari registry ke src/components/charts/ (lihat
//   bklit-ui skill: install sebelum mengarang; import dari file terpasang).
// Data & deret TIDAK berubah: trend (UC/UA/NM/Kecelakaan Kerja) dan
// hazardSlices tetap dari Firestore nyata via props yang sama persis.
//   - Mode "Batang": BarChart (4 Bar, warna seri sama seperti sebelumnya).
//   - Mode "Garis": LineChart (4 Line + marker). Sumbu-x Bklit garis butuh
//     nilai Date, jadi tanggal disintesis HANYA untuk posisi sumbu — nilainya
//     tetap jumlah temuan per bucket, dan tooltip menampilkan label bucket
//     ("Minggu 1 (1–7)" / nama bulan), bukan tanggal sintetis itu.
//     Bulanan -> hari ke-4/11/18/25 pada bulan aktif; tahunan -> tanggal 15
//     tiap bulan pada tahun aktif.
//   - Distribusi kategori bahaya: PieChart (donat, innerRadius ~73% dari
//     jari-jari luar seperti cutout lama) + PieCenter (total temuan).
//   - Tooltip kustom: judul = label bucket/kategori, baris = 4 seri dengan
//     label Indonesia + warna seri (bukan dataKey mentah).
//   - Durasi animasi masuk 250 ms (batas atas aturan 100–300 ms), bukan
//     default Bklit 1100 ms. Reduced motion ditangani Bklit + MotionConfig.
// Kartu, tombol Batang/Garis, legenda JSX, tombol "Kelola Kategori", dan
// empty state dipertahankan apa adanya.
// ============================================================================

import React, { useMemo, useState } from 'react';
import type { HazardSlice, PeriodMode, TrendSeries } from '../types/hse';
import { BarChart } from './charts/bar-chart';
import { Bar } from './charts/bar';
import { BarXAxis } from './charts/bar-x-axis';
import { BarYAxis } from './charts/bar-y-axis';
import { LineChart } from './charts/line-chart';
import { Line } from './charts/line';
import { XAxis } from './charts/x-axis';
import { YAxis } from './charts/y-axis';
import { Grid } from './charts/grid';
import { ChartTooltip } from './charts/tooltip/chart-tooltip';
import { TooltipContent } from './charts/tooltip/tooltip-content';
import { PieChart } from './charts/pie-chart';
import { PieSlice } from './charts/pie-slice';
import { PieCenter } from './charts/pie-center';

interface ChartsSectionProps {
  trend: TrendSeries;
  hazardSlices: HazardSlice[];
  periodLabel: string;
  visible: boolean;
  isReadOnly?: boolean;
  onManageHazards?: () => void;
  /** Periode aktif "YYYY-MM" (mode bulanan) — untuk sintesis tanggal sumbu-x. */
  period?: string;
  periodMode?: PeriodMode;
  /** Tahun aktif "YYYY" (mode tahunan) — untuk sintesis tanggal sumbu-x. */
  year?: string;
}

const TREND_DATASETS = [
  { key: 'uc', label: 'Unsafe Condition', color: '#1D4ED8' },
  { key: 'ua', label: 'Unsafe Act', color: '#7A5200' },
  { key: 'nm', label: 'Near Miss', color: '#5A625C' },
  { key: 'kk', label: 'Kecelakaan Kerja', color: '#B3261E' },
] as const;

type TrendRow = Record<string, unknown> & {
  label: string;
  uc: number;
  ua: number;
  nm: number;
  kk: number;
  date: Date;
};

/** Tanggal sintetis HANYA untuk posisi sumbu-x mode garis (nilai tidak berubah).
 *  Bulanan: hari 4/11/18/25 pada bulan aktif. Tahunan: tanggal 15 tiap bulan. */
function synthesizeLineDates(
  labels: string[],
  periodMode: PeriodMode | undefined,
  period: string | undefined,
  year: string | undefined,
): Date[] {
  const now = new Date();
  if (periodMode === 'MONTHLY') {
    const [y, m] = (period ?? '').split('-').map(Number);
    const yyyy = Number.isFinite(y) ? y : now.getFullYear();
    const mm = Number.isFinite(m) && m >= 1 && m <= 12 ? m - 1 : now.getMonth();
    const days = [4, 11, 18, 25];
    return labels.map((_, i) => new Date(yyyy, mm, days[i] ?? 25));
  }
  const yyyy = Number(year) || now.getFullYear();
  return labels.map((_, i) => new Date(yyyy, i, 15));
}

export const ChartsSection: React.FC<ChartsSectionProps> = ({
  trend,
  hazardSlices,
  periodLabel,
  visible,
  isReadOnly = false,
  onManageHazards,
  period,
  periodMode,
  year,
}) => {
  const [trendChartType, setTrendChartType] = useState<'bar' | 'line'>('bar');

  const totalFindings = hazardSlices.reduce((sum, slice) => sum + slice.count, 0);

  const trendRows: TrendRow[] = useMemo(() => {
    const dates = synthesizeLineDates(trend.labels, periodMode, period, year);
    return trend.labels.map((label, i) => ({
      label,
      uc: trend.uc[i] ?? 0,
      ua: trend.ua[i] ?? 0,
      nm: trend.nm[i] ?? 0,
      kk: trend.kk[i] ?? 0,
      date: dates[i] ?? new Date(),
    }));
  }, [trend, periodMode, period, year]);

  const pieData = useMemo(
    () =>
      hazardSlices.map((slice) => ({
        label: slice.label,
        value: slice.count,
        color: slice.color,
      })),
    [hazardSlices],
  );

  // Baris tooltip: label Indonesia + warna seri (bukan dataKey mentah).
  const trendTooltipRows = (point: Record<string, unknown>) =>
    TREND_DATASETS.map((set) => ({
      color: set.color,
      label: set.label,
      value: (point[set.key] as number) ?? 0,
    }));

  if (!visible) return null;

  return (
    <section
      aria-label="Visualisasi Temuan Lapangan & Kategori Bahaya Proyek Tol"
      className="grid grid-cols-1 lg:grid-cols-12 gap-5"
    >
      {/* Grafik 1: hanya temuan lapangan */}
      <div className="lg:col-span-7 bg-paper-2 rounded-xl p-6 border border-rule flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Temuan Lapangan
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Unsafe Condition, Unsafe Act, Near Miss &amp; Kecelakaan Kerja — {periodLabel}
              {totalFindings === 0
                ? ' — belum ada temuan pada periode ini'
                : ` — ${totalFindings} temuan`}
            </p>
          </div>
          <div className="inline-flex bg-paper-3 p-1 rounded-md self-start shrink-0">
            <button
              type="button"
              onClick={() => setTrendChartType('bar')}
              aria-pressed={trendChartType === 'bar'}
              className={`px-3.5 py-1 text-xs font-medium rounded-md transition duration-150 cursor-pointer whitespace-nowrap ${
                trendChartType === 'bar'
                  ? 'bg-white text-ink ring-1 ring-inset ring-rule'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Batang
            </button>
            <button
              type="button"
              onClick={() => setTrendChartType('line')}
              aria-pressed={trendChartType === 'line'}
              className={`px-3.5 py-1 text-xs font-medium rounded-md transition duration-150 cursor-pointer whitespace-nowrap ${
                trendChartType === 'line'
                  ? 'bg-white text-ink ring-1 ring-inset ring-rule'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Garis
            </button>
          </div>
        </div>
        <div className="relative w-full">
          {trendChartType === 'bar' ? (
            <BarChart
              data={trendRows}
              xDataKey="label"
              animationDuration={250}
              aspectRatio="2 / 1"
            >
              <Grid horizontal />
              {TREND_DATASETS.map((set) => (
                <Bar key={set.key} dataKey={set.key} fill={set.color} />
              ))}
              <BarXAxis maxLabels={12} />
              <BarYAxis />
              <ChartTooltip rows={trendTooltipRows} />
            </BarChart>
          ) : (
            <LineChart
              data={trendRows}
              xDataKey="date"
              animationDuration={250}
              aspectRatio="2 / 1"
            >
              <Grid horizontal />
              {TREND_DATASETS.map((set) => (
                <Line
                  key={set.key}
                  dataKey={set.key}
                  stroke={set.color}
                  showMarkers
                />
              ))}
              <XAxis labels={trend.labels} numTicks={trend.labels.length} />
              <YAxis formatValue={(v) => String(Math.round(v))} />
              <ChartTooltip
                showDatePill={false}
                content={({ point, index }) => (
                  <TooltipContent
                    title={trend.labels[index] ?? ''}
                    rows={trendTooltipRows(point)}
                  />
                )}
              />
            </LineChart>
          )}
        </div>
      </div>

      {/* Grafik 2: distribusi kategori bahaya dari CAPA nyata */}
      <div className="lg:col-span-5 bg-paper-2 rounded-xl p-6 border border-rule flex flex-col">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Distribusi Kategori Bahaya
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Dihitung dari temuan CAPA nyata — {periodLabel}
            </p>
          </div>
          {!isReadOnly && onManageHazards && (
            <button
              type="button"
              onClick={onManageHazards}
              className="shrink-0 px-3 py-1.5 rounded-md text-xs font-medium text-ink bg-white border border-rule hover:bg-paper-3 transition cursor-pointer whitespace-nowrap active:scale-[0.98]"
            >
              Kelola Kategori
            </button>
          )}
        </div>
        {totalFindings === 0 ? (
          <div className="relative min-h-[200px] w-full flex flex-col items-center justify-center text-center my-auto px-4">
            <p className="text-xs font-medium text-ink">
              Belum ada temuan pada periode ini
            </p>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              Catat temuan CAPA terlebih dahulu — diagram terisi otomatis dari
              kategori bahaya temuan tersebut.
            </p>
          </div>
        ) : (
          <div className="relative h-[200px] w-full flex items-center justify-center my-auto">
            <PieChart
              data={pieData}
              innerRadius={66}
              enterTransition={{ duration: 0.25, ease: 'easeOut' }}
            >
              {pieData.map((_, i) => (
                <PieSlice key={i} index={i} />
              ))}
              <PieCenter defaultLabel="temuan" />
            </PieChart>
          </div>
        )}
        <div className="mt-4 pt-4 border-t border-paper-3 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
          {hazardSlices.map((slice) => (
            <div key={slice.id} className="flex items-center justify-between py-0.5">
              <span className="flex items-center gap-2 text-muted truncate">
                <span
                  className="w-2.5 h-2.5 rounded-md shrink-0"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="truncate">{slice.label}</span>
              </span>
              <span className="font-mono font-medium text-ink tabular-nums ml-2">
                {slice.count} ({slice.percent}%)
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
