import type {
  AparChecklist,
  AparRecord,
  AparStatus,
  CertStatus,
  K3DocCategory,
  K3DocStatus,
  K3DocumentRecord,
  ZoneKey,
} from '../types/hse';

export const LOCAL_STORAGE_KEYS = {
  GOOGLE_SHEETS_URL: 'dmt_hse_google_sheets_url',
  HAZARD_CATEGORIES: 'dmt_hse_hazard_categories_v1',
  MAN_HOURS: 'dmt_hse_manhours_v1',
  SIDEBAR_COLLAPSED: 'dmt_hse_sidebar_collapsed_v1',
};

export const zoneLabels: Record<ZoneKey, string> = {
  ALL: 'Semua Zona Proyek Tol',
  EARTHWORK: 'STA 12+400 – Pekerjaan Tanah & Timbunan (Earthwork)',
  BRIDGE: 'STA 15+800 – Struktur Jembatan & Erection Girder',
  PLANT: 'Batching Plant & Workshop Alat Berat',
};

export const shortZoneNames: Record<ZoneKey, string> = {
  ALL: 'Seluruh Ruas Tol (Mobile)',
  EARTHWORK: 'STA 12+400 (Earthwork)',
  BRIDGE: 'STA 15+800 (Jembatan)',
  PLANT: 'Batching Plant & Workshop',
};

export function formatMonthLabel(monthValue: string): string {
  if (!monthValue || !/^\d{4}-\d{2}$/.test(monthValue)) return 'November 2026';
  const [year, month] = monthValue.split('-');
  const monthNames = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const idx = parseInt(month, 10) - 1;
  if (idx < 0 || idx > 11 || Number.isNaN(idx)) return 'November 2026';
  return `${monthNames[idx]} ${year}`;
}

export function resolveZoneGroup(rawZoneText: string): Exclude<ZoneKey, 'ALL'> {
  const lower = rawZoneText.toLowerCase();
  if (
    lower.includes('jembatan') ||
    lower.includes('bridge') ||
    lower.includes('girder') ||
    lower.includes('pier') ||
    lower.includes('15+800')
  ) {
    return 'BRIDGE';
  }
  if (
    lower.includes('plant') ||
    lower.includes('workshop') ||
    lower.includes('batching') ||
    lower.includes('fabrikasi') ||
    lower.includes('gudang')
  ) {
    return 'PLANT';
  }
  return 'EARTHWORK';
}

