import React, { useRef } from 'react';
import { ImagePlus, X } from 'lucide-react';
import {
  compressImageFile,
  FALLBACK_NO_PHOTO_SVG,
  shortZoneNames,
} from '../data/initialData';
import type { CapaItem } from '../types/hse';

interface PhotoLightboxModalProps {
  item: CapaItem | null;
  isReadOnly?: boolean;
  onClose: () => void;
  onUploadAfterPhoto: (id: string, compressedDataUrl: string) => void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export const PhotoLightboxModal: React.FC<PhotoLightboxModalProps> = ({
  item,
  isReadOnly = false,
  onClose,
  onUploadAfterPhoto,
  onNotify,
}) => {
  const afterInputRef = useRef<HTMLInputElement | null>(null);

  if (!item) return null;

  const handleAfterChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      onUploadAfterPhoto(item.id, compressed);
      if (afterInputRef.current) afterInputRef.current.value = '';
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal mengunggah foto perbaikan.',
        'info'
      );
    }
  };

  const displayZone = item.zoneLabel || shortZoneNames[item.zone] || item.zone;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#202124]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
    >
      <div className="bg-white rounded-[28px] shadow-[var(--shadow-float)] border border-[#DADCE0] max-w-2xl w-full overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-5 border-b border-[#F1F3F4] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-xs font-semibold text-[#1A73E8] shrink-0 tabular-nums">
              {item.id}
            </span>
            <span aria-hidden="true" className="text-[#DADCE0]">
              ·
            </span>
            <h3
              id="lightbox-title"
              className="font-display text-sm sm:text-base font-semibold text-[#202124] truncate"
            >
              Dokumentasi Lapangan ({item.type})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#5F6368] hover:text-[#202124] hover:bg-[#F1F3F4] p-2 rounded-full transition cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Before Photo */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#E37400]">Foto Temuan (Before)</span>
                <span className="text-[#5F6368] tabular-nums">{item.date}</span>
              </div>
              <div className="rounded-2xl overflow-hidden border border-[#E8EAED] bg-[#F8F9FA] aspect-[4/3] flex items-center justify-center">
                <img
                  src={item.beforePhoto || FALLBACK_NO_PHOTO_SVG}
                  alt="Foto Kondisi Temuan"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* After Photo */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#1E8E3E]">Bukti Perbaikan (After)</span>
                <span
                  className={`font-medium ${
                    item.afterPhoto ? 'text-[#1E8E3E]' : 'text-[#E37400]'
                  }`}
                >
                  {item.afterPhoto
                    ? 'Terverifikasi'
                    : item.status === 'CLOSED'
                      ? 'Ditutup tanpa foto After'
                      : 'Menunggu Bukti Perbaikan'}
                </span>
              </div>

              {item.afterPhoto ? (
                <div className="rounded-2xl overflow-hidden border border-[#E8EAED] bg-[#F8F9FA] aspect-[4/3] flex items-center justify-center">
                  <img
                    src={item.afterPhoto}
                    alt="Foto Bukti Perbaikan"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-[#DADCE0] bg-[#F8F9FA] aspect-[4/3] p-4 flex flex-col items-center justify-center text-center">
                  <div className="w-10 h-10 rounded-full bg-white border border-[#E8EAED] flex items-center justify-center text-[#1A73E8] mb-2">
                    <ImagePlus className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-medium text-[#202124]">
                    Belum ada foto bukti perbaikan
                  </p>
                  {isReadOnly ? (
                    <p className="text-[11px] text-[#5F6368] mt-1">
                      Mode Tamu (lihat saja) · Masuk akun untuk mengunggah bukti perbaikan
                    </p>
                  ) : (
                    <>
                      <input
                        ref={afterInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleAfterChange}
                      />
                      <p className="text-[11px] text-[#5F6368] mt-0.5 mb-3">
                        Unggah foto setelah tindakan CAPA dilakukan di lapangan
                      </p>
                      <button
                        type="button"
                        onClick={() => afterInputRef.current?.click()}
                        className="px-4 py-2 text-xs font-medium bg-[#1A73E8] hover:bg-[#1557B0] text-white rounded-full transition cursor-pointer"
                      >
                        Unggah Foto &amp; Tutup CAPA
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-[#E8EAED] space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E8EAED]">
              <div>
                <span className="text-[#5F6368]">Zona / STA:</span>
                <strong className="font-medium text-[#202124] ml-1">{displayZone}</strong>
              </div>
              <div>
                <span className="text-[#5F6368]">Kategori:</span>
                <strong className="font-medium text-[#202124] ml-1">
                  {item.type} · {item.hazard}
                </strong>
              </div>
              <div>
                <span className="text-[#5F6368]">PIC:</span>
                <strong className="font-medium text-[#202124] ml-1">{item.pic}</strong>
              </div>
            </div>
            <div>
              <span className="text-[#5F6368] block mb-0.5">Deskripsi Kondisi Lapangan:</span>
              <p className="text-[#202124] font-medium leading-relaxed">{item.desc}</p>
            </div>
            <div>
              <span className="text-[#1E8E3E] font-medium block mb-0.5">
                Tindakan Korektif &amp; Pencegahan (CAPA):
              </span>
              <p className="text-[#3C4043] leading-relaxed">{item.action}</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-[#F8F9FA] border-t border-[#F1F3F4] flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-[#5F6368]">
            Dokumentasi lapangan K3 · PT. Daya Mulia Turangga
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-medium bg-[#1A73E8] hover:bg-[#1557B0] text-white rounded-full transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
