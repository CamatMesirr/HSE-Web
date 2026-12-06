import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileText, Search, Trash2, UserPlus } from 'lucide-react';
import { formatDateId, shortZoneNames } from '../data/initialData';
import type { CertFilter, EmployeeRecord, ZoneKey } from '../types/hse';

interface EmployeeTableProps {
  employees: EmployeeRecord[];
  isReadOnly?: boolean;
  currentZone: ZoneKey;
  onOpenAddModal: () => void;
  onOpenDetailModal: (nrp: string) => void;
  onDelete?: (nrp: string) => void;
}

export const EmployeeTable: React.FC<EmployeeTableProps> = ({
  employees,
  isReadOnly = false,
  currentZone,
  onOpenAddModal,
  onOpenDetailModal,
  onDelete,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [certFilter, setCertFilter] = useState<CertFilter>('ALL');

  const filtered = employees.filter((emp) => {
    const matchZone = currentZone === 'ALL' || emp.zone === currentZone || emp.zone === 'ALL';

    const hasExpiring = emp.certifications.some((c) => c.status === 'EXPIRING');
    const matchCert =
      certFilter === 'ALL' ||
      (certFilter === 'EXPIRING' && hasExpiring) ||
      (certFilter === 'ACTIVE' && !hasExpiring && emp.certifications.length > 0);

    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      emp.fullName.toLowerCase().includes(q) ||
      emp.nrp.toLowerCase().includes(q) ||
      emp.role.toLowerCase().includes(q) ||
      emp.department.toLowerCase().includes(q) ||
      emp.docs.nik.toLowerCase().includes(q) ||
      emp.certifications.some((c) => c.name.toLowerCase().includes(q));

    return matchZone && matchCert && matchSearch;
  });

  return (
    <section
      aria-label="Database Karyawan dan Sertifikasi K3 Proyek"
      className="bg-paper-2 rounded-[14px] border border-[#DDD5C2] overflow-hidden"
    >
      <div className="px-6 py-5 border-b border-[#EDE6D6] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-base font-semibold text-[#28221B]">
              Database Karyawan, Dokumen &amp; Sertifikasi K3
            </h2>
            <span className="text-xs font-medium text-[#7A4A12] tabular-nums">
              — {filtered.length} Personel
            </span>
          </div>
          <p className="text-xs text-[#6E665C] mt-0.5">
            Monitoring identitas personel, scan KTP/KK/KITAS, tanggungan keluarga &amp; lisensi
            K3/SIO
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Google-style Pill Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#6E665C] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, NIK, jabatan, SIO..."
              aria-label="Cari karyawan"
              className="bg-[#EDE6D6] focus:bg-paper-2 border border-transparent focus:border-[#DDD5C2] rounded-md pl-9 pr-4 py-2 text-xs text-[#28221B] placeholder:text-[#6E665C] focus:outline-none focus:shadow-[0_1px_4px_rgba(40,34,27,0.16)] transition w-56 sm:w-64"
            />
          </div>

          <select
            value={certFilter}
            onChange={(e) => setCertFilter(e.target.value as CertFilter)}
            aria-label="Filter Status Sertifikasi"
            className="bg-[#EDE6D6] hover:bg-[#DDD5C2] border border-transparent rounded-md px-3.5 py-2 text-xs font-medium text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/25 transition cursor-pointer"
          >
            <option value="ALL">Semua Status Lisensi</option>
            <option value="ACTIVE">Sertifikasi Aktif</option>
            <option value="EXPIRING">Segera Perpanjang</option>
          </select>

          {!isReadOnly && (
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] text-xs font-medium px-4 py-2 rounded-md transition duration-150 cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Tambah Karyawan</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EDE6D6] text-[11px] font-medium text-[#6E665C] bg-[#F6F1E7]">
                <th className="py-3.5 pl-6 pr-3 whitespace-nowrap">Karyawan</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Pekerjaan &amp; Zona</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Dokumen Legal</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Keluarga &amp; Pendidikan</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Sertifikasi K3 / SIO</th>
                <th className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">Profil</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE6D6] text-sm">
              {filtered.map((emp) => {
                const hasExpiring = emp.certifications.some((c) => c.status === 'EXPIRING');
                const primaryCert = emp.certifications[0];
                const hasUploadedScans = Boolean(emp.docs.ktpFileData || emp.docs.kkFileData);

                return (
                  <tr key={emp.nrp} className="hover:bg-[#F6F1E7] transition-colors duration-150">
                    <td className="py-4 pl-6 pr-3 align-top whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <img
                          src={emp.photo}
                          alt={emp.fullName}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-md object-cover border border-[#DDD5C2] shrink-0 bg-[#EDE6D6]"
                        />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-[13px] font-semibold text-[#28221B]">
                            {emp.fullName}
                          </div>
                          <div className="text-[11px] text-[#6E665C] mt-0.5 flex items-center gap-1.5">
                            <span className="font-mono tabular-nums">{emp.nrp}</span>
                            <span aria-hidden="true">—</span>
                            <span>{emp.nationality}</span>
                            <span aria-hidden="true">—</span>
                            <span>Gol. {emp.bloodType}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-3 align-top whitespace-nowrap">
                      <div className="text-xs font-medium text-[#28221B]">{emp.role}</div>
                      <div className="text-[11px] text-[#6E665C] mt-0.5">{emp.department}</div>
                      <div className="text-[11px] text-[#7A4A12] mt-0.5">
                        {shortZoneNames[emp.zone] || emp.zone}
                      </div>
                    </td>

                    <td className="py-4 px-3 align-top whitespace-nowrap">
                      <div className="text-[11px] text-[#28221B] font-mono tabular-nums">
                        NIK: {emp.docs.nik}
                      </div>
                      <div className="text-[11px] text-[#6E665C] font-mono tabular-nums mt-0.5">
                        KK: {emp.docs.kk}
                      </div>
                      <div className="text-[11px] mt-1 flex items-center gap-2 text-[#6E665C]">
                        {emp.docs.kitasNo ? (
                          <span className="text-[#B07A1A] font-medium">
                            KITAS: {emp.docs.kitasNo}
                          </span>
                        ) : (
                          <span>
                            {emp.docs.ktpUploaded ? 'e-KTP ✓' : 'e-KTP —'} —{' '}
                            {emp.docs.kkUploaded ? 'KK ✓' : 'KK —'}
                          </span>
                        )}
                        {hasUploadedScans && (
                          <span className="text-[#7A4A12] font-medium">— Scan tersimpan</span>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-3 align-top whitespace-nowrap">
                      <div className="text-xs text-[#28221B]">{emp.maritalStatus}</div>
                      <div className="text-[11px] text-[#6E665C] mt-0.5">
                        {emp.children.length > 0
                          ? `${emp.children.length} anak tanggungan`
                          : 'Tanpa tanggungan anak'}
                      </div>
                      <div className="text-[11px] text-[#8A8172] mt-0.5">
                        {emp.education.level} — {emp.education.year}
                      </div>
                    </td>

                    <td className="py-4 px-3 align-top">
                      {primaryCert ? (
                        <div>
                          <div className="text-xs font-medium text-[#28221B] leading-snug">
                            {primaryCert.name}
                          </div>
                          <div className="mt-1 flex items-center gap-2 flex-wrap text-[11px]">
                            {hasExpiring ? (
                              <span className="inline-flex items-center gap-1 font-medium text-[#B07A1A]">
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>Segera Perpanjang</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-medium text-[#2F7A4A]">
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                                <span>Aktif</span>
                              </span>
                            )}
                            <span className="text-[#6E665C] tabular-nums">
                              — s.d. {formatDateId(primaryCert.expiry)}
                            </span>
                            {emp.certifications.length > 1 && (
                              <span className="text-[#6E665C]">
                                (+{emp.certifications.length - 1} lainnya)
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-[#8A8172]">Belum ada lisensi</span>
                      )}
                    </td>

                    <td className="py-4 pl-3 pr-6 align-top text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenDetailModal(emp.nrp)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A4A12] hover:bg-[#FBE3C8] px-3.5 py-1.5 rounded-md transition cursor-pointer whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span>Lihat Dossier</span>
                      </button>
                      {!isReadOnly && onDelete && (
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Hapus data karyawan ${emp.fullName} (${emp.nrp}) beserta dossier & sertifikasinya? Tindakan ini tidak bisa dibatalkan.`
                              )
                            ) {
                              onDelete(emp.nrp);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9E2B1E] hover:bg-[#F7E4D9] px-3 py-1.5 rounded-md transition cursor-pointer whitespace-nowrap ml-1"
                          aria-label={`Hapus karyawan ${emp.fullName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="py-12 px-6 text-center">
          <p className="text-sm font-medium text-[#28221B]">Data karyawan tidak ditemukan</p>
          <p className="text-xs text-[#6E665C] mt-1">
            Sesuaikan kata kunci pencarian atau daftarkan karyawan baru melalui portal.
          </p>
        </div>
      )}
    </section>
  );
};
