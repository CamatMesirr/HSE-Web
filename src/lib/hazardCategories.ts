import type { CapaItem, HazardCategory, HazardSlice } from '../types/hse';

/** Palet sinyal untuk kategori bahaya: biru, amber, hijau, merah, abu, teal, tinta. */
export const SIGNAL_HAZARD_PALETTE = [
  '#1D4ED8',
  '#7A5200',
  '#2E7D32',
  '#B3261E',
  '#5A625C',
  '#1E40AF',
  '#0F766E',
  '#3D4440',
];

/**
 * Kategori awal untuk ruang kerja baru. Ini hanya nama kategori proyek,
 * bukan angka — distribusinya selalu dihitung dari temuan CAPA nyata.
 */
export const DEFAULT_HAZARD_CATEGORIES: HazardCategory[] = [
  { id: 'alat-berat', label: 'Alat Berat & Lalu Lintas Proyek', color: '#1D4ED8' },
  { id: 'ketinggian', label: 'Pekerjaan Ketinggian & Perancah', color: '#7A5200' },
  { id: 'galian', label: 'Galian Tanah & Lereng Timbunan', color: '#2E7D32' },
  { id: 'lifting', label: 'Lifting & Rigging (Crane)', color: '#B3261E' },
  { id: 'listrik', label: 'Kelistrikan & Batching Plant', color: '#5A625C' },
];

export const OTHER_HAZARD_SLICE_ID = 'lainnya';
export const OTHER_HAZARD_LABEL = 'Lainnya';
export const OTHER_HAZARD_COLOR = '#9AA39B';

export function normalizeHazardLabel(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Cari kategori yang namanya sama persis (tanpa peduli huruf besar/kecil). */
export function findHazardCategoryId(
  hazard: string,
  categories: HazardCategory[]
): string | null {
  const wanted = normalizeHazardLabel(hazard);
  if (!wanted) return null;
  for (const category of categories) {
    if (normalizeHazardLabel(category.label) === wanted) return category.id;
  }
  return null;
}

/**
 * Hitung distribusi kategori dari temuan CAPA nyata yang sudah difilter.
 * Temuan yang kategorinya tidak cocok dengan daftar pengguna masuk "Lainnya".
 */
export function computeHazardSlices(
  items: CapaItem[],
  categories: HazardCategory[]
): HazardSlice[] {
  const counts = new Map<string, number>();
  for (const category of categories) counts.set(category.id, 0);
  let otherCount = 0;

  for (const item of items) {
    const matchedId = findHazardCategoryId(item.hazard || '', categories);
    if (matchedId) {
      counts.set(matchedId, (counts.get(matchedId) || 0) + 1);
    } else {
      otherCount += 1;
    }
  }

  const total = items.length;
  const slices: HazardSlice[] = categories.map((category) => {
    const count = counts.get(category.id) || 0;
    return {
      id: category.id,
      label: category.label,
      color: category.color,
      count,
      percent: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
    };
  });
  if (otherCount > 0) {
    slices.push({
      id: OTHER_HAZARD_SLICE_ID,
      label: OTHER_HAZARD_LABEL,
      color: OTHER_HAZARD_COLOR,
      count: otherCount,
      percent: total > 0 ? Math.round((otherCount / total) * 1000) / 10 : 0,
    });
  }
  return slices;
}

/** Validasi bentuk daftar kategori dari Firestore/localStorage; null bila tidak valid. */
export function sanitizeHazardCategories(raw: unknown): HazardCategory[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 20) return null;
  const cleaned: HazardCategory[] = [];
  const seenIds = new Set<string>();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') return null;
    const { id, label, color } = entry as Record<string, unknown>;
    if (
      typeof id !== 'string' ||
      typeof label !== 'string' ||
      typeof color !== 'string' ||
      !id.trim() ||
      !label.trim() ||
      !/^#[0-9A-Fa-f]{6}$/.test(color.trim()) ||
      seenIds.has(id.trim())
    ) {
      return null;
    }
    seenIds.add(id.trim());
    cleaned.push({ id: id.trim(), label: label.trim().slice(0, 80), color: color.trim() });
  }
  return cleaned;
}
