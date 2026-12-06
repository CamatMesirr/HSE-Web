import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { FURROW_HAZARD_PALETTE } from '../lib/hazardCategories';
import type { HazardCategory } from '../types/hse';

interface HazardCategoryManagerProps {
  isOpen: boolean;
  categories: HazardCategory[];
  /** Jumlah temuan CAPA yang memakai tiap kategori (untuk peringatan saat hapus). */
  usageCounts: Record<string, number>;
  onSave: (categories: HazardCategory[]) => void;
  onClose: () => void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

function makeId(label: string): string {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30);
  return `${slug || 'kategori'}-${Date.now().toString(36)}`;
}

/**
 * Kelola daftar kategori bahaya: tambah, ubah nama, ganti warna dari palet
 * Furrow, hapus. Temuan yang kategorinya dihapus otomatis masuk "Lainnya"
 * pada diagram — tidak ada data yang hilang.
 */
export const HazardCategoryManager: React.FC<HazardCategoryManagerProps> = ({
  isOpen,
  categories,
  usageCounts,
  onSave,
  onClose,
  onNotify,
}) => {
  const [draft, setDraft] = useState<HazardCategory[]>(categories);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(FURROW_HAZARD_PALETTE[0]);

  useEffect(() => {
    if (isOpen) {
      setDraft(categories.map((c) => ({ ...c })));
      setNewName('');
      setNewColor(
        FURROW_HAZARD_PALETTE.find((color) => !categories.some((c) => c.color === color)) ||
          FURROW_HAZARD_PALETTE[0]
      );
    }
  }, [isOpen, categories]);

  if (!isOpen) return null;

  const handleRename = (id: string, label: string) => {
    setDraft((prev) => prev.map((c) => (c.id === id ? { ...c, label } : c)));
  };

  const handleColor = (id: string, color: string) => {
    setDraft((prev) => prev.map((c) => (c.id === id ? { ...c, color } : c)));
  };

  const handleDelete = (id: string) => {
    const target = draft.find((c) => c.id === id);
    const used = usageCounts[id] || 0;
    if (draft.length <= 1) {
      onNotify('Minimal satu kategori bahaya harus dipertahankan.', 'info');
      return;
    }
    if (
      used > 0 &&
      !window.confirm(
        `Kategori "${target?.label}" dipakai ${used} temuan. Temuan tersebut akan masuk "Lainnya" pada diagram. Lanjutkan hapus?`
      )
    ) {
      return;
    }
    setDraft((prev) => prev.filter((c) => c.id !== id));
  };

  const handleAdd = () => {
    const label = newName.trim();
    if (!label) {
      onNotify('Isi nama kategori bahaya terlebih dahulu.', 'info');
      return;
    }
    if (draft.some((c) => c.label.trim().toLowerCase() === label.toLowerCase())) {
      onNotify('Kategori dengan nama itu sudah ada.', 'info');
      return;
    }
    if (draft.length >= 20) {
      onNotify('Maksimal 20 kategori bahaya.', 'info');
      return;
    }
    setDraft((prev) => [...prev, { id: makeId(label), label, color: newColor }]);
    setNewName('');
  };

  const handleSave = () => {
    const cleaned = draft
      .map((c) => ({ ...c, label: c.label.trim() }))
      .filter((c) => c.label.length > 0);
    if (cleaned.length === 0) {
      onNotify('Minimal satu kategori bahaya harus dipertahankan.', 'info');
      return;
    }
    const labels = cleaned.map((c) => c.label.toLowerCase());
    if (new Set(labels).size !== labels.length) {
      onNotify('Ada nama kategori yang sama. Ubah dulu sebelum menyimpan.', 'info');
      return;
    }
    onSave(cleaned);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#28221B]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hazard-manager-title"
    >
      <div className="bg-paper-2 rounded-[14px] shadow-[var(--shadow-float)] border border-[#DDD5C2] max-w-lg w-full overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-5 border-b border-[#EDE6D6] flex items-center justify-between shrink-0">
          <div>
            <h3
              id="hazard-manager-title"
              className="font-display text-base font-semibold text-[#28221B]"
            >
              Kelola Kategori Bahaya
            </h3>
            <p className="text-xs text-[#6E665C] mt-0.5">
              Kategori dipakai memetakan temuan CAPA pada diagram donat beranda
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-[#6E665C] hover:text-[#28221B] hover:bg-[#EDE6D6] transition cursor-pointer shrink-0"
            aria-label="Tutup kelola kategori"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-3 overflow-y-auto">
          {draft.map((category) => {
            const used = usageCounts[category.id] || 0;
            return (
              <div
                key={category.id}
                className="flex flex-col gap-2 rounded-[10px] border border-[#DDD5C2] bg-[#F6F1E7] px-3.5 py-3"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-4 h-4 rounded-md shrink-0 border border-[#28221B]/10"
                    style={{ backgroundColor: category.color }}
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={category.label}
                    maxLength={80}
                    onChange={(e) => handleRename(category.id, e.target.value)}
                    aria-label={`Nama kategori ${category.label}`}
                    className="flex-1 min-w-0 bg-paper-2 border border-[#DDD5C2] rounded-md px-2.5 py-1.5 text-xs font-medium text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]"
                  />
                  <button
                    type="button"
                    onClick={() => handleDelete(category.id)}
                    className="p-2 rounded-md text-[#6E665C] hover:text-[#9E2B1E] hover:bg-[#F7E4D9] transition cursor-pointer shrink-0"
                    aria-label={`Hapus kategori ${category.label}`}
                    title="Hapus kategori"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center gap-1.5 pl-6 flex-wrap">
                  {FURROW_HAZARD_PALETTE.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => handleColor(category.id, color)}
                      aria-label={`Warna ${color} untuk ${category.label}`}
                      aria-pressed={category.color === color}
                      className={`w-6 h-6 rounded-md border transition cursor-pointer ${
                        category.color === color
                          ? 'ring-2 ring-[#28221B] ring-offset-2 ring-offset-[#F6F1E7]'
                          : 'border-[#28221B]/10 hover:scale-110'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <span className="text-[11px] text-[#6E665C] ml-1 tabular-nums">
                    {used > 0 ? `${used} temuan memakai kategori ini` : 'Belum dipakai temuan'}
                  </span>
                </div>
              </div>
            );
          })}

          <div className="rounded-[10px] border border-dashed border-[#C9BFA9] px-3.5 py-3 space-y-2.5">
            <p className="text-xs font-medium text-[#28221B]">Tambah kategori baru</p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newName}
                maxLength={80}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAdd();
                  }
                }}
                placeholder="Contoh: Pekerjaan di Atas Air"
                aria-label="Nama kategori baru"
                className="flex-1 min-w-0 bg-paper-2 border border-[#DDD5C2] rounded-md px-3 py-2 text-xs text-[#28221B] placeholder:text-[#8A8172] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]"
              />
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex items-center gap-1.5 bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] px-3.5 py-2 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {FURROW_HAZARD_PALETTE.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setNewColor(color)}
                  aria-label={`Warna ${color} untuk kategori baru`}
                  aria-pressed={newColor === color}
                  className={`w-6 h-6 rounded-md border transition cursor-pointer ${
                    newColor === color
                      ? 'ring-2 ring-[#28221B] ring-offset-2 ring-offset-paper-2'
                      : 'border-[#28221B]/10 hover:scale-110'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <p className="text-[11px] text-[#6E665C] leading-relaxed">
            Temuan CAPA yang kategorinya tidak cocok dengan daftar ini otomatis masuk
            &ldquo;Lainnya&rdquo; pada diagram. Mengubah nama kategori tidak mengubah isi
            temuan yang sudah tercatat.
          </p>
        </div>

        <div className="px-6 py-4 border-t border-[#EDE6D6] flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md text-xs font-medium text-[#453E36] bg-paper-2 hover:bg-[#EDE6D6] border border-[#DDD5C2] transition cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-md text-xs font-medium bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] transition cursor-pointer"
          >
            Simpan Kategori
          </button>
        </div>
      </div>
    </div>
  );
};