export function formatDateId(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function computeCertStatus(expiryDate: string): CertStatus {
  if (!expiryDate) return 'ACTIVE';
  const exp = new Date(expiryDate + 'T00:00:00');
  if (Number.isNaN(exp.getTime())) return 'ACTIVE';
  const now = new Date();
  const diffDays = (exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays <= 90 ? 'EXPIRING' : 'ACTIVE';
}

export function getInitials(fullName: string): string {
  const clean = fullName.replace(/^(Ir\.|Drs\.|Dr\.)\s*/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function buildEmployeeAvatarSvg(initials: string, bgHex = '#1D4ED8'): string {
  const safeInitials = initials.replace(/[<>&"']/g, '').slice(0, 3).toUpperCase();
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
      <rect width="120" height="120" fill="${bgHex}"/>
      <circle cx="60" cy="44" r="20" fill="#FDFBF6" opacity="0.22"/>
      <path d="M24 114 C24 86, 96 86, 96 114" fill="#FDFBF6" opacity="0.22"/>
      <text x="60" y="68" font-family="sans-serif" font-size="34" font-weight="bold" text-anchor="middle" fill="#FDFBF6">${safeInitials}</text>
    </svg>
  `.trim();
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export const FALLBACK_NO_PHOTO_SVG =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" width="400" height="260">
      <rect width="400" height="260" fill="#E9EBE7"/>
      <text x="200" y="126" font-family="sans-serif" font-size="13" font-weight="600" text-anchor="middle" fill="#5A625C">Tidak ada foto temuan terlampir</text>
      <text x="200" y="146" font-family="sans-serif" font-size="11" text-anchor="middle" fill="#5A625C">PT. Daya Mulia Turangga • HSE Log</text>
    </svg>`
  );

export function compressImageFile(file: File, maxWidth = 720, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('File yang dipilih harus berupa gambar (JPG, PNG, atau WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Gagal memproses kanvas gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Gagal memproses file gambar.'));
      img.src = String(e.target?.result || '');
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export async function readDocumentFile(file: File): Promise<{ dataUrl: string; fileName: string }> {
  const MAX_PDF_BYTES = 250 * 1024;
  if (file.type.startsWith('image/')) {
    const compressed = await compressImageFile(file, 840, 0.7);
    return { dataUrl: compressed, fileName: file.name };
  }
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    if (file.size > MAX_PDF_BYTES) {
      throw new Error(
        'Ukuran PDF maksimal 250 KB untuk sinkronisasi Cloud Firestore (atau unggah sebagai gambar JPG/PNG agar dikompresi otomatis).'
      );
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Gagal membaca berkas PDF.'));
      reader.readAsDataURL(file);
    });
    return { dataUrl, fileName: file.name };
  }
  throw new Error('Format berkas tidak didukung. Gunakan gambar (JPG/PNG) atau PDF (maks. 250 KB).');
}

export const K3_ATTACHMENT_ACCEPT =
  '.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,image/jpeg,image/png,image/webp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain';

const SAFE_K3_DATA_URL_PREFIXES = [
  'data:image/jpeg',
  'data:image/png',
  'data:image/webp',
  'data:application/pdf',
  'data:application/msword',
  'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'data:application/vnd.ms-excel',
  'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'data:text/csv',
  'data:text/plain',
];

const K3_EXTENSION_TO_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.csv': 'text/csv',
  '.txt': 'text/plain',
};

export function isSafeK3AttachmentDataUrl(url: string): boolean {
  if (!url) return false;
  return SAFE_K3_DATA_URL_PREFIXES.some((prefix) => url.startsWith(prefix));
}

export function formatBase64DataUrlSize(dataUrl: string): string {
  if (!dataUrl || !dataUrl.includes(',')) return '';
  const base64Part = dataUrl.split(',')[1] || '';
  const bytes = Math.max(0, Math.round((base64Part.length * 3) / 4));
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getK3AttachmentMeta(
  fileName: string,
  fileData: string
): { badge: string; toneClass: string; kind: 'image' | 'pdf' | 'office' | 'text' } {
  const lower = (fileName || '').toLowerCase();
  if (fileData.startsWith('data:image/') || /\.(jpg|jpeg|png|webp)$/.test(lower)) {
    return { badge: 'GAMBAR', toneClass: 'bg-accent-soft text-accent-deep', kind: 'image' };
  }
  if (fileData.startsWith('data:application/pdf') || lower.endsWith('.pdf')) {
    return { badge: 'PDF', toneClass: 'bg-danger-soft text-danger', kind: 'pdf' };
  }
  if (lower.endsWith('.docx') || lower.endsWith('.doc') || fileData.includes('word')) {
    return { badge: 'WORD', toneClass: 'bg-accent-soft text-accent-deep', kind: 'office' };
  }
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || fileData.includes('excel') || fileData.includes('spreadsheet')) {
    return { badge: 'EXCEL', toneClass: 'bg-green-soft text-green', kind: 'office' };
  }
  if (lower.endsWith('.csv') || fileData.startsWith('data:text/csv')) {
    return { badge: 'CSV', toneClass: 'bg-green-soft text-green', kind: 'text' };
  }
  return { badge: 'DOKUMEN', toneClass: 'bg-paper-3 text-ink-2', kind: 'text' };
}

export function dataUrlToBlobUrl(dataUrl: string): string | null {
  if (!isSafeK3AttachmentDataUrl(dataUrl)) return null;
  try {
    const [header, base64] = dataUrl.split(',');
    if (!header || !base64) return null;
    const mimeMatch = header.match(/^data:([^;]+);base64$/);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function readK3AttachmentFile(
  file: File
): Promise<{ dataUrl: string; fileName: string; sizeLabel: string }> {
  const MAX_RAW_BYTES = 500 * 1024;
  const MAX_DATA_URL_CHARS = 700000;
  const cleanName = (file.name || 'dokumen-k3').trim().slice(0, 140);
  const lowerName = cleanName.toLowerCase();

  if (file.type === 'image/svg+xml' || lowerName.endsWith('.svg')) {
    throw new Error('Format SVG tidak diizinkan demi keamanan. Gunakan JPG, PNG, PDF, Word, atau Excel.');
  }

  if (
    file.type === 'image/jpeg' ||
    file.type === 'image/png' ||
    file.type === 'image/webp' ||
    /\.(jpg|jpeg|png|webp)$/.test(lowerName)
  ) {
    let compressed = await compressImageFile(file, 1080, 0.78);
    if (compressed.length > MAX_DATA_URL_CHARS) {
      compressed = await compressImageFile(file, 840, 0.65);
    }
    if (compressed.length > MAX_DATA_URL_CHARS) {
      compressed = await compressImageFile(file, 640, 0.55);
    }
    if (compressed.length > MAX_DATA_URL_CHARS) {
      throw new Error('Ukuran gambar terlalu besar setelah dikompresi. Gunakan foto beresolusi lebih kecil.');
    }
    return {
      dataUrl: compressed,
      fileName: cleanName,
      sizeLabel: formatBase64DataUrlSize(compressed),
    };
  }

  const matchedExt = Object.keys(K3_EXTENSION_TO_MIME).find((ext) => lowerName.endsWith(ext));
  const resolvedMime =
    (file.type && SAFE_K3_DATA_URL_PREFIXES.includes(`data:${file.type}`) ? file.type : '') ||
    (matchedExt ? K3_EXTENSION_TO_MIME[matchedExt] : '');

  if (!resolvedMime) {
    throw new Error(
      'Format berkas tidak didukung. Gunakan PDF, Word (.doc/.docx), Excel (.xls/.xlsx), CSV/TXT, atau Gambar (JPG/PNG/WebP).'
    );
  }

  if (file.size > MAX_RAW_BYTES) {
    const fileKb = Math.round(file.size / 1024);
    throw new Error(
      `Ukuran berkas (${fileKb} KB) melebihi batas maksimal 500 KB untuk sinkronisasi Cloud Firestore. Kompres berkas atau unggah hasil scan JPG/PNG.`
    );
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca berkas yang dipilih.'));
    reader.readAsDataURL(file);
  });

  // Normalize MIME header if browser emitted application/octet-stream for .docx/.xlsx
  const commaIdx = rawDataUrl.indexOf(',');
  const base64Body = commaIdx >= 0 ? rawDataUrl.slice(commaIdx + 1) : '';
  const normalizedDataUrl = `data:${resolvedMime};base64,${base64Body}`;

  if (normalizedDataUrl.length > MAX_DATA_URL_CHARS) {
    throw new Error('Ukuran berkas setelah encoding melebihi batas 500 KB Cloud Firestore.');
  }

  return {
    dataUrl: normalizedDataUrl,
    fileName: cleanName,
    sizeLabel: formatBase64DataUrlSize(normalizedDataUrl),
  };
}


export interface AparChecklistMeta {
  key: keyof AparChecklist;
  label: string;
  hint: string;
}

export const APAR_CHECKLIST_META: AparChecklistMeta[] = [
  {
    key: 'pressureOk',
    label: 'Tekanan Manometer Normal',
    hint: 'Jarum penunjuk berada di zona hijau',
  },
  {
    key: 'pinSealOk',
    label: 'Pin Pengaman & Segel Utuh',
    hint: 'Safety pin terpasang rapat dan segel belum terputus',
  },
  {
    key: 'hoseNozzleOk',
    label: 'Selang & Nozzle Baik',
    hint: 'Tidak retak, sobek, atau tersumbat debu proyek',
  },
  {
    key: 'bodyCylinderOk',
    label: 'Tabung Bebas Karat & Penyok',
    hint: 'Permukaan silinder utuh, label instruksi terbaca jelas',
  },
  {
    key: 'accessClearOk',
    label: 'Akses & Rambu Tidak Terhalang',
    hint: 'Penempatan mudah dijangkau, tanda segitiga APAR terlihat',
  },
  {
    key: 'powderNotClumpedOk',
    label: 'Media Tidak Menggumpal',
    hint: 'Tabung telah dibolak-balik berkala dan media mengalir bebas',
  },
];

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(baseIso: string, daysOffset: number): string {
  const match = baseIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const base = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date();
  base.setDate(base.getDate() + daysOffset);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDaysFromToday(targetIso: string): number {
  const match = targetIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return 0;
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetMidnight = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  ).getTime();
  return Math.round((targetMidnight - todayMidnight) / (1000 * 60 * 60 * 24));
}

export function formatShortIdDate(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate || '-';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const monthIdx = Number(match[2]) - 1;
  return `${match[3]} ${months[monthIdx] || match[2]} ${match[1]}`;
}

export interface AparHealthSummary {
  status: AparStatus;
  daysToExpiry: number;
  daysToMaintenance: number;
  passedChecks: number;
  totalChecks: number;
  expiryCountdownLabel: string;
  maintenanceCountdownLabel: string;
  statusLabel: string;
}

export function computeAparHealth(apar: AparRecord): AparHealthSummary {
  const daysToExpiry = diffDaysFromToday(apar.expiryDate);
  const daysToMaintenance = diffDaysFromToday(apar.nextMaintenanceDate);
  const values = APAR_CHECKLIST_META.map((item) => Boolean(apar.checklist?.[item.key]));
  const passedChecks = values.filter(Boolean).length;
  const totalChecks = APAR_CHECKLIST_META.length;
  const allChecksOk = passedChecks === totalChecks;

  let status: AparStatus = 'READY';
  if (daysToExpiry <= 0) {
    status = 'EXPIRED';
  } else if (daysToExpiry <= 30 || daysToMaintenance <= 7 || !allChecksOk) {
    status = 'MAINTENANCE';
  }

  const expiryCountdownLabel =
    daysToExpiry < 0
      ? `Kadaluarsa ${Math.abs(daysToExpiry)} hari lalu`
      : daysToExpiry === 0
        ? 'Kadaluarsa hari ini'
        : daysToExpiry <= 30
          ? `EXP dalam ${daysToExpiry} hari`
          : `${daysToExpiry} hari lagi`;

  const maintenanceCountdownLabel =
    daysToMaintenance < 0
      ? `Lewat jadwal ${Math.abs(daysToMaintenance)} hari`
      : daysToMaintenance === 0
        ? 'Jadwal cek hari ini'
        : `Cek berikutnya H-${daysToMaintenance}`;

  const statusLabel =
    status === 'EXPIRED'
      ? 'Kadaluarsa — Refill'
      : status === 'MAINTENANCE'
        ? 'Perlu Maintenance'
        : 'Siap Pakai';

  return {
    status,
    daysToExpiry,
    daysToMaintenance,
    passedChecks,
    totalChecks,
    expiryCountdownLabel,
    maintenanceCountdownLabel,
    statusLabel,
  };
}

export interface K3DocCategoryMeta {
  key: K3DocCategory;
  label: string;
  shortLabel: string;
  prefix: string;
  description: string;
}

export const K3_DOC_CATEGORY_META: Record<K3DocCategory, K3DocCategoryMeta> = {
  JSA: {
    key: 'JSA',
    label: 'Job Safety Analysis (JSA)',
    shortLabel: 'JSA',
    prefix: 'JSA-DMT',
    description: 'Analisis bahaya per tahapan pekerjaan dan tindakan pengendalian',
  },
  PTW: {
    key: 'PTW',
    label: 'Izin Kerja (Permit to Work)',
    shortLabel: 'Izin Kerja',
    prefix: 'PTW-DMT',
    description: 'Izin kerja risiko tinggi: ketinggian, kerja panas, galian, dan lifting',
  },
  CHECKLIST: {
    key: 'CHECKLIST',
    label: 'Checklist Inspeksi K3',
    shortLabel: 'Checklist',
    prefix: 'CHK-DMT',
    description: 'Daftar periksa P2H alat berat, perancah, panel listrik, APD & P3K',
  },
  HIRADC: {
    key: 'HIRADC',
    label: 'HIRADC & Penilaian Risiko',
    shortLabel: 'HIRADC',
    prefix: 'HIRADC-DMT',
    description: 'Identifikasi bahaya, penilaian tingkat risiko, dan pengendalian K3',
  },
  SOP: {
    key: 'SOP',
    label: 'SOP & Instruksi Kerja K3',
    shortLabel: 'SOP / IK',
    prefix: 'SOP-DMT',
    description: 'Prosedur operasional standar dan instruksi keselamatan kerja lapangan',
  },
  TBM: {
    key: 'TBM',
    label: 'TBM, Induksi & Tanggap Darurat',
    shortLabel: 'TBM & ERP',
    prefix: 'TBM-DMT',
    description: 'Catatan Toolbox Meeting, safety induction, dan prosedur darurat (ERP)',
  },
};

/** Saran jenis dokumen untuk datalist form — pengguna boleh mengetik jenis lain. */
export const K3_DOC_CATEGORY_SUGGESTIONS: string[] = [
  'JSA',
  'PTW',
  'CHECKLIST',
  'HIRADC',
  'SOP',
  'TBM',
];

/**
 * Meta tampilan untuk satu jenis dokumen. Enam jenis lama memakai label
 * cantiknya; jenis manual apa pun ditampilkan apa adanya (tidak crash).
 */
export function getK3DocCategoryMeta(category: string): K3DocCategoryMeta {
  const known =
    K3_DOC_CATEGORY_META[(category || '').trim().toUpperCase() as K3DocCategory];
  if (known) return known;
  const clean = (category || '').trim() || 'Dokumen K3';
  return { key: clean, label: clean, shortLabel: clean, prefix: '', description: '' };
}

export interface K3DocValiditySummary {
  effectiveStatus: K3DocStatus;
  daysRemaining: number | null;
  isExpiringSoon: boolean;
  validityLabel: string;
  statusLabel: string;
}

export function computeK3DocValidity(docItem: K3DocumentRecord): K3DocValiditySummary {
  const hasExpiry = Boolean(docItem.validUntil && /^\d{4}-\d{2}-\d{2}$/.test(docItem.validUntil));
  const daysRemaining = hasExpiry ? diffDaysFromToday(docItem.validUntil) : null;

  let effectiveStatus: K3DocStatus = docItem.status;
  if (docItem.status === 'ACTIVE' && daysRemaining !== null && daysRemaining < 0) {
    effectiveStatus = 'EXPIRED';
  }

  const isExpiringSoon =
    effectiveStatus === 'ACTIVE' && daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= 14;

  let validityLabel = 'Berlaku selama proyek';
  if (daysRemaining !== null) {
    if (daysRemaining < 0) {
      validityLabel = `Lewat ${Math.abs(daysRemaining)} hari`;
    } else if (daysRemaining === 0) {
      validityLabel = 'Berakhir hari ini';
    } else if (daysRemaining <= 14) {
      validityLabel = `Sisa ${daysRemaining} hari`;
    } else {
      validityLabel = `Berlaku ${daysRemaining} hari lagi`;
    }
  }

  const statusLabel =
    effectiveStatus === 'EXPIRED'
      ? 'Kedaluwarsa'
      : effectiveStatus === 'REVIEW'
        ? 'Perlu Review'
        : isExpiringSoon
          ? 'Segera Berakhir'
          : 'Aktif';

  return {
    effectiveStatus,
    daysRemaining,
    isExpiringSoon,
    validityLabel,
    statusLabel,
  };
}

export const READY_TO_COPY_APPS_SCRIPT = `const FOLDER_FOTO_NAME = "Foto_Dokumentasi_HSE_DMT";

function ensureSheetsSetup(ss) {
  let capaSheet = ss.getSheetByName("CAPA");
  if (!capaSheet) {
    capaSheet = ss.insertSheet("CAPA");
    capaSheet.appendRow(["id", "date", "zone", "zoneLabel", "type", "hazard", "desc", "action", "pic", "status", "beforePhotoUrl", "afterPhotoUrl"]);
  }
  let empSheet = ss.getSheetByName("Karyawan");
  if (!empSheet) {
    empSheet = ss.insertSheet("Karyawan");
    empSheet.appendRow(["nrp", "fullName", "role", "department", "zone", "employmentStatus", "nationality", "nik", "kk", "rawJson"]);
  }
  return { capaSheet, empSheet };
}

function doGet(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const { capaSheet, empSheet } = ensureSheetsSetup(ss);

  const capaRows = capaSheet.getDataRange().getValues();
  const capaData = capaRows.slice(1).filter(r => r[0]).map(r => ({
    id: r[0], date: r[1], zone: r[2], zoneLabel: r[3],
    type: r[4], hazard: r[5], desc: r[6], action: r[7],
    pic: r[8], status: r[9],
    beforePhoto: r[10] || null,
    afterPhoto: r[11] || null
  }));

  const empRows = empSheet.getDataRange().getValues();
  const empData = empRows.slice(1).filter(r => r[0]).map(r => {
    try { return JSON.parse(r[9]); } catch (err) { return null; }
  }).filter(Boolean);

  return ContentService
    .createTextOutput(JSON.stringify({ status: "ok", capa: capaData, employees: empData }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const payload = JSON.parse(e.postData.contents);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const { capaSheet, empSheet } = ensureSheetsSetup(ss);

  if (payload.action === "ADD_CAPA") {
    const item = payload.data;
    const beforeUrl = item.beforePhoto ? saveBase64ToDrive(item.beforePhoto, item.id + "_before.jpg") : "";
    capaSheet.appendRow([
      item.id, item.date, item.zone, item.zoneLabel || "",
      item.type, item.hazard, item.desc, item.action,
      item.pic, item.status, beforeUrl, ""
    ]);
    return jsonResponse({ status: "ok", beforePhotoUrl: beforeUrl });
  }

  if (payload.action === "UPDATE_CAPA") {
    const { id, status, afterPhoto } = payload.data;
    const rows = capaSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === id) {
        capaSheet.getRange(i + 1, 10).setValue(status);
        if (afterPhoto && afterPhoto.startsWith("data:image")) {
          const afterUrl = saveBase64ToDrive(afterPhoto, id + "_after.jpg");
          capaSheet.getRange(i + 1, 12).setValue(afterUrl);
        }
        break;
      }
    }
    return jsonResponse({ status: "ok" });
  }

  if (payload.action === "ADD_EMPLOYEE") {
    const emp = payload.data;
    if (emp.photo && emp.photo.startsWith("data:image")) {
      emp.photo = saveBase64ToDrive(emp.photo, emp.nrp + "_foto.jpg");
    }
    if (emp.docs && emp.docs.ktpFileData && emp.docs.ktpFileData.startsWith("data:")) {
      emp.docs.ktpFileData = saveBase64ToDrive(emp.docs.ktpFileData, emp.nrp + "_KTP_" + (emp.docs.ktpFileName || "file"));
    }
    if (emp.docs && emp.docs.kkFileData && emp.docs.kkFileData.startsWith("data:")) {
      emp.docs.kkFileData = saveBase64ToDrive(emp.docs.kkFileData, emp.nrp + "_KK_" + (emp.docs.kkFileName || "file"));
    }
    empSheet.appendRow([
      emp.nrp, emp.fullName, emp.role, emp.department,
      emp.zone, emp.employmentStatus, emp.nationality,
      emp.docs.nik, emp.docs.kk, JSON.stringify(emp)
    ]);
    return jsonResponse({ status: "ok" });
  }

  return jsonResponse({ status: "error", message: "Aksi tidak dikenali" });
}

function saveBase64ToDrive(base64Data, fileName) {
  const parts = base64Data.split(",");
  if (parts.length < 2) return base64Data;
  const contentType = parts[0].match(/:(.*?);/)[1];
  const blob = Utilities.newBlob(Utilities.base64Decode(parts[1]), contentType, fileName);

  const folders = DriveApp.getFoldersByName(FOLDER_FOTO_NAME);
  const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(FOLDER_FOTO_NAME);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  if (contentType.indexOf("image/") === 0) {
    return "https://lh3.googleusercontent.com/d/" + file.getId();
  }
  return file.getUrl();
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}`;
