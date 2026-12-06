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
import { HAZARD_FULL_LABELS, HAZARD_LABELS } from '../data/initialData';
import type { ZoneStatsEntry } from '../types/hse';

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
  stats: ZoneStatsEntry;
  visible: boolean;
}

// Balanced Google Material 3 Data Visualization Palette
const HAZARD_COLORS = ['#DF7A2E', '#B07A1A', '#2F7A4A', '#DF7A2E', '#8A8172'];
const HAZARD_DOT_CLASSES = [
  'bg-[#DF7A2E]',
  'bg-[#B07A1A]',
  'bg-[#2F7A4A]',
  'bg-[#DF7A2E]',
  'bg-[#8A8172]',
];

export const ChartsSection: React.FC<ChartsSectionProps> = ({ stats, visible }) => {
  const [trendChartType, setTrendChartType] = useState<'bar' | 'line'>('bar');
  const trendCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hazardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trendChartRef = useRef<Chart | null>(null);
  const hazardChartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = trendCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (trendChartRef.current) {
      trendChartRef.current.destroy();
      trendChartRef.current = null;
    }

    Chart.defaults.font.family = "'Red Hat Text', sans-serif";
    Chart.defaults.color = '#6E665C';

    const isLine = trendChartType === 'line';
    trendChartRef.current = new Chart(ctx, {
      type: trendChartType,
      data: {
        labels: stats.months,
        datasets: [
          {
            label: 'TBM & Safety Patrol',
            data: stats.tbm,
            backgroundColor: '#DF7A2E',
            borderColor: '#DF7A2E',
            borderRadius: isLine ? 0 : 8,
            barPercentage: 0.7,
            categoryPercentage: 0.68,
            fill: false,
            tension: 0.3,
            pointRadius: isLine ? 4 : 0,
            pointHoverRadius: isLine ? 6 : 0,
          },
          {
            label: 'Unsafe Condition',
            data: stats.uc,
            backgroundColor: '#B07A1A',
            borderColor: '#B07A1A',
            borderRadius: isLine ? 0 : 8,
            barPercentage: 0.7,
            categoryPercentage: 0.68,
            fill: false,
            tension: 0.3,
            pointRadius: isLine ? 4 : 0,
            pointHoverRadius: isLine ? 6 : 0,
          },
          {
            label: 'Unsafe Act',
            data: stats.ua,
            backgroundColor: '#2F7A4A',
            borderColor: '#2F7A4A',
            borderRadius: isLine ? 0 : 8,
            barPercentage: 0.7,
            categoryPercentage: 0.68,
            fill: false,
            tension: 0.3,
            pointRadius: isLine ? 4 : 0,
            pointHoverRadius: isLine ? 6 : 0,
          },
          {
            label: 'Near Miss',
            data: stats.nm,
            backgroundColor: '#A39A89',
            borderColor: '#A39A89',
            borderRadius: isLine ? 0 : 8,
            barPercentage: 0.7,
            categoryPercentage: 0.68,
            fill: false,
            tension: 0.3,
            pointRadius: isLine ? 4 : 0,
            pointHoverRadius: isLine ? 6 : 0,
          },
        ],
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
              font: { size: 11, weight: 500 },
            },
          },
          tooltip: {
            backgroundColor: '#28221B',
            padding: 12,
            cornerRadius: 12,
            titleFont: { size: 12, weight: 600 },
            bodyFont: { size: 12 },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { font: { size: 11 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: '#EDE6D6' },
            border: { display: false },
            ticks: { precision: 0, font: { size: 11 } },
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
  }, [trendChartType]);

  useEffect(() => {
    const canvas = hazardCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    hazardChartRef.current = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: HAZARD_FULL_LABELS,
        datasets: [
          {
            data: stats.hazards,
            backgroundColor: HAZARD_COLORS,
            borderWidth: 3,
            borderColor: '#FDFBF6',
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
            backgroundColor: '#28221B',
            padding: 12,
            cornerRadius: 12,
            callbacks: {
              label(context) {
                return ` ${context.label}: ${context.parsed}%`;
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
  }, []);

  useEffect(() => {
    if (trendChartRef.current) {
      trendChartRef.current.data.labels = stats.months;
      trendChartRef.current.data.datasets[0].data = stats.tbm;
      trendChartRef.current.data.datasets[1].data = stats.uc;
      trendChartRef.current.data.datasets[2].data = stats.ua;
      trendChartRef.current.data.datasets[3].data = stats.nm;
      trendChartRef.current.update();
    }
    if (hazardChartRef.current) {
      hazardChartRef.current.data.datasets[0].data = stats.hazards;
      hazardChartRef.current.update();
    }
  }, [stats]);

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
      aria-label="Visualisasi Tren & Kategori Bahaya Proyek Tol"
      className="grid grid-cols-1 lg:grid-cols-12 gap-5"
    >
      {/* Grafik 1 */}
      <div className="lg:col-span-7 bg-paper-2 rounded-[14px] p-6 border border-[#DDD5C2] flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-base font-semibold text-[#28221B]">
              Aktivitas Preventif &amp; Temuan Lapangan
            </h2>
            <p className="text-xs text-[#6E665C] mt-0.5">
              Perbandingan TBM/Patrol terhadap Unsafe Condition, Unsafe Act &amp; Near Miss
            </p>
          </div>
          <div className="inline-flex bg-[#EDE6D6] p-1 rounded-md self-start shrink-0">
            <button
              type="button"
              onClick={() => setTrendChartType('bar')}
              className={`px-3.5 py-1 text-xs font-medium rounded-md transition duration-150 cursor-pointer whitespace-nowrap ${
                trendChartType === 'bar'
                  ? 'bg-paper-2 text-[#7A4A12] shadow-[0_1px_2px_rgba(40,34,27,0.12)]'
                  : 'text-[#6E665C] hover:text-[#28221B]'
              }`}
            >
              Batang
            </button>
            <button
              type="button"
              onClick={() => setTrendChartType('line')}
              className={`px-3.5 py-1 text-xs font-medium rounded-md transition duration-150 cursor-pointer whitespace-nowrap ${
                trendChartType === 'line'
                  ? 'bg-paper-2 text-[#7A4A12] shadow-[0_1px_2px_rgba(40,34,27,0.12)]'
                  : 'text-[#6E665C] hover:text-[#28221B]'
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

      {/* Grafik 2 */}
      <div className="lg:col-span-5 bg-paper-2 rounded-[14px] p-6 border border-[#DDD5C2] flex flex-col">
        <div className="mb-4">
          <h2 className="font-display text-base font-semibold text-[#28221B]">
            Distribusi Kategori Bahaya
          </h2>
          <p className="text-xs text-[#6E665C] mt-0.5">
            Klasifikasi potensi bahaya konstruksi tol PT. DMT
          </p>
        </div>
        <div className="relative h-[200px] w-full flex items-center justify-center my-auto">
          <canvas ref={hazardCanvasRef} />
        </div>
        <div className="mt-4 pt-4 border-t border-[#EDE6D6] grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
          {HAZARD_LABELS.map((label, idx) => (
            <div key={label} className="flex items-center justify-between py-0.5">
              <span className="flex items-center gap-2 text-[#6E665C] truncate">
                <span className={`w-2.5 h-2.5 rounded-md shrink-0 ${HAZARD_DOT_CLASSES[idx]}`} />
                <span className="truncate">{label}</span>
              </span>
              <span className="font-mono font-medium text-[#28221B] tabular-nums ml-2">
                {stats.hazards[idx]}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
