import React, { useEffect, useRef, useState } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import type { HazardSlice, TrendSeries } from '../types/hse';

Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  DoughnutController,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
);

interface ChartsSectionProps {
  trend: TrendSeries;
  hazardSlices: HazardSlice[];
  periodLabel: string;
  visible: boolean;
  isReadOnly?: boolean;
  onManageHazards?: () => void;
}

const TREND_DATASETS = [
  { label: 'Unsafe Condition', color: '#1D4ED8' },
  { label: 'Unsafe Act', color: '#7A5200' },
  { label: 'Near Miss', color: '#5A625C' },
  { label: 'Kecelakaan Kerja', color: '#B3261E' },
];

export const ChartsSection: React.FC<ChartsSectionProps> = ({
  trend,
  hazardSlices,
  periodLabel,
  visible,
  isReadOnly = false,
  onManageHazards,
}) => {
  const [trendChartType, setTrendChartType] = useState<'bar' | 'line'>('bar');
  const trendCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hazardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trendChartRef = useRef<Chart | null>(null);
  const hazardChartRef = useRef<Chart | null>(null);

  const totalFindings = hazardSlices.reduce((sum, slice) => sum + slice.count, 0);

  useEffect(() => {
    if (!visible) return;
    const canvas = trendCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (trendChartRef.current) {
      trendChartRef.current.destroy();
      trendChartRef.current = null;
    }

    Chart.defaults.font.family = "ui-sans-serif, system-ui, sans-serif";
    Chart.defaults.color = '#5A625C';

    const isLine = trendChartType === 'line';
    trendChartRef.current = new Chart(ctx, {
      type: trendChartType,
      data: {
        labels: trend.labels,
        datasets: TREND_DATASETS.map((set, idx) => ({
          label: set.label,
          data: idx === 0 ? trend.uc : idx === 1 ? trend.ua : idx === 2 ? trend.nm : trend.kk,
          backgroundColor: set.color,
          borderColor: set.color,
          borderRadius: isLine ? 0 : 8,
          barPercentage: 0.7,
          categoryPercentage: 0.68,
          fill: false,
          tension: 0.3,
          pointRadius: isLine ? 4 : 0,
          pointHoverRadius: isLine ? 6 : 0,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 7,
              padding: 16,
              font: { size: 12, weight: 500 },
            },
          },
          tooltip: {
            backgroundColor: '#1B1F1C',
            padding: 12,
            cornerRadius: 6,
            titleFont: { size: 12, weight: 600 },
            bodyFont: { size: 12 },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { size: 12 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: '#E9EBE7' },
            border: { display: false },
            ticks: { precision: 0, font: { size: 12 } },
          },
        },
      },
    });

    return () => {
      if (trendChartRef.current) {
        trendChartRef.current.destroy();
        trendChartRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, trendChartType]);

  useEffect(() => {
    if (!visible) return;
    const canvas = hazardCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (hazardChartRef.current) {
      hazardChartRef.current.destroy();
      hazardChartRef.current = null;
    }

    hazardChartRef.current = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: hazardSlices.map((slice) => slice.label),
        datasets: [
          {
            data: hazardSlices.map((slice) => slice.count),
            backgroundColor: hazardSlices.map((slice) => slice.color),
            borderWidth: 3,
            borderColor: '#FFFFFF',
            hoverOffset: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '73%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#1B1F1C',
            padding: 12,
            cornerRadius: 6,
            callbacks: {
              label(context) {
                const slice = hazardSlices[context.dataIndex];
                if (!slice) return '';
                return ` ${slice.label}: ${slice.count} temuan (${slice.percent}%)`;
              },
            },
          },
        },
      },
    });

    return () => {
      if (hazardChartRef.current) {
        hazardChartRef.current.destroy();
        hazardChartRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useEffect(() => {
    if (trendChartRef.current) {
      trendChartRef.current.data.labels = trend.labels;
      trendChartRef.current.data.datasets[0].data = trend.uc;
      trendChartRef.current.data.datasets[1].data = trend.ua;
      trendChartRef.current.data.datasets[2].data = trend.nm;
      trendChartRef.current.data.datasets[3].data = trend.kk;
      trendChartRef.current.update();
    }
    if (hazardChartRef.current) {
      hazardChartRef.current.data.labels = hazardSlices.map((slice) => slice.label);
      hazardChartRef.current.data.datasets[0].data = hazardSlices.map((slice) => slice.count);
      hazardChartRef.current.data.datasets[0].backgroundColor = hazardSlices.map(
        (slice) => slice.color
      );
      hazardChartRef.current.update();
    }
  }, [trend, hazardSlices]);

  useEffect(() => {
    if (!visible) return;
    const rafId = requestAnimationFrame(() => {
      trendChartRef.current?.resize();
      hazardChartRef.current?.resize();
    });
    return () => cancelAnimationFrame(rafId);
  }, [visible]);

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
        <div className="relative flex-1 min-h-[260px] w-full">
          <canvas ref={trendCanvasRef} />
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
              className="shrink-0 px-3 py-1.5 rounded-md text-xs font-medium text-ink bg-white border border-rule hover:bg-paper-3 transition cursor-pointer whitespace-nowrap"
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
            <canvas ref={hazardCanvasRef} />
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
