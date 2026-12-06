import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  addDaysIso,
  APAR_CHECKLIST_META,
  computeAparHealth,
  formatShortIdDate,
  getTodayIsoDate,
  zoneLabels,
} from '../data/initialData';
import type { AparChecklist, AparFilter, AparRecord, ZoneKey } from '../types/hse';

interface AparSectionProps {
  items: AparRecord[];
  isReadOnly?: boolean;
  currentZone: ZoneKey;
  defaultInspector: string;
  onOpenAddModal: () => void;
  onSaveInspection: (
    code: string,
    updates: {
      checklist: AparChecklist;
      lastCheckedDate: string;
      nextMaintenanceDate: string;
      inspector: string;
      notes: string;
      expiryDate?: string;
    },
    successMessage: string
  ) => Promise<void>;
  onDelete?: (code: string) => void;
}

const zoneShortLabels: Record<Exclude<ZoneKey, 'ALL'>, string> = {
  EARTHWORK: 'STA 12+400 Earthwork',
  BRIDGE: 'STA 15+800 Jembatan',
  PLANT: 'Batching Plant & Workshop',
};

export const AparSection: React.FC<AparSectionProps> = ({
  items,
  isReadOnly = false,
  currentZone,
  defaultInspector,
  onOpenAddModal,
  onSaveInspection,
  onDelete,
}) => {
  const [filter, setFilter] = useState<AparFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCode, setExpandedCode] = useState<string | null>(null);
  const [draftChecklist, setDraftChecklist] = useState<AparChecklist | null>(null);
  const [draftInspector, setDraftInspector] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [savingCode, setSavingCode] = useState<string | null>(null);

  const zoneItems = useMemo(() => {
    return items
      .filter((item) => currentZone === 'ALL' || item.zone === currentZone)
      .map((item) => ({ item, health: computeAparHealth(item) }));
  }, [items, currentZone]);

  const summary = useMemo(() => {
    const total = zoneItems.length;
    const expired = zoneItems.filter((x) => x.health.status === 'EXPIRED').length;
    const maintenance = zoneItems.filter((x) => x.health.status === 'MAINTENANCE').length;
    const ready = total - expired - maintenance;
    return { total, expired, maintenance, ready, attention: expired + maintenance };
  }, [zoneItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return zoneItems
      .filter(({ item, health }) => {
        if (filter === 'EXPIRED' && health.status !== 'EXPIRED') return false;
        if (filter === 'ATTENTION' && health.status === 'READY') return false;
        if (filter === 'READY' && health.status !== 'READY') return false;
        if (!q) return true;
        return (
          item.code.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q) ||
          item.type.toLowerCase().includes(q) ||
          item.inspector.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const rank = { EXPIRED: 0, MAINTENANCE: 1, READY: 2 };
        if (rank[a.health.status] !== rank[b.health.status]) {
          return rank[a.health.status] - rank[b.health.status];
        }
        return a.health.daysToExpiry - b.health.daysToExpiry;
      });
  }, [zoneItems, filter, searchQuery]);

  const handleToggleExpand = (apar: AparRecord) => {
    if (expandedCode === apar.code) {
      setExpandedCode(null);
      setDraftChecklist(null);
      return;
    }
    setExpandedCode(apar.code);
    setDraftChecklist({ ...apar.checklist });
    setDraftInspector(apar.inspector || defaultInspector || 'Tim HSE PT. DMT');
    setDraftNotes(apar.notes || '');
  };

  const handleToggleCheckItem = (key: keyof AparChecklist) => {
    setDraftChecklist((prev) => (prev ? { ...prev, [key]: !prev[key] } : prev));
  };

  const handleSaveRoutineCheck = async (apar: AparRecord) => {
    if (!draftChecklist || savingCode) return;
    setSavingCode(apar.code);
    try {
      const today = getTodayIsoDate();
      const nextMaint = addDaysIso(today, 30);
      await onSaveInspection(
        apar.code,
        {
          checklist: draftChecklist,
          lastCheckedDate: today,
          nextMaintenanceDate: nextMaint,
          inspector: draftInspector.trim() || defaultInspector || 'Tim HSE PT. DMT',
          notes: draftNotes.trim(),
        },
        `Ceklist ${apar.code} disimpan. Jadwal inspeksi berikutnya: ${formatShortIdDate(nextMaint)}.`
      );
      setExpandedCode(null);
      setDraftChecklist(null);
    } finally {
      setSavingCode(null);
    }
  };

  const handleRecordRefill = async (apar: AparRecord) => {
    if (savingCode) return;
    setSavingCode(apar.code);
    try {
      const today = getTodayIsoDate();
      const nextExp = addDaysIso(today, 365);
      const nextMaint = addDaysIso(today, 30);
      const allOkChecklist: AparChecklist = {
        pressureOk: true,
        pinSealOk: true,
        hoseNozzleOk: true,
        bodyCylinderOk: true,
        accessClearOk: true,
        powderNotClumpedOk: true,
      };
      await onSaveInspection(
        apar.code,
        {
          checklist: allOkChecklist,
          lastCheckedDate: today,
          nextMaintenanceDate: nextMaint,
          expiryDate: nextExp,
          inspector: draftInspector.trim() || defaultInspector || 'Tim HSE PT. DMT',
          notes:
            draftNotes.trim() ||
            `Refill & pengecekan selesai pada ${formatShortIdDate(today)}. Tabung siap pakai.`,
        },
        `Refill ${apar.code} dicatat. Masa berlaku diperpanjang hingga ${formatShortIdDate(nextExp)}.`
      );
      setExpandedCode(null);
      setDraftChecklist(null);
    } finally {
      setSavingCode(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 4 Compact APAR Status KPIs */}
      <section
        aria-label="Ringkasan Status APAR"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
      >
        <div className="bg-paper-2 rounded-[14px] p-5 border border-[#DDD5C2] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#6E665C]">Total Unit APAR</span>
            <div className="w-8 h-8 rounded-md bg-[#FBE3C8] text-[#7A4A12] flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-display text-2xl font-semibold text-[#28221B] tabular-nums">
              {summary.total}
            </div>
            <p className="text-xs text-[#6E665C] mt-0.5 truncate">{zoneLabels[currentZone]}</p>
          </div>
        </div>

        <div className="bg-paper-2 rounded-[14px] p-5 border border-[#DDD5C2] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#6E665C]">Siap Pakai (6/6 OK)</span>
            <div className="w-8 h-8 rounded-md bg-[#DDEBD9] text-[#2F7A4A] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-display text-2xl font-semibold text-[#2F7A4A] tabular-nums">
              {summary.ready}
            </div>
            <p className="text-xs text-[#6E665C] mt-0.5">Aktif &amp; lolos ceklist bulanan</p>
          </div>
        </div>

        <div className="bg-paper-2 rounded-[14px] p-5 border border-[#DDD5C2] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#6E665C]">Segera EXP / Maintenance</span>
            <div className="w-8 h-8 rounded-md bg-[#F6ECD2] text-[#B07A1A] flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-display text-2xl font-semibold text-[#B07A1A] tabular-nums">
              {summary.maintenance}
            </div>
            <p className="text-xs text-[#6E665C] mt-0.5">EXP ≤ 30 hari, jadwal cek, / rusak</p>
          </div>
        </div>

        <div className="bg-paper-2 rounded-[14px] p-5 border border-[#DDD5C2] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#6E665C]">Kadaluarsa (EXP)</span>
            <div className="w-8 h-8 rounded-md bg-[#F7E4D9] text-[#9E2B1E] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-display text-2xl font-semibold text-[#9E2B1E] tabular-nums">
              {summary.expired}
            </div>
            <p className="text-xs text-[#6E665C] mt-0.5">Wajib refill / hydrotest segera</p>
          </div>
        </div>
      </section>

      {/* Main APAR Checklist & Countdown Panel */}
      <section className="bg-paper-2 rounded-[14px] border border-[#DDD5C2] overflow-hidden">
        {/* Header & Controls */}
        <div className="p-6 border-b border-[#EDE6D6] flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#28221B]">
                Ceklist Lokasi APAR &amp; Countdown Kadaluarsa
              </h2>
              <p className="text-xs text-[#6E665C] mt-0.5">
                Inspeksi 6 titik standar Permenakertrans PER.04/MEN/1980 —{' '}
                {isReadOnly
                  ? 'Mode Tamu (lihat saja) — klik unit untuk melihat detail ceklist'
                  : 'Klik unit untuk mengisi ceklist atau mencatat refill'}
              </p>
            </div>
            {!isReadOnly && (
              <button
                type="button"
                onClick={onOpenAddModal}
                className="inline-flex items-center justify-center gap-1.5 bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] px-4 py-2 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Unit APAR</span>
              </button>
            )}
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Segmented Status Filter */}
            <div className="inline-flex flex-wrap items-center gap-1 bg-[#EDE6D6] p-1 rounded-md self-start">
              {(
                [
                  { key: 'ALL', label: `Semua (${summary.total})` },
                  { key: 'ATTENTION', label: `Perlu Tindakan (${summary.attention})` },
                  { key: 'EXPIRED', label: `Kadaluarsa (${summary.expired})` },
                  { key: 'READY', label: `Siap Pakai (${summary.ready})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                    filter === tab.key
                      ? 'bg-paper-2 text-[#7A4A12] shadow-xs'
                      : 'text-[#6E665C] hover:text-[#28221B]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Google Pill Search */}
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-[#6E665C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode, lokasi, media..."
                aria-label="Cari unit APAR"
                className="w-full bg-[#EDE6D6] focus:bg-paper-2 border border-transparent focus:border-[#DF7A2E] rounded-md pl-10 pr-4 py-2 text-xs text-[#28221B] placeholder:text-[#6E665C] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/15 transition"
              />
            </div>
          </div>
        </div>

        {/* Unit List with Inline Expandable 6-Point Checklist */}
        <div className="divide-y divide-[#EDE6D6]">
          {filteredItems.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-3">
              <Flame className="w-7 h-7 text-[#A39A89] mx-auto" />
              <p className="text-sm font-medium text-[#28221B]">
                Tidak ada unit APAR yang sesuai filter
              </p>
              <p className="text-xs text-[#6E665C]">
                Ubah kata kunci pencarian, zona proyek, atau tambahkan unit APAR baru.
              </p>
            </div>
          ) : (
            filteredItems.map(({ item, health }) => {
              const isExpanded = expandedCode === item.code;
              const isSaving = savingCode === item.code;

              const statusColorClass =
                health.status === 'EXPIRED'
                  ? 'text-[#9E2B1E]'
                  : health.status === 'MAINTENANCE'
                    ? 'text-[#B07A1A]'
                    : 'text-[#2F7A4A]';

              const expiryCountdownClass =
                health.daysToExpiry <= 0
                  ? 'text-[#9E2B1E] font-semibold'
                  : health.daysToExpiry <= 30
                    ? 'text-[#B07A1A] font-semibold'
                    : 'text-[#2F7A4A] font-medium';

              const maintCountdownClass =
                health.daysToMaintenance < 0
                  ? 'text-[#9E2B1E] font-semibold'
                  : health.daysToMaintenance <= 7
                    ? 'text-[#B07A1A] font-medium'
                    : 'text-[#6E665C]';

              return (
                <div key={item.code} className="transition">
                  {/* Main Unit Row */}
                  <div className="px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F6F1E7]/80 transition">
                    {/* Col 1: Code, Location, Media */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#28221B]">{item.code}</span>
                        <span className="text-[#DDD5C2]" aria-hidden="true">
                          —
                        </span>
                        <span className="text-[#6E665C]">
                          {item.type} — {item.capacity}
                        </span>
                        <span className="text-[#DDD5C2]" aria-hidden="true">
                          —
                        </span>
                        <span className={`font-semibold ${statusColorClass}`}>
                          {health.statusLabel}
                        </span>
                      </div>
                      <div className="flex items-start gap-1.5 text-sm font-medium text-[#28221B]">
                        <MapPin className="w-3.5 h-3.5 text-[#6E665C] mt-1 shrink-0" />
                        <span>{item.location}</span>
                      </div>
                      <p className="text-xs text-[#6E665C]">
                        {zoneShortLabels[item.zone]} — Dicek terakhir{' '}
                        {formatShortIdDate(item.lastCheckedDate)} oleh {item.inspector}
                      </p>
                    </div>

                    {/* Col 2: Countdown EXP & Maintenance + Checklist Score */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-5 lg:gap-7 shrink-0">
                      <div className="min-w-[140px]">
                        <span className="block text-[11px] text-[#6E665C]">Countdown EXP</span>
                        <span className={`text-xs tabular-nums ${expiryCountdownClass}`}>
                          {health.expiryCountdownLabel}
                        </span>
                        <span className="block text-[11px] text-[#6E665C] tabular-nums">
                          {formatShortIdDate(item.expiryDate)}
                        </span>
                      </div>

                      <div className="min-w-[135px]">
                        <span className="block text-[11px] text-[#6E665C]">
                          Jadwal Maintenance
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs tabular-nums ${maintCountdownClass}`}
                        >
                          <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                          <span>{health.maintenanceCountdownLabel}</span>
                        </span>
                        <span className="block text-[11px] text-[#6E665C] tabular-nums">
                          {formatShortIdDate(item.nextMaintenanceDate)}
                        </span>
                      </div>

                      <div className="min-w-[74px]">
                        <span className="block text-[11px] text-[#6E665C]">Ceklist</span>
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            health.passedChecks === health.totalChecks
                              ? 'text-[#2F7A4A]'
                              : 'text-[#B07A1A]'
                          }`}
                        >
                          {health.passedChecks}/{health.totalChecks} OK
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleExpand(item)}
                        aria-expanded={isExpanded}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                          isExpanded
                            ? 'bg-[#DF7A2E] text-[#28221B]'
                            : 'bg-[#EDE6D6] hover:bg-[#DDD5C2] text-[#28221B]'
                        }`}
                      >
                        <span>
                          {isExpanded
                            ? 'Tutup Ceklist'
                            : isReadOnly
                              ? 'Lihat Ceklist'
                              : 'Isi Ceklist'}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expandable 6-Point Checklist Drawer */}
                  {isExpanded && draftChecklist && (
                    <div className="px-6 py-5 bg-[#F6F1E7] border-t border-[#DDD5C2] space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {APAR_CHECKLIST_META.map((check) => {
                          const checked = Boolean(draftChecklist[check.key]);
                          return (
                            <label
                              key={check.key}
                              className={`flex items-start gap-3 p-3.5 rounded-[10px] border transition ${
                                isReadOnly ? 'cursor-default' : 'cursor-pointer'
                              } ${
                                checked
                                  ? 'bg-paper-2 border-[#DDD5C2]'
                                  : 'bg-[#F7E4D9]/50 border-[#E8B8A0]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={isReadOnly}
                                onChange={() => {
                                  if (!isReadOnly) handleToggleCheckItem(check.key);
                                }}
                                className="mt-0.5 w-4 h-4 rounded accent-[#DF7A2E] disabled:opacity-75 shrink-0"
                              />
                              <div className="min-w-0">
                                <span className="block text-xs font-semibold text-[#28221B]">
                                  {check.label}
                                </span>
                                <span className="block text-[11px] text-[#6E665C] mt-0.5 leading-snug">
                                  {check.hint}
                                </span>
                              </div>
                            </label>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label
                            htmlFor={`apar-inspector-${item.code}`}
                            className="block text-xs font-medium text-[#6E665C] mb-1"
                          >
                            Petugas Inspeksi
                          </label>
                          <input
                            id={`apar-inspector-${item.code}`}
                            type="text"
                            maxLength={120}
                            readOnly={isReadOnly}
                            disabled={isReadOnly}
                            value={draftInspector}
                            onChange={(e) => setDraftInspector(e.target.value)}
                            className="w-full bg-paper-2 disabled:bg-[#EDE6D6] border border-[#DDD5C2] rounded-[10px] px-3.5 py-2 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label
                            htmlFor={`apar-notes-${item.code}`}
                            className="block text-xs font-medium text-[#6E665C] mb-1"
                          >
                            Catatan Kondisi / Tindak Lanjut Maintenance
                          </label>
                          <input
                            id={`apar-notes-${item.code}`}
                            type="text"
                            maxLength={400}
                            readOnly={isReadOnly}
                            disabled={isReadOnly}
                            value={draftNotes}
                            onChange={(e) => setDraftNotes(e.target.value)}
                            placeholder="Contoh: Segel baik, jarum tekanan normal, atau perlu refill..."
                            className="w-full bg-paper-2 disabled:bg-[#EDE6D6] border border-[#DDD5C2] rounded-[10px] px-3.5 py-2 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]"
                          />
                        </div>
                      </div>

                      {isReadOnly ? (
                        <div className="pt-2 border-t border-[#DDD5C2] text-[11px] text-[#6E665C]">
                          Mode Tamu (hanya lihat) — Masuk menggunakan akun internal HSE untuk
                          menyimpan hasil inspeksi atau mencatat refill APAR.
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DDD5C2]">
                          <span className="text-[11px] text-[#6E665C]">
                            Menyimpan ceklist otomatis memperbarui tanggal cek ke hari ini &amp;
                            jadwal maintenance +30 hari.
                          </span>
                          <div className="flex flex-wrap items-center gap-2.5">
                            {onDelete && (
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Hapus unit APAR ${item.code} (${item.location})? Tindakan ini tidak bisa dibatalkan.`
                                    )
                                  ) {
                                    onDelete(item.code);
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-paper-2 hover:bg-[#F7E4D9] text-[#9E2B1E] border border-[#E8B8A0] transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Hapus Unit</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleRecordRefill(item)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-paper-2 hover:bg-[#DDEBD9] text-[#2F7A4A] border border-[#DDEBD9] transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${isSaving ? 'animate-spin' : ''}`}
                              />
                              <span>Catat Refill (EXP +1 Thn)</span>
                            </button>
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleSaveRoutineCheck(item)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{isSaving ? 'Menyimpan...' : 'Simpan Hasil Ceklist'}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
