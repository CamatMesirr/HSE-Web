import React, { useRef } from 'react';
import { ImagePlus, X } from 'lucide-react';
import {
  compressImageFile,
  FALLBACK_NO_PHOTO_SVG,
  shortZoneNames,
} from '../data/initialData';
import type { CapaItem } from '../types/hse';
import { ModalTransition } from './motion/modal-transition';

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
    <ModalTransition
      isOpen={!!item}
      overlayClassName="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/55"
      panelClassName="bg-paper-2 rounded-xl shadow-[var(--shadow-float)] border border-rule max-w-2xl w-full overflow-hidden max-h-[92vh] flex flex-col"
      labelledBy="lightbox-title"
      onOverlayClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
        <div className="px-6 py-5 border-b border-paper-3 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-xs font-semibold text-accent-deep shrink-0 tabular-nums">
              {item.id}
            </span>
            <span aria-hidden="true" className="text-rule">
              —
            </span>
            <h3
              id="lightbox-title"
              className="text-sm sm:text-base font-semibold text-ink truncate"
            >
              Dokumentasi Lapangan ({item.type})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted hover:text-ink hover:bg-paper-3 p-2 rounded-md transition cursor-pointer shrink-0"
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
                <span className="font-semibold text-warn">Foto Temuan (Before)</span>
                <span className="text-muted tabular-nums">{item.date}</span>
              </div>
              <div className="rounded-xl overflow-hidden border border-rule bg-paper aspect-[4/3] flex items-center justify-center">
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
                <span className="font-semibold text-green">Bukti Perbaikan (After)</span>
                <span
                  className={`font-medium ${
                    item.afterPhoto ? 'text-green' : 'text-warn'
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
                <div className="rounded-xl overflow-hidden border border-rule bg-paper aspect-[4/3] flex items-center justify-center">
                  <img
                    src={item.afterPhoto}
                    alt="Foto Bukti Perbaikan"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="rounded-xl border-2 border-dashed border-rule bg-paper aspect-[4/3] p-4 flex flex-col items-center justify-center text-center">
                  <ImagePlus className="w-4 h-4 text-accent-deep" />
                  <p className="text-xs font-medium text-ink">
                    Belum ada foto bukti perbaikan
                  </p>
                  {isReadOnly ? (
                    <p className="text-xs text-muted mt-1">
                      Mode Tamu (lihat saja) — Masuk akun untuk mengunggah bukti perbaikan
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
                      <p className="text-xs text-muted mt-0.5 mb-3">
                        Unggah foto setelah tindakan CAPA dilakukan di lapangan
                      </p>
                      <button
                        type="button"
                        onClick={() => afterInputRef.current?.click()}
                        className="px-4 py-2 text-xs font-medium bg-accent hover:bg-accent-hover text-white rounded-md transition cursor-pointer"
                      >
                        Unggah Foto &amp; Tutup CAPA
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="bg-paper rounded-xl p-4 border border-rule space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-rule">
              <div>
                <span className="text-muted">Lokasi:</span>
                <strong className="font-medium text-ink ml-1">{displayZone}</strong>
              </div>
              <div>
                <span className="text-muted">Kategori:</span>
                <strong className="font-medium text-ink ml-1">
                  {item.type} — {item.hazard}
                </strong>
              </div>
              <div>
                <span className="text-muted">PIC:</span>
                <strong className="font-medium text-ink ml-1">{item.pic}</strong>
              </div>
            </div>
            <div>
              <span className="text-muted block mb-0.5">Deskripsi Kondisi Lapangan:</span>
              <p className="text-ink font-medium leading-relaxed">{item.desc}</p>
            </div>
            <div>
              <span className="text-green font-medium block mb-0.5">
                Tindakan Korektif &amp; Pencegahan (CAPA):
              </span>
              <p className="text-ink-2 leading-relaxed">{item.action}</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-paper border-t border-paper-3 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-muted">
            Dokumentasi lapangan K3 — PT. Daya Mulia Turangga
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-medium bg-accent hover:bg-accent-hover text-white rounded-md transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
    </ModalTransition>
  );
};
