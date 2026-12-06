import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  FileText,
  ShieldCheck,
  UserPlus,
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
  RealDashboardStats,
  SidebarModule,
  ZoneKey,
} from '../types/hse';

interface HomeDashboardProps {
  userName: string;
  isReadOnly?: boolean;
  currentZone: ZoneKey;
  periodLabel: string;
  realStats: RealDashboardStats;
  capaItems: CapaItem[];
  aparItems: AparRecord[];
  k3Docs: K3DocumentRecord[];
  employees: EmployeeRecord[];
  charts?: React.ReactNode;
  onNavigate: (mod: SidebarModule) => void;
  onOpenReportModal: () => void;
  onOpenAparModal: () => void;
  onOpenK3DocModal: () => void;
  onOpenEmployeeModal: () => void;
  onOpenManHours: () => void;
  onOpenCapaLightbox: (id: string) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  userName,
  isReadOnly = false,
  currentZone,
  periodLabel,
  realStats,
  capaItems,
  aparItems,
  k3Docs,
  employees,
  charts,
  onNavigate,
  onOpenReportModal,
  onOpenAparModal,
  onOpenK3DocModal,
  onOpenEmployeeModal,
  onOpenManHours,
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
      {/* Ruled head strip: greeting and the four record actions */}
      <section className="border-t-2 border-[#28221B] pt-5 pb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-[#7A4A12]">
            {zoneLabels[currentZone]} — {periodLabel}
          </p>
          <h2 className="font-display text-2xl sm:text-[26px] font-semibold text-[#28221B] [text-wrap:balance]">
            Halo, {firstName}. Berikut ringkasan keselamatan proyek hari ini.
          </h2>
          <p className="text-xs sm:text-sm text-[#6E665C] leading-relaxed">
            Pantau temuan CAPA terbuka, kesiapan unit APAR di lapangan, dan kepatuhan K3 proyek
            tol PT. Daya Mulia Turangga secara ringkas.
          </p>
        </div>

