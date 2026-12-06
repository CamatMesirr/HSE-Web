import React from 'react';
import { Camera, CheckCircle2, Clock, Trash2 } from 'lucide-react';
import { formatDateId, shortZoneNames } from '../data/initialData';
import type { CapaFilter, CapaItem, ZoneKey } from '../types/hse';

interface CapaTableProps {
  items: CapaItem[];
  isReadOnly?: boolean;
  currentZone: ZoneKey;
  currentFilter: CapaFilter;
  onFilterChange: (filter: CapaFilter) => void;
  onToggleStatus: (id: string) => void;
  onOpenLightbox: (id: string) => void;
  onOpenReportModal: () => void;
  onDelete?: (id: string) => void;
}

export const CapaTable: React.FC<CapaTableProps> = ({
  items,
  isReadOnly = false,
  currentZone,
  currentFilter,
  onFilterChange,
  onToggleStatus,
  onOpenLightbox,
  onOpenReportModal,
  onDelete,
}) => {
  const filtered = items.filter((item) => {
    const matchZone = currentZone === 'ALL' || item.zone === currentZone;
    const matchStatus = currentFilter === 'ALL' || item.status === currentFilter;
    return matchZone && matchStatus;
  });

  return (
    <section
      aria-label="Log Inspeksi Lapangan & CAPA Tracker"
      className="bg-paper-2 rounded-[14px] border border-[#DDD5C2] overflow-hidden"
    >
      <div className="px-6 py-5 border-b border-[#EDE6D6] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#28221B]">
            Log Inspeksi Lapangan &amp; CAPA Tracker
          </h2>
          <p className="text-xs text-[#6E665C] mt-0.5">
            Rekam jejak temuan K3 konstruksi tol beserta tindakan korektif &amp; verifikasi foto
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <div className="inline-flex bg-[#EDE6D6] p-1 rounded-md">
            {(
              [
                ['ALL', 'Semua'],
                ['OPEN', 'Terbuka'],
                ['CLOSED', 'Terselesaikan'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onFilterChange(key)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition duration-150 cursor-pointer whitespace-nowrap ${
                  currentFilter === key
                    ? 'bg-paper-2 text-[#7A4A12] shadow-[0_1px_2px_rgba(40,34,27,0.12)]'
                    : 'text-[#6E665C] hover:text-[#28221B]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {!isReadOnly && (
            <button
              type="button"
              onClick={onOpenReportModal}
              className="inline-flex items-center gap-1.5 bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] text-xs font-medium px-4 py-2 rounded-md transition duration-150 cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 shrink-0" />
              <span>Catat Temuan</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EDE6D6] text-[11px] font-medium text-[#6E665C] bg-[#F6F1E7]">
                <th className="py-3.5 pl-6 pr-3 whitespace-nowrap">ID &amp; Tanggal</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Zona / STA</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Dokumentasi</th>
                <th className="py-3.5 px-3">Temuan &amp; Tindakan Korektif</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Kategori</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE6D6] text-sm">
              {filtered.map((item) => {
                const isClosed = item.status === 'CLOSED';
                const displayZone = item.zoneLabel || shortZoneNames[item.zone] || item.zone;

                return (
                  <tr key={item.id} className="hover:bg-[#F6F1E7] transition-colors duration-150">
                    <td className="py-4 pl-6 pr-3 whitespace-nowrap align-top">
                      <div className="font-mono text-xs font-medium text-[#28221B] tabular-nums">
                        {item.id}
                      </div>
                      <div className="text-[11px] text-[#6E665C] mt-0.5 tabular-nums">
                        {formatDateId(item.date)}
                      </div>
                    </td>

                    <td className="py-4 px-3 whitespace-nowrap align-top">
                      <div className="text-xs font-medium text-[#28221B]">{displayZone}</div>
                      <div className="text-[11px] text-[#6E665C] mt-0.5">PIC: {item.pic}</div>
                    </td>

                    <td className="py-4 px-3 whitespace-nowrap align-top">
                      {item.beforePhoto ? (
                        <button
                          type="button"
                          onClick={() => onOpenLightbox(item.id)}
                          className="group relative inline-flex items-center gap-2.5 text-left cursor-pointer"
                          title="Klik untuk melihat dokumentasi foto"
                        >
                          <div className="relative w-14 h-10 rounded-[10px] overflow-hidden border border-[#DDD5C2] bg-[#EDE6D6] shrink-0">
                            <img
                              src={item.beforePhoto}
                              alt={`Foto ${item.id}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                            {item.afterPhoto && (
                              <span
                                className="absolute bottom-1 right-1 w-2 h-2 rounded-md bg-[#2F7A4A] ring-1 ring-white"
                                title="Foto After tersedia"
                              />
                            )}
                          </div>
                          <span className="text-xs font-medium text-[#7A4A12] group-hover:underline underline-offset-2 whitespace-nowrap">
                            {item.afterPhoto ? '2 Foto' : 'Lihat Foto'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenLightbox(item.id)}
                          className="inline-flex items-center text-xs text-[#6E665C] hover:text-[#7A4A12] transition cursor-pointer whitespace-nowrap"
                        >
                          Tanpa foto
                        </button>
                      )}
                    </td>

                    <td className="py-4 px-3 max-w-md align-top">
                      <p className="text-xs sm:text-[13px] font-medium text-[#28221B] leading-snug">
                        {item.desc}
                      </p>
                      <p className="text-xs text-[#6E665C] mt-1.5 leading-relaxed">
                        <span className="text-[#2F7A4A] font-medium">CAPA:</span> {item.action}
                      </p>
                    </td>

                    <td className="py-4 px-3 whitespace-nowrap align-top">
                      <div className="text-xs text-[#28221B]">{item.type}</div>
                      <div className="text-[11px] text-[#6E665C] mt-0.5">{item.hazard}</div>
                    </td>

                    <td className="py-4 px-3 whitespace-nowrap align-top">
                      {isClosed ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F7A4A]">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Terselesaikan</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B07A1A]">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>Terbuka</span>
                        </span>
                      )}
                    </td>

                    <td className="py-4 pl-3 pr-6 whitespace-nowrap text-right align-top">
                      {!isReadOnly && onDelete && (
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Hapus temuan ${item.id}? Tindakan ini tidak bisa dibatalkan.`
                              )
                            ) {
                              onDelete(item.id);
                            }
                          }}
                          className="text-xs text-[#9E2B1E] hover:bg-[#F7E4D9] px-2.5 py-1.5 rounded-md transition cursor-pointer whitespace-nowrap mr-1"
                          aria-label={`Hapus temuan ${item.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 inline-block" />
                        </button>
                      )}
                      {isReadOnly ? (
                        <button
                          type="button"
                          onClick={() => onOpenLightbox(item.id)}
                          className="text-xs font-medium text-[#7A4A12] hover:bg-[#FBE3C8] px-3 py-1.5 rounded-md transition cursor-pointer whitespace-nowrap"
                        >
                          Lihat Detail
                        </button>
                      ) : isClosed ? (
                        <button
                          type="button"
                          onClick={() => onToggleStatus(item.id)}
                          className="text-xs text-[#6E665C] hover:text-[#28221B] px-2.5 py-1.5 rounded-md hover:bg-[#EDE6D6] transition cursor-pointer whitespace-nowrap"
                        >
                          Buka kembali
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onToggleStatus(item.id)}
                          className="text-xs font-medium text-[#7A4A12] bg-[#FBE3C8] hover:bg-[#FBE3C8] px-3.5 py-1.5 rounded-md transition cursor-pointer whitespace-nowrap"
                        >
                          Verifikasi &amp; Tutup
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
          <p className="text-sm font-medium text-[#28221B]">
            Tidak ada catatan temuan pada filter ini
          </p>
          <p className="text-xs text-[#6E665C] mt-1">
            Ubah filter zona atau status untuk melihat temuan lainnya.
          </p>
          {!isReadOnly && (
            <button
              type="button"
              onClick={onOpenReportModal}
              className="mt-4 inline-flex items-center gap-1.5 bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] text-xs font-medium px-4 py-2 rounded-md transition cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Catat Temuan Pertama</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
};
