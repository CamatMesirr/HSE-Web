import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FilePlus2,
  FileText,
  Flame,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  computeAparHealth,
  computeK3DocValidity,
  formatShortIdDate,
  zoneLabels,
} from '../data/initialData';
import type {
  AparRecord,
  CapaItem,
  EmployeeRecord,
  K3DocumentRecord,
  SidebarModule,
  ZoneKey,
  ZoneStatsEntry,
} from '../types/hse';

interface HomeDashboardProps {
  userName: string;
  isReadOnly?: boolean;
  currentZone: ZoneKey;
  periodLabel: string;
  stats: ZoneStatsEntry;
  capaItems: CapaItem[];
  aparItems: AparRecord[];
  k3Docs: K3DocumentRecord[];
  employees: EmployeeRecord[];
  onNavigate: (mod: SidebarModule) => void;
  onOpenReportModal: () => void;
  onOpenAparModal: () => void;
  onOpenK3DocModal: () => void;
  onOpenEmployeeModal: () => void;
  onOpenCapaLightbox: (id: string) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  userName,
  isReadOnly = false,
  currentZone,
  periodLabel,
  stats,
  capaItems,
  aparItems,
  k3Docs,
  employees,
  onNavigate,
  onOpenReportModal,
  onOpenAparModal,
  onOpenK3DocModal,
  onOpenEmployeeModal,
  onOpenCapaLightbox,
}) => {
  const firstName = useMemo(() => {
    const cleaned = (userName || 'Tim HSE').trim();
    return cleaned.split(/\s+/)[0] || 'Tim HSE';
  }, [userName]);

  const zoneCapa = useMemo(
    () => capaItems.filter((item) => currentZone === 'ALL' || item.zone === currentZone),
    [capaItems, currentZone]
  );

  const openCapaList = useMemo(
    () => zoneCapa.filter((item) => item.status === 'OPEN'),
    [zoneCapa]
  );

  const capaRate = useMemo(() => {
    if (zoneCapa.length === 0) return 100;
    const closed = zoneCapa.length - openCapaList.length;
    return (closed / zoneCapa.length) * 100;
  }, [zoneCapa.length, openCapaList.length]);

  const zoneAparWithHealth = useMemo(() => {
    return aparItems
      .filter((item) => currentZone === 'ALL' || item.zone === currentZone)
      .map((item) => ({ item, health: computeAparHealth(item) }))
      .sort((a, b) => {
        const rank = { EXPIRED: 0, MAINTENANCE: 1, READY: 2 };
        if (rank[a.health.status] !== rank[b.health.status]) {
          return rank[a.health.status] - rank[b.health.status];
        }
        return a.health.daysToExpiry - b.health.daysToExpiry;
      });
  }, [aparItems, currentZone]);

  const aparStats = useMemo(() => {
    const total = zoneAparWithHealth.length;
    const expired = zoneAparWithHealth.filter((a) => a.health.status === 'EXPIRED').length;
    const maintenance = zoneAparWithHealth.filter((a) => a.health.status === 'MAINTENANCE').length;
    const ready = total - expired - maintenance;
    const attention = zoneAparWithHealth.filter((a) => a.health.status !== 'READY');
    return { total, expired, maintenance, ready, attention };
  }, [zoneAparWithHealth]);

  const zoneEmployees = useMemo(
    () =>
      employees.filter(
        (emp) => currentZone === 'ALL' || emp.zone === 'ALL' || emp.zone === currentZone
      ),
    [employees, currentZone]
  );

  const expiringCertCount = useMemo(() => {
    let count = 0;
    for (const emp of zoneEmployees) {
      for (const cert of emp.certifications || []) {
        if (cert.status === 'EXPIRING') count += 1;
      }
    }
    return count;
  }, [zoneEmployees]);

  const k3DocsSummary = useMemo(() => {
    const zoneDocs = k3Docs.filter(
      (doc) => currentZone === 'ALL' || doc.zone === 'ALL' || doc.zone === currentZone
    );
    let activeCount = 0;
    let reviewOrExpired = 0;
    let ptwJsaCount = 0;
    for (const doc of zoneDocs) {
      const v = computeK3DocValidity(doc);
      if (v.effectiveStatus === 'ACTIVE') activeCount += 1;
      if (v.effectiveStatus === 'REVIEW' || v.effectiveStatus === 'EXPIRED') reviewOrExpired += 1;
      if (doc.category === 'PTW' || doc.category === 'JSA') ptwJsaCount += 1;
    }
    return { total: zoneDocs.length, activeCount, reviewOrExpired, ptwJsaCount };
  }, [k3Docs, currentZone]);

  return (
    <div className="space-y-7">
      {/* Clean Welcome Banner & Quick Actions */}
      <section className="bg-white rounded-3xl border border-[#E8EAED] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-[#1967D2]">
            {zoneLabels[currentZone]} · {periodLabel}
          </p>
          <h2 className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight text-[#202124] [text-wrap:balance]">
            Halo, {firstName}. Berikut ringkasan keselamatan proyek hari ini.
          </h2>
          <p className="text-xs sm:text-sm text-[#5F6368] leading-relaxed">
            Pantau temuan CAPA terbuka, kesiapan unit APAR di lapangan, dan kepatuhan K3 proyek
            tol PT. Daya Mulia Turangga secara ringkas.
          </p>
        </div>

        {!isReadOnly && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenReportModal}
              className="inline-flex items-center gap-2 bg-[#1A73E8] hover:bg-[#1557B0] text-white px-4 py-2.5 rounded-full text-xs font-medium transition cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Catat Temuan</span>
            </button>
            <button
              type="button"
              onClick={onOpenAparModal}
              className="inline-flex items-center gap-2 bg-[#F8F9FA] hover:bg-[#F1F3F4] text-[#202124] border border-[#DADCE0] px-4 py-2.5 rounded-full text-xs font-medium transition cursor-pointer whitespace-nowrap"
            >
              <Flame className="w-3.5 h-3.5 text-[#D93025]" />
              <span>Tambah APAR</span>
            </button>
            <button
              type="button"
              onClick={onOpenK3DocModal}
              className="inline-flex items-center gap-2 bg-[#F8F9FA] hover:bg-[#F1F3F4] text-[#202124] border border-[#DADCE0] px-4 py-2.5 rounded-full text-xs font-medium transition cursor-pointer whitespace-nowrap"
            >
              <FilePlus2 className="w-3.5 h-3.5 text-[#1967D2]" />
              <span>Dokumen K3</span>
            </button>
            <button
              type="button"
              onClick={onOpenEmployeeModal}
              className="inline-flex items-center gap-2 bg-[#F8F9FA] hover:bg-[#F1F3F4] text-[#202124] border border-[#DADCE0] px-4 py-2.5 rounded-full text-xs font-medium transition cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#1E8E3E]" />
              <span>Karyawan Baru</span>
            </button>
          </div>
        )}
      </section>

      {/* 4 Airy Executive Summary Cards (Direct Navigation) */}
      <section
        aria-label="Ringkasan Cepat Modul HSE"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
      >
        <button
          type="button"
          onClick={() => onNavigate('OVERVIEW')}
          className="text-left bg-white rounded-3xl p-5 sm:p-6 border border-[#E8EAED] hover:border-[#1A73E8]/50 transition flex flex-col justify-between cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#5F6368]">Safe Man-Hours</span>
            <div className="w-8 h-8 rounded-full bg-[#E8F0FE] text-[#1A73E8] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3">
            <div className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#202124] tabular-nums">
              {stats.manhours.toLocaleString('id-ID')}
            </div>
            <p className="text-xs text-[#5F6368] mt-1">
              TRIR {stats.trir.toFixed(2)} · Zero LTI
            </p>
          </div>
          <div className="pt-3 border-t border-[#F1F3F4] flex items-center justify-between text-xs text-[#1967D2] font-medium">
            <span>Buka KPI &amp; Grafik</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('CAPA')}
          className="text-left bg-white rounded-3xl p-5 sm:p-6 border border-[#E8EAED] hover:border-[#1A73E8]/50 transition flex flex-col justify-between cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#5F6368]">Temuan CAPA</span>
            <div className="w-8 h-8 rounded-full bg-[#FEF7E0] text-[#E37400] flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3">
            <div className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#202124] tabular-nums">
              {openCapaList.length}{' '}
              <span className="text-sm font-medium text-[#5F6368]">Open</span>
            </div>
            <p className="text-xs text-[#5F6368] mt-1 tabular-nums">
              {capaRate.toFixed(1).replace('.', ',')}% dari {zoneCapa.length} temuan ditutup
            </p>
          </div>
          <div className="pt-3 border-t border-[#F1F3F4] flex items-center justify-between text-xs text-[#1967D2] font-medium">
            <span>Kelola Log CAPA</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('APAR')}
          className="text-left bg-white rounded-3xl p-5 sm:p-6 border border-[#E8EAED] hover:border-[#1A73E8]/50 transition flex flex-col justify-between cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#5F6368]">Kesiapan APAR</span>
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                aparStats.expired > 0
                  ? 'bg-[#FCE8E6] text-[#D93025]'
                  : aparStats.maintenance > 0
                    ? 'bg-[#FEF7E0] text-[#E37400]'
                    : 'bg-[#E6F4EA] text-[#1E8E3E]'
              }`}
            >
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3">
            <div className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#202124] tabular-nums">
              {aparStats.ready}/{aparStats.total}{' '}
              <span className="text-sm font-medium text-[#5F6368]">Siap</span>
            </div>
            <p className="text-xs text-[#5F6368] mt-1 tabular-nums">
              {aparStats.expired > 0
                ? `${aparStats.expired} kadaluarsa · ${aparStats.maintenance} maintenance`
                : aparStats.maintenance > 0
                  ? `${aparStats.maintenance} unit perlu perhatian`
                  : 'Seluruh unit aktif & terawat'}
            </p>
          </div>
          <div className="pt-3 border-t border-[#F1F3F4] flex items-center justify-between text-xs text-[#1967D2] font-medium">
            <span>Buka Ceklist APAR</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('EMPLOYEES')}
          className="text-left bg-white rounded-3xl p-5 sm:p-6 border border-[#E8EAED] hover:border-[#1A73E8]/50 transition flex flex-col justify-between cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#5F6368]">Personel &amp; SIO</span>
            <div className="w-8 h-8 rounded-full bg-[#E6F4EA] text-[#1E8E3E] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="my-3">
            <div className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#202124] tabular-nums">
              {zoneEmployees.length}{' '}
              <span className="text-sm font-medium text-[#5F6368]">Personel</span>
            </div>
            <p className="text-xs text-[#5F6368] mt-1 tabular-nums">
              {expiringCertCount > 0
                ? `${expiringCertCount} sertifikat SIO segera berakhir`
                : 'Semua sertifikasi K3 aktif'}
            </p>
          </div>
          <div className="pt-3 border-t border-[#F1F3F4] flex items-center justify-between text-xs text-[#1967D2] font-medium">
            <span>Lihat Data Karyawan</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>
      </section>

      {/* Priority Attention Strip: 2 Clean Side-by-Side Lists */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Urgent APAR Expiry & Maintenance Countdown */}
        <div className="bg-white rounded-3xl border border-[#E8EAED] overflow-hidden flex flex-col">
          <div className="px-6 py-5 border-b border-[#F1F3F4] flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#202124]">
                Peringatan APAR &amp; Jadwal Maintenance
              </h3>
              <p className="text-xs text-[#5F6368] mt-0.5">
                Unit yang mendekati kadaluarsa atau memerlukan inspeksi segera
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('APAR')}
              className="text-xs font-medium text-[#1967D2] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Semua APAR
            </button>
          </div>

          <div className="divide-y divide-[#F1F3F4] flex-1">
            {aparStats.attention.length === 0 ? (
              <div className="px-6 py-10 text-center space-y-2">
                <CheckCircle2 className="w-6 h-6 text-[#1E8E3E] mx-auto" />
                <p className="text-xs font-medium text-[#202124]">
                  Seluruh APAR pada zona ini dalam kondisi siap pakai
                </p>
                <p className="text-xs text-[#5F6368]">
                  Tidak ada unit kadaluarsa maupun jadwal cek yang tertunda.
                </p>
              </div>
            ) : (
              aparStats.attention.slice(0, 4).map(({ item, health }) => {
                const isExpired = health.status === 'EXPIRED';
                return (
                  <div
                    key={item.code}
                    className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-[#F8F9FA] transition"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#202124]">{item.code}</span>
                        <span className="text-[#DADCE0]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#5F6368] truncate">
                          {item.type} ({item.capacity})
                        </span>
                      </div>
                      <p className="text-xs font-medium text-[#202124] truncate">{item.location}</p>
                      <p className="text-[11px] text-[#5F6368] tabular-nums">
                        Ceklist {health.passedChecks}/{health.totalChecks} OK · EXP{' '}
                        {formatShortIdDate(item.expiryDate)}
                      </p>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <div
                        className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
                          isExpired ? 'text-[#D93025]' : 'text-[#E37400]'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{health.expiryCountdownLabel}</span>
                      </div>
                      <p className="text-[11px] text-[#5F6368] tabular-nums">
                        {health.maintenanceCountdownLabel}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Open CAPA Action Items */}
        <div className="bg-white rounded-3xl border border-[#E8EAED] overflow-hidden flex flex-col">
          <div className="px-6 py-5 border-b border-[#F1F3F4] flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#202124]">
                Temuan CAPA Menunggu Tindak Lanjut
              </h3>
              <p className="text-xs text-[#5F6368] mt-0.5">
                Prioritas penutupan temuan K3 lapangan dan unggah bukti After
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('CAPA')}
              className="text-xs font-medium text-[#1967D2] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Semua CAPA
            </button>
          </div>

          <div className="divide-y divide-[#F1F3F4] flex-1">
            {openCapaList.length === 0 ? (
              <div className="px-6 py-10 text-center space-y-2">
                <ShieldCheck className="w-6 h-6 text-[#1E8E3E] mx-auto" />
                <p className="text-xs font-medium text-[#202124]">
                  Semua temuan CAPA telah ditutup
                </p>
                <p className="text-xs text-[#5F6368]">
                  Pertahankan inspeksi rutin dan safety patrol di setiap zona STA.
                </p>
              </div>
            ) : (
              openCapaList.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-[#F8F9FA] transition"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#202124]">{item.id}</span>
                      <span className="text-[#DADCE0]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#5F6368]">{item.date}</span>
                      <span className="text-[#DADCE0]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#E37400] font-medium">{item.type}</span>
                    </div>
                    <p className="text-xs text-[#202124] line-clamp-2 leading-relaxed">
                      {item.desc}
                    </p>
                    <p className="text-[11px] text-[#5F6368]">PIC: {item.pic}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenCapaLightbox(item.id)}
                    className="px-3 py-1.5 rounded-full text-xs font-medium text-[#1967D2] bg-[#E8F0FE] hover:bg-[#D2E3FC] transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isReadOnly ? 'Lihat Foto' : 'Verifikasi'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Compact Dokumen K3 Repository Strip */}
      <section className="bg-white rounded-3xl border border-[#E8EAED] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#E8F0FE] text-[#1A73E8] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm font-semibold text-[#202124]">
              Dokumen &amp; Administrasi K3 (JSA, Izin Kerja, Checklist, HIRADC &amp; SOP)
            </h3>
            <p className="text-xs text-[#5F6368] mt-0.5 tabular-nums">
              {k3DocsSummary.total} dokumen tercatat · {k3DocsSummary.activeCount} aktif ·{' '}
              {k3DocsSummary.ptwJsaCount} JSA &amp; PTW
              {k3DocsSummary.reviewOrExpired > 0
                ? ` · ${k3DocsSummary.reviewOrExpired} perlu review / pembaruan`
                : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('DOCS')}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#E8F0FE] hover:bg-[#D2E3FC] text-[#1967D2] text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Buka Dokumen K3</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>
    </div>
  );
};