        {!isReadOnly && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenReportModal}
              className="inline-flex items-center gap-2 bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] px-4 h-10 rounded-md text-xs font-medium transition-transform cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Catat Temuan</span>
            </button>
            <button
              type="button"
              onClick={onOpenAparModal}
              className="inline-flex items-center gap-2 bg-paper-2 hover:bg-[#EDE6D6] text-[#28221B] border border-[#DDD5C2] px-4 h-10 rounded-md text-xs font-medium transition-transform cursor-pointer whitespace-nowrap"
            >
              <span>Tambah APAR</span>
            </button>
            <button
              type="button"
              onClick={onOpenK3DocModal}
              className="inline-flex items-center gap-2 bg-paper-2 hover:bg-[#EDE6D6] text-[#28221B] border border-[#DDD5C2] px-4 h-10 rounded-md text-xs font-medium transition-transform cursor-pointer whitespace-nowrap"
            >
              <span>Dokumen K3</span>
            </button>
            <button
              type="button"
              onClick={onOpenEmployeeModal}
              className="inline-flex items-center gap-2 bg-paper-2 hover:bg-[#EDE6D6] text-[#28221B] border border-[#DDD5C2] px-4 h-10 rounded-md text-xs font-medium transition-transform cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#2F7A4A]" />
              <span>Karyawan Baru</span>
            </button>
          </div>
        )}
      </section>

      {/* Ruled figures row: the four module figures, units attached, no icon tiles */}
      <section
        aria-label="Ringkasan Cepat Modul HSE"
        className="ruled grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5"
      >
        <div className="py-5 flex flex-col justify-between group min-h-10">
          <button
            type="button"
            onClick={() => onNavigate('OVERVIEW')}
            className="text-left flex flex-col cursor-pointer"
          >
            <span className="text-xs font-medium text-[#6E665C]">Safe Man-Hours</span>
            {realStats.manhours.manhours === null ? (
              <>
                <span className="font-mono text-2xl sm:text-[28px] font-medium text-[#8A8172] tabular-nums my-2">
                  —
                </span>
                <span className="text-xs text-[#6E665C] tabular-nums">
                  Belum ada data man-hours periode ini
                </span>
              </>
            ) : (
              <>
                <span className="font-mono text-2xl sm:text-[28px] font-medium text-[#28221B] tabular-nums my-2">
                  {realStats.manhours.manhours.toLocaleString('id-ID')}
                </span>
                <span className="text-xs text-[#6E665C] tabular-nums">
                  TRIR{' '}
                  {realStats.manhours.trir === null
                    ? '—'
                    : realStats.manhours.trir.toFixed(2)}{' '}
                  — {realStats.manhours.lti} LTI tercatat
                </span>
              </>
            )}
          </button>
          <span className="pt-3 mt-3 border-t border-[#DDD5C2] flex items-center justify-between gap-2 text-xs text-[#7A4A12] font-medium">
            <button
              type="button"
              onClick={() => onNavigate('OVERVIEW')}
              className="inline-flex items-center gap-1 cursor-pointer hover:underline"
            >
              <span>Buka KPI &amp; Grafik</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
            {!isReadOnly && (
              <button
                type="button"
                onClick={onOpenManHours}
                className="cursor-pointer hover:underline whitespace-nowrap"
              >
                {realStats.manhours.manhours === null ? 'Isi Man-Hours' : 'Ubah Man-Hours'}
              </button>
            )}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('CAPA')}
          className="text-left py-5 flex flex-col justify-between cursor-pointer group min-h-10"
        >
          <span className="text-xs font-medium text-[#6E665C]">Temuan CAPA</span>
          <span className="font-mono text-2xl sm:text-[28px] font-medium text-[#28221B] tabular-nums my-2">
            {openCapaList.length}{' '}
            <span className="text-sm font-medium text-[#6E665C]">Open</span>
          </span>
          <span className="text-xs text-[#6E665C] tabular-nums">
            {zoneCapa.length === 0
              ? 'Belum ada temuan pada periode ini'
              : `${capaRate.toFixed(1).replace('.', ',')}% dari ${zoneCapa.length} temuan ditutup`}
          </span>
          <span className="pt-3 mt-3 border-t border-[#DDD5C2] flex items-center justify-between text-xs text-[#7A4A12] font-medium">
            <span>Kelola Log CAPA</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('APAR')}
          className="text-left py-5 flex flex-col justify-between cursor-pointer group min-h-10"
        >
          <span className="text-xs font-medium text-[#6E665C]">Kesiapan APAR</span>
          <span className="font-mono text-2xl sm:text-[28px] font-medium text-[#28221B] tabular-nums my-2">
            {aparStats.ready}/{aparStats.total}{' '}
            <span className="text-sm font-medium text-[#6E665C]">Siap</span>
          </span>
          <span className="text-xs text-[#6E665C] tabular-nums">
            {aparStats.expired > 0
              ? `${aparStats.expired} kadaluarsa — ${aparStats.maintenance} maintenance`
              : aparStats.maintenance > 0
                ? `${aparStats.maintenance} unit perlu perhatian`
                : 'Seluruh unit aktif & terawat'}
          </span>
          <span className="pt-3 mt-3 border-t border-[#DDD5C2] flex items-center justify-between text-xs text-[#7A4A12] font-medium">
            <span>Buka Ceklist APAR</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('EMPLOYEES')}
          className="text-left py-5 flex flex-col justify-between cursor-pointer group min-h-10"
        >
          <span className="text-xs font-medium text-[#6E665C]">Personel &amp; SIO</span>
          <span className="font-mono text-2xl sm:text-[28px] font-medium text-[#28221B] tabular-nums my-2">
            {zoneEmployees.length}{' '}
            <span className="text-sm font-medium text-[#6E665C]">Personel</span>
          </span>
          <span className="text-xs text-[#6E665C] tabular-nums">
            {expiringCertCount > 0
              ? `${expiringCertCount} sertifikat SIO segera berakhir`
              : 'Semua sertifikasi K3 aktif'}
          </span>
          <span className="pt-3 mt-3 border-t border-[#DDD5C2] flex items-center justify-between text-xs text-[#7A4A12] font-medium">
            <span>Lihat Data Karyawan</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </button>
      </section>

      {/* Diagram temuan & kategori bahaya periode aktif */}
      {charts}

      {/* The ledger first: open CAPA as a ruled table */}
      <section className="bg-paper-2 rounded-[10px] border border-[#DDD5C2] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#DDD5C2] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#28221B]">
              Temuan CAPA Menunggu Tindak Lanjut
            </h3>
            <p className="text-xs text-[#6E665C] mt-0.5">
              Prioritas penutupan temuan K3 lapangan dan unggah bukti After
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('CAPA')}
            className="text-xs font-medium text-[#7A4A12] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            Semua CAPA
          </button>
        </div>

        {openCapaList.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-2">
            <ShieldCheck className="w-6 h-6 text-[#2F7A4A] mx-auto" />
            {zoneCapa.length === 0 ? (
              <>
                <p className="text-xs font-medium text-[#28221B]">
                  Belum ada temuan CAPA pada {zoneLabels[currentZone]} — {periodLabel}
                </p>
                <p className="text-xs text-[#6E665C]">
                  Catat temuan inspeksi lapangan pertama agar beranda terisi data nyata.
                </p>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={onOpenReportModal}
                    className="mt-2 inline-flex items-center gap-1.5 bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] px-4 py-2 rounded-md text-xs font-medium transition cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Catat Temuan</span>
                  </button>
                )}
              </>
            ) : (
              <>
                <p className="text-xs font-medium text-[#28221B]">
                  Semua temuan CAPA telah ditutup
                </p>
                <p className="text-xs text-[#6E665C]">
                  Pertahankan inspeksi rutin dan safety patrol di setiap zona STA.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#DDD5C2] text-xs font-medium text-[#6E665C]">
                  <th scope="col" className="px-6 py-3 font-medium">
                    ID
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Tanggal
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Jenis
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Temuan
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    PIC
                  </th>
                  <th scope="col" className="px-6 py-3 font-medium text-right">
                    Bukti
                  </th>
                </tr>
              </thead>
              <tbody className="ruled">
                {openCapaList.slice(0, 4).map((item) => (
                  <tr key={item.id} className="hover:bg-[#F6F1E7] transition-colors">
                    <td className="px-6 py-4 font-mono font-medium text-xs text-[#28221B] whitespace-nowrap align-top">
                      {item.id}
                    </td>
                    <td className="px-4 py-4 text-xs text-[#6E665C] tabular-nums whitespace-nowrap align-top">
                      {item.date}
                    </td>
                    <td className="px-4 py-4 text-xs text-[#8A6D1F] font-medium whitespace-nowrap align-top">
                      {item.type}
                    </td>
                    <td className="px-4 py-4 text-xs text-[#28221B] leading-relaxed align-top min-w-56">
                      {item.desc}
                    </td>
                    <td className="px-4 py-4 text-xs text-[#6E665C] whitespace-nowrap align-top">
                      {item.pic}
                    </td>
                    <td className="px-6 py-4 text-right align-top">
                      <button
                        type="button"
                        onClick={() => onOpenCapaLightbox(item.id)}
                        className="px-3 h-8 rounded-md text-xs font-medium text-[#28221B] bg-[#DF7A2E] hover:bg-[#C96A1E] transition-transform cursor-pointer whitespace-nowrap"
                      >
                        {isReadOnly ? 'Lihat Foto' : 'Verifikasi'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* APAR attention as a ruled table */}
      <section className="bg-paper-2 rounded-[10px] border border-[#DDD5C2] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#DDD5C2] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#28221B]">
              Peringatan APAR &amp; Jadwal Maintenance
            </h3>
            <p className="text-xs text-[#6E665C] mt-0.5">
              Unit yang mendekati kadaluarsa atau memerlukan inspeksi segera
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('APAR')}
            className="text-xs font-medium text-[#7A4A12] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            Semua APAR
          </button>
        </div>

        {aparStats.attention.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-2">
            <CheckCircle2 className="w-6 h-6 text-[#2F7A4A] mx-auto" />
            {aparStats.total === 0 ? (
              <>
                <p className="text-xs font-medium text-[#28221B]">
                  Belum ada unit APAR tercatat pada {zoneLabels[currentZone]}
                </p>
                <p className="text-xs text-[#6E665C]">
                  Tambahkan unit APAR beserta lokasi dan masa berlakunya.
                </p>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={onOpenAparModal}
                    className="mt-2 inline-flex items-center gap-1.5 bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] px-4 py-2 rounded-md text-xs font-medium transition cursor-pointer"
                  >
                    <span>Tambah APAR</span>
                  </button>
                )}
              </>
            ) : (
              <>
                <p className="text-xs font-medium text-[#28221B]">
                  Seluruh APAR pada zona ini dalam kondisi siap pakai
                </p>
                <p className="text-xs text-[#6E665C]">
                  Tidak ada unit kadaluarsa maupun jadwal cek yang tertunda.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#DDD5C2] text-xs font-medium text-[#6E665C]">
                  <th scope="col" className="px-6 py-3 font-medium">
                    Kode
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Jenis
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Lokasi
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Ceklist
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Kadaluarsa
                  </th>
                  <th scope="col" className="px-6 py-3 font-medium text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="ruled">
                {aparStats.attention.slice(0, 4).map(({ item, health }) => {
                  const isExpired = health.status === 'EXPIRED';
                  return (
                    <tr key={item.code} className="hover:bg-[#F6F1E7] transition-colors">
                      <td className="px-6 py-4 font-mono font-medium text-xs text-[#28221B] whitespace-nowrap align-top">
                        {item.code}
                      </td>
                      <td className="px-4 py-4 text-xs text-[#6E665C] whitespace-nowrap align-top">
                        {item.type} ({item.capacity})
                      </td>
                      <td className="px-4 py-4 text-xs font-medium text-[#28221B] align-top">
                        {item.location}
                      </td>
                      <td className="px-4 py-4 text-xs text-[#6E665C] tabular-nums whitespace-nowrap align-top">
                        {health.passedChecks}/{health.totalChecks} OK
                      </td>
                      <td className="px-4 py-4 text-xs text-[#6E665C] tabular-nums whitespace-nowrap align-top">
                        {formatShortIdDate(item.expiryDate)}
                      </td>
                      <td className="px-6 py-4 text-right align-top">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
                            isExpired ? 'text-[#9E2B1E]' : 'text-[#8A6D1F]'
                          }`}
                        >
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{health.expiryCountdownLabel}</span>
                        </span>
                        <span className="block text-[11px] text-[#6E665C] tabular-nums mt-1">
                          {health.maintenanceCountdownLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Compact Dokumen K3 Repository Strip */}
      <section className="bg-paper-2 rounded-[10px] border border-[#DDD5C2] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-md bg-[#FBE3C8] text-[#7A4A12] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm font-semibold text-[#28221B]">
              Dokumen &amp; Administrasi K3 (JSA, Izin Kerja, Checklist, HIRADC &amp; SOP)
            </h3>
            <p className="text-xs text-[#6E665C] mt-0.5 tabular-nums">
              {k3DocsSummary.total === 0
                ? 'Belum ada dokumen K3 tercatat — tambah dokumen pertama.'
                : `${k3DocsSummary.total} dokumen tercatat — ${k3DocsSummary.activeCount} aktif — ${k3DocsSummary.ptwJsaCount} JSA & PTW${
                    k3DocsSummary.reviewOrExpired > 0
                      ? ` — ${k3DocsSummary.reviewOrExpired} perlu review / pembaruan`
                      : ''
                  }`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('DOCS')}
          className="inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-md bg-[#FBE3C8] hover:bg-[#F6ECD2] text-[#28221B] text-xs font-medium transition-transform cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Buka Dokumen K3</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>
    </div>
  );
};
