import React, { useEffect, useState } from 'react';
import { Copy, X } from 'lucide-react';
import { READY_TO_COPY_APPS_SCRIPT } from '../data/initialData';
import type { CloudSyncState } from '../types/hse';

interface CloudSettingsModalProps {
  isOpen: boolean;
  currentUrl: string;
  syncState: CloudSyncState;
  onClose: () => void;
  onSaveUrl: (url: string) => void;
  onDisconnect: () => void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export const CloudSettingsModal: React.FC<CloudSettingsModalProps> = ({
  isOpen,
  currentUrl,
  syncState,
  onClose,
  onSaveUrl,
  onDisconnect,
  onNotify,
}) => {
  const [urlInput, setUrlInput] = useState(currentUrl);

  useEffect(() => {
    if (isOpen) {
      setUrlInput(currentUrl);
    }
  }, [isOpen, currentUrl]);

  if (!isOpen) return null;

  const statusText = !currentUrl
    ? 'Status: Tersimpan otomatis di Cloud Firestore (Google Sheets opsional)'
    : syncState === 'syncing'
      ? 'Status: Menghubungkan ke Google Sheets...'
      : syncState === 'error'
        ? 'Status: Gagal terhubung. Pastikan URL Web App & izin akses "Anyone" benar.'
        : 'Status: Terhubung ke Google Sheets + Cloud Firestore';

  const handleSave = () => {
    const trimmed = urlInput.trim();
    if (!trimmed || !trimmed.startsWith('https://script.google.com/')) {
      onNotify(
        'Masukkan URL Web App Google Apps Script yang valid (https://script.google.com/...).',
        'info'
      );
      return;
    }
    onSaveUrl(trimmed);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(READY_TO_COPY_APPS_SCRIPT);
      onNotify(
        'Kode Google Apps Script berhasil disalin! Silakan Paste di editor Apps Script.',
        'success'
      );
    } catch {
      const ta = document.createElement('textarea');
      ta.value = READY_TO_COPY_APPS_SCRIPT;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      onNotify('Kode Google Apps Script berhasil disalin!', 'success');
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#28221B]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-modal-title"
    >
      <div className="bg-paper-2 rounded-[14px] shadow-[var(--shadow-float)] border border-[#DDD5C2] max-w-xl w-full overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-5 border-b border-[#EDE6D6] flex items-center justify-between shrink-0 bg-[#F6F1E7]">
          <div>
            <span className="text-xs font-medium text-[#2F7A4A]">
              Ekspor Tambahan — Google Sheets
            </span>
            <h3
              id="cloud-modal-title"
              className="font-display text-base font-semibold text-[#28221B] mt-0.5"
            >
              Sinkronisasi ke Google Sheets (Opsional)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#6E665C] hover:text-[#28221B] hover:bg-[#DDD5C2] p-2 rounded-md transition cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-xs">
          <div className="bg-[#FBE3C8]/70 text-[#7A4A12] rounded-[10px] px-4 py-3 leading-relaxed">
            Data Anda sudah tersimpan secara otomatis dan real-time di{' '}
            <strong>Cloud Firestore</strong>. Menghubungkan Google Sheets di bawah ini bersifat
            opsional untuk pencadangan spreadsheet &amp; Google Drive.
          </div>

          <div className="bg-[#F6F1E7] p-4 rounded-[10px] border border-[#DDD5C2] space-y-2.5">
            <label htmlFor="inp-google-script-url" className="block font-semibold text-[#28221B]">
              1. Tempel URL Web App Google Apps Script Anda:
            </label>
            <input
              type="url"
              id="inp-google-script-url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="w-full bg-paper-2 border border-[#DDD5C2] rounded-[10px] px-3.5 py-2.5 text-xs text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-[#6E665C]">{statusText}</span>
              <div className="flex items-center gap-2">
                {currentUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setUrlInput('');
                      onDisconnect();
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-[#9E2B1E] hover:bg-[#F7E4D9] rounded-md transition cursor-pointer"
                  >
                    Putuskan
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-4 py-1.5 text-xs font-medium bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] rounded-md transition cursor-pointer"
                >
                  Simpan &amp; Sinkronkan
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-semibold text-[#28221B]">
                2. Belum punya URL? Salin Kode Backend (1x Klik):
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#28221B] hover:bg-[#453E36] text-[#FDFBF6] rounded-md transition cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Kode Apps Script</span>
              </button>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-[#6E665C] bg-[#F6F1E7] p-4 rounded-[10px] border border-[#DDD5C2] leading-relaxed">
              <li>
                Buka <strong>Google Sheets</strong> baru → klik menu{' '}
                <strong>Extensions → Apps Script</strong>.
              </li>
              <li>
                Klik tombol <strong>&quot;Salin Kode Apps Script&quot;</strong> di atas, lalu{' '}
                <em>Paste</em> menggantikan kode lama &amp; klik <strong>Save</strong>.
              </li>
              <li>
                Klik <strong>Deploy → New deployment → Web app</strong> (akses: <em>Anyone</em>).
              </li>
              <li>
                Salin <strong>Web app URL</strong> yang muncul, lalu tempel pada kotak nomor 1 di
                atas.
              </li>
            </ol>
          </div>
        </div>

        <div className="px-6 py-4 bg-[#F6F1E7] border-t border-[#EDE6D6] flex items-center justify-between shrink-0">
          <span className="text-[11px] text-[#6E665C]">
            Otomatis membuat sheet CAPA &amp; Karyawan + folder foto Drive
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-medium bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] rounded-md transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
