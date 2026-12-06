import type {
  AparChecklist,
  AparRecord,
  AparStatus,
  BaseStatsMap,
  CapaItem,
  CertStatus,
  EmployeeRecord,
  K3DocCategory,
  K3DocStatus,
  K3DocumentRecord,
  PeriodBucket,
  PeriodMode,
  ZoneKey,
} from '../types/hse';

export const LOCAL_STORAGE_KEYS = {
  CAPA: 'dmt_hse_capa_items_v1',
  EMPLOYEES: 'dmt_hse_employees_v1',
  STATS: 'dmt_hse_base_stats_v1',
  GOOGLE_SHEETS_URL: 'dmt_hse_google_sheets_url',
};

export const AUTH_SESSION_KEY = 'dmt_hse_admin_session';

export const ADMIN_ACCOUNTS = [
  { user: 'admin.hse', pass: 'dmt2026', name: 'Admin HSE PT. DMT' },
  { user: 'admin', pass: 'admin123', name: 'Administrator HSE' },
  { user: 'dmt-hse-officer', pass: 'dmt2026', name: 'Admin K3 Officer' },
];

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

export const HAZARD_LABELS = [
  'Alat Berat & Hauling',
  'Ketinggian & Perancah',
  'Galian & Timbunan',
  'Lifting & Crane',
  'Listrik & Batching Plant',
];

export const HAZARD_FULL_LABELS = [
  'Alat Berat & Lalu Lintas Proyek',
  'Pekerjaan Ketinggian & Perancah',
  'Galian Tanah & Lereng Timbunan',
  'Lifting & Rigging (Crane)',
  'Kelistrikan & Batching Plant',
];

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

export function resolveMonthBucket(monthValue: string, periodMode: PeriodMode): PeriodBucket {
  if (periodMode === 'YEARLY') return 'FULL';
  if (!monthValue || !/^\d{4}-\d{2}$/.test(monthValue)) return 'M3_4';
  const monthNum = parseInt(monthValue.split('-')[1], 10) || 11;
  if (monthNum % 3 === 1) return 'M1_2';
  if (monthNum % 3 === 2) return 'M3_4';
  return 'FULL';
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

export function buildFieldDocSvg(sceneType: string, mode: 'before' | 'after' = 'before'): string {
  const isAfter = mode === 'after';
  const badgeBg = isAfter ? '#2F7A4A' : '#B07A1A';
  const badgeText = isAfter ? 'AFTER • VERIFIED' : 'BEFORE • TEMUAN';
  let sceneGraphic = '';

  if (sceneType === 'hauling') {
    sceneGraphic = isAfter
      ? `<rect x="0" y="135" width="400" height="125" fill="#A39A89"/>
         <path d="M90 260 L165 135 L235 135 L310 260 Z" fill="#8A8172"/>
         <line x1="200" y1="135" x2="200" y2="260" stroke="#F6F1E7" stroke-width="3" stroke-dasharray="10 8"/>
         <rect x="62" y="112" width="32" height="32" rx="16" fill="#FDFBF6" stroke="#9E2B1E" stroke-width="4"/>
         <text x="78" y="132" font-size="11" font-weight="bold" text-anchor="middle" fill="#0F172A">20</text>
         <rect x="76" y="144" width="4" height="34" fill="#453E36"/>
         <circle cx="322" cy="138" r="9" fill="#B07A1A"/>
         <rect x="312" y="149" width="20" height="28" rx="4" fill="#84CC16"/>
         <rect x="336" y="142" width="16" height="11" fill="#9E2B1E"/>
         <line x1="336" y1="142" x2="336" y2="174" stroke="#28221B" stroke-width="2.5"/>`
      : `<rect x="0" y="135" width="400" height="125" fill="#D6C7B2"/>
         <path d="M85 260 L160 135 L240 135 L315 260 Z" fill="#B8A389"/>
         <circle cx="195" cy="155" r="34" fill="#E7DFD3" opacity="0.85"/>
         <circle cx="230" cy="148" r="28" fill="#DFD5C5" opacity="0.8"/>
         <rect x="165" y="128" width="52" height="34" rx="4" fill="#D97706"/>
         <circle cx="178" cy="166" r="9" fill="#28221B"/>
         <circle cx="206" cy="166" r="9" fill="#28221B"/>
         <line x1="65" y1="172" x2="98" y2="178" stroke="#6E665C" stroke-width="4"/>`;
  } else if (sceneType === 'pier') {
    sceneGraphic = isAfter
      ? `<rect x="0" y="190" width="400" height="70" fill="#C9BFA9"/>
         <rect x="135" y="75" width="130" height="115" fill="#A39A89"/>
         <rect x="115" y="60" width="170" height="24" rx="3" fill="#8A8172"/>
         <line x1="115" y1="45" x2="285" y2="45" stroke="#2F7A4A" stroke-width="3"/>
         <line x1="120" y1="45" x2="120" y2="60" stroke="#453E36" stroke-width="3"/>
         <line x1="280" y1="45" x2="280" y2="60" stroke="#453E36" stroke-width="3"/>
         <circle cx="200" cy="36" r="7" fill="#D9A441"/>
         <rect x="192" y="44" width="16" height="16" rx="3" fill="#0D9488"/>
         <path d="M192 48 Q165 40 155 45" fill="none" stroke="#9E2B1E" stroke-width="2.5"/>`
      : `<rect x="0" y="190" width="400" height="70" fill="#C9BFA9"/>
         <rect x="135" y="75" width="130" height="115" fill="#A39A89"/>
         <rect x="115" y="60" width="170" height="24" rx="3" fill="#8A8172"/>
         <circle cx="205" cy="36" r="7" fill="#D9A441"/>
         <rect x="197" y="44" width="16" height="16" rx="3" fill="#DF7A2E"/>
         <circle cx="226" cy="48" r="14" fill="none" stroke="#9E2B1E" stroke-width="2.5" stroke-dasharray="4 3"/>`;
  } else if (sceneType === 'crane') {
    sceneGraphic = isAfter
      ? `<rect x="0" y="185" width="400" height="75" fill="#C9BFA9"/>
         <rect x="95" y="155" width="75" height="28" rx="4" fill="#EAB308"/>
         <line x1="150" y1="158" x2="245" y2="55" stroke="#CA8A04" stroke-width="7"/>
         <line x1="245" y1="55" x2="245" y2="125" stroke="#453E36" stroke-width="2"/>
         <polygon points="75,185 81,165 87,185" fill="#DF7A2E"/>
         <polygon points="185,185 191,165 197,185" fill="#DF7A2E"/>
         <polygon points="295,185 301,165 307,185" fill="#DF7A2E"/>
         <line x1="81" y1="172" x2="301" y2="172" stroke="#9E2B1E" stroke-width="2.5" stroke-dasharray="6 4"/>`
      : `<rect x="0" y="185" width="400" height="75" fill="#C9BFA9"/>
         <rect x="95" y="155" width="75" height="28" rx="4" fill="#EAB308"/>
         <line x1="150" y1="158" x2="245" y2="55" stroke="#CA8A04" stroke-width="7"/>
         <line x1="245" y1="55" x2="245" y2="132" stroke="#453E36" stroke-width="2"/>
         <rect x="220" y="132" width="50" height="16" fill="#8A8172"/>
         <circle cx="245" cy="166" r="7" fill="#0284C7"/>
         <rect x="238" y="174" width="14" height="14" fill="#3B82F6"/>`;
  } else if (sceneType === 'trench') {
    sceneGraphic = isAfter
      ? `<rect x="0" y="120" width="115" height="140" fill="#A89078"/>
         <rect x="285" y="120" width="115" height="140" fill="#A89078"/>
         <rect x="115" y="210" width="170" height="50" fill="#78634F"/>
         <rect x="115" y="115" width="10" height="95" fill="#6E665C"/>
         <rect x="275" y="115" width="10" height="95" fill="#6E665C"/>
         <line x1="125" y1="140" x2="275" y2="140" stroke="#453E36" stroke-width="5"/>
         <line x1="125" y1="175" x2="275" y2="175" stroke="#453E36" stroke-width="5"/>
         <line x1="152" y1="112" x2="142" y2="210" stroke="#B07A1A" stroke-width="3"/>
         <line x1="166" y1="112" x2="156" y2="210" stroke="#B07A1A" stroke-width="3"/>`
      : `<rect x="0" y="120" width="115" height="140" fill="#A89078"/>
         <rect x="285" y="120" width="115" height="140" fill="#A89078"/>
         <rect x="115" y="210" width="170" height="50" fill="#78634F"/>
         <path d="M115 135 Q132 165 115 205" fill="#8C735B"/>
         <path d="M285 140 Q268 170 285 205" fill="#8C735B"/>
         <circle cx="115" cy="165" r="18" fill="none" stroke="#9E2B1E" stroke-width="2.5" stroke-dasharray="4 3"/>`;
  } else if (sceneType === 'electrical') {
    sceneGraphic = isAfter
      ? `<rect x="0" y="185" width="400" height="75" fill="#C9BFA9"/>
         <rect x="135" y="95" width="130" height="75" rx="6" fill="#6E665C"/>
         <rect x="130" y="170" width="140" height="15" fill="#28221B"/>
         <path d="M265 135 Q315 135 345 165" fill="none" stroke="#2F7A4A" stroke-width="5" stroke-linecap="round"/>
         <rect x="155" y="112" width="40" height="24" rx="3" fill="#2F7A4A"/>`
      : `<rect x="0" y="185" width="400" height="75" fill="#C9BFA9"/>
         <ellipse cx="265" cy="208" rx="65" ry="14" fill="#38BDF8" opacity="0.55"/>
         <rect x="135" y="110" width="120" height="75" rx="6" fill="#6E665C"/>
         <path d="M255 155 Q275 208 330 205" fill="none" stroke="#28221B" stroke-width="4"/>
         <circle cx="278" cy="204" r="12" fill="none" stroke="#9E2B1E" stroke-width="2.5"/>`;
  } else {
    sceneGraphic = isAfter
      ? `<rect x="0" y="180" width="400" height="80" fill="#C9BFA9"/>
         <rect x="115" y="115" width="110" height="48" rx="6" fill="#B07A1A"/>
         <circle cx="235" cy="155" r="26" fill="#6E665C"/>
         <circle cx="135" cy="162" r="20" fill="#28221B"/>
         <rect x="275" y="112" width="48" height="62" rx="4" fill="#FDFBF6" stroke="#2F7A4A" stroke-width="2.5"/>
         <path d="M288 135 L296 143 L312 127" fill="none" stroke="#2F7A4A" stroke-width="3"/>`
      : `<rect x="0" y="180" width="400" height="80" fill="#C9BFA9"/>
         <rect x="125" y="115" width="115" height="48" rx="6" fill="#B07A1A"/>
         <circle cx="250" cy="155" r="26" fill="#6E665C"/>
         <circle cx="145" cy="162" r="20" fill="#28221B"/>
         <rect x="280" y="115" width="44" height="56" rx="4" fill="#FDFBF6" stroke="#9E2B1E" stroke-width="2"/>
         <text x="302" y="149" font-size="20" font-weight="bold" text-anchor="middle" fill="#9E2B1E">?</text>`;
  }

  const svgString = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" width="400" height="260">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#E2E8F0"/>
          <stop offset="100%" stop-color="#F6F1E7"/>
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill="url(#sky)"/>
      ${sceneGraphic}
      <rect x="14" y="14" width="132" height="24" rx="12" fill="${badgeBg}"/>
      <text x="80" y="29" font-family="sans-serif" font-size="10" font-weight="bold" text-anchor="middle" fill="#FDFBF6">${badgeText}</text>
      <text x="386" y="248" font-family="sans-serif" font-size="9" text-anchor="end" fill="#6E665C">PT. DMT • HSE Field Documentation</text>
    </svg>
  `.trim();

  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);
}

export function buildEmployeeAvatarSvg(initials: string, bgHex = '#2F7A4A'): string {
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
      <rect width="400" height="260" fill="#F1F5F9"/>
      <text x="200" y="126" font-family="sans-serif" font-size="13" font-weight="600" text-anchor="middle" fill="#8A8172">Tidak ada foto temuan terlampir</text>
      <text x="200" y="146" font-family="sans-serif" font-size="11" text-anchor="middle" fill="#A39A89">PT. Daya Mulia Turangga • HSE Log</text>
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
    return { badge: 'GAMBAR', toneClass: 'bg-[#FBE3C8] text-[#7A4A12]', kind: 'image' };
  }
  if (fileData.startsWith('data:application/pdf') || lower.endsWith('.pdf')) {
    return { badge: 'PDF', toneClass: 'bg-[#F7E4D9] text-[#9E2B1E]', kind: 'pdf' };
  }
  if (lower.endsWith('.docx') || lower.endsWith('.doc') || fileData.includes('word')) {
    return { badge: 'WORD', toneClass: 'bg-[#FBE3C8] text-[#7A4A12]', kind: 'office' };
  }
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || fileData.includes('excel') || fileData.includes('spreadsheet')) {
    return { badge: 'EXCEL', toneClass: 'bg-[#DDEBD9] text-[#2F7A4A]', kind: 'office' };
  }
  if (lower.endsWith('.csv') || fileData.startsWith('data:text/csv')) {
    return { badge: 'CSV', toneClass: 'bg-[#DDEBD9] text-[#2F7A4A]', kind: 'text' };
  }
  return { badge: 'DOKUMEN', toneClass: 'bg-[#EDE6D6] text-[#453E36]', kind: 'text' };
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

export const initialBaseStats: BaseStatsMap = {
  ALL: {
    FULL: {
      manhours: 148500,
      trir: 0.0,
      ltifr: 0.0,
      compliance: 97.6,
      months: ['Bulan 1', 'Bulan 2', 'Bulan 3', 'Bulan 4'],
      tbm: [26, 28, 30, 29],
      uc: [7, 6, 5, 4],
      ua: [5, 4, 3, 2],
      nm: [2, 1, 1, 0],
      hazards: [34, 24, 19, 14, 9],
    },
    M1_2: {
      manhours: 68200,
      trir: 0.0,
      ltifr: 0.0,
      compliance: 96.8,
      months: ['Minggu 1-2', 'Minggu 3-4', 'Minggu 5-6', 'Minggu 7-8'],
      tbm: [13, 13, 14, 14],
      uc: [4, 3, 3, 3],
      ua: [3, 2, 2, 2],
      nm: [1, 1, 1, 0],
      hazards: [42, 14, 28, 8, 8],
    },
    M3_4: {
      manhours: 80300,
      trir: 0.0,
      ltifr: 0.0,
      compliance: 98.4,
      months: ['Minggu 9-10', 'Minggu 11-12', 'Minggu 13-14', 'Minggu 15-16'],
      tbm: [15, 15, 15, 14],
      uc: [3, 2, 2, 2],
      ua: [2, 1, 1, 1],
      nm: [1, 0, 0, 0],
      hazards: [26, 32, 12, 20, 10],
    },
  },
  EARTHWORK: {
    FULL: {
      manhours: 64200,
      trir: 0.0,
      ltifr: 0.0,
      compliance: 97.2,
      months: ['Bulan 1', 'Bulan 2', 'Bulan 3', 'Bulan 4'],
      tbm: [11, 12, 12, 11],
      uc: [3, 3, 2, 2],
      ua: [2, 2, 1, 1],
      nm: [1, 1, 0, 0],
      hazards: [48, 8, 32, 6, 6],
    },
    M1_2: {
      manhours: 36400,
      trir: 0.0,
      ltifr: 0.0,
      compliance: 96.5,
      months: ['Minggu 1-2', 'Minggu 3-4', 'Minggu 5-6', 'Minggu 7-8'],
      tbm: [6, 5, 6, 6],
      uc: [2, 1, 2, 1],
      ua: [1, 1, 1, 1],
      nm: [1, 0, 1, 0],
      hazards: [52, 6, 32, 5, 5],
    },
    M3_4: {
      manhours: 27800,
      trir: 0.0,
      ltifr: 0.0,
      compliance: 98.0,
      months: ['Minggu 9-10', 'Minggu 11-12', 'Minggu 13-14', 'Minggu 15-16'],
      tbm: [6, 6, 6, 5],
      uc: [1, 1, 1, 1],
      ua: [1, 0, 1, 0],
      nm: [0, 0, 0, 0],
      hazards: [44, 10, 32, 7, 7],
    },
  },
  BRIDGE: {
    FULL: {
      manhours: 52800,
      trir: 0.0,
      ltifr: 0.0,
      compliance: 98.1,
      months: ['Bulan 1', 'Bulan 2', 'Bulan 3', 'Bulan 4'],
      tbm: [9, 10, 12, 12],
      uc: [2, 2, 2, 1],
      ua: [2, 1, 1, 1],
      nm: [1, 0, 1, 0],
      hazards: [18, 42, 12, 22, 6],
    },
    M1_2: {
      manhours: 19200,
      trir: 0.0,
      ltifr: 0.0,
      compliance: 97.4,
      months: ['Minggu 1-2', 'Minggu 3-4', 'Minggu 5-6', 'Minggu 7-8'],
      tbm: [4, 5, 5, 5],
      uc: [1, 1, 1, 1],
      ua: [1, 1, 1, 0],
      nm: [0, 1, 0, 0],
      hazards: [22, 36, 18, 18, 6],
    },
    M3_4: {
      manhours: 33600,
      trir: 0.0,
      ltifr: 0.0,
      compliance: 98.8,
      months: ['Minggu 9-10', 'Minggu 11-12', 'Minggu 13-14', 'Minggu 15-16'],
      tbm: [6, 6, 6, 6],
      uc: [1, 1, 0, 1],
      ua: [1, 0, 0, 1],
      nm: [1, 0, 0, 0],
      hazards: [14, 46, 8, 26, 6],
    },
  },
  PLANT: {
    FULL: {
      manhours: 31500,
      trir: 0.0,
      ltifr: 0.0,
      compliance: 97.5,
      months: ['Bulan 1', 'Bulan 2', 'Bulan 3', 'Bulan 4'],
      tbm: [6, 6, 6, 6],
      uc: [2, 1, 1, 1],
      ua: [1, 1, 1, 0],
      nm: [0, 0, 0, 0],
      hazards: [32, 10, 8, 12, 38],
    },
    M1_2: {
      manhours: 12600,
      trir: 0.0,
      ltifr: 0.0,
      compliance: 96.9,
      months: ['Minggu 1-2', 'Minggu 3-4', 'Minggu 5-6', 'Minggu 7-8'],
      tbm: [3, 3, 3, 3],
      uc: [1, 1, 0, 1],
      ua: [1, 0, 1, 0],
      nm: [0, 0, 0, 0],
      hazards: [34, 10, 8, 10, 38],
    },
    M3_4: {
      manhours: 18900,
      trir: 0.0,
      ltifr: 0.0,
      compliance: 98.1,
      months: ['Minggu 9-10', 'Minggu 11-12', 'Minggu 13-14', 'Minggu 15-16'],
      tbm: [3, 3, 3, 3],
      uc: [1, 0, 1, 0],
      ua: [0, 1, 0, 0],
      nm: [0, 0, 0, 0],
      hazards: [30, 10, 8, 14, 38],
    },
  },
};

export const initialCapaItems: CapaItem[] = [
  {
    id: 'DMT-HSE-01',
    date: '14 Okt',
    zone: 'EARTHWORK',
    type: 'Unsafe Condition',
    hazard: 'Alat Berat & Lalu Lintas Proyek',
    desc: 'Jalur hauling dump truck di STA 12+650 berdebu pekat & minim rambu batas kecepatan 20 km/jam',
    action: 'Penyiraman rutin water tank truck 3x sehari, pemasangan rambu & flagman di persimpangan akses warga',
    pic: 'Tim Earthwork & Traffic',
    status: 'CLOSED',
    beforePhoto: buildFieldDocSvg('hauling', 'before'),
    afterPhoto: buildFieldDocSvg('hauling', 'after'),
  },
  {
    id: 'DMT-HSE-02',
    date: '22 Okt',
    zone: 'BRIDGE',
    type: 'Unsafe Act',
    hazard: 'Pekerjaan Ketinggian & Perancah',
    desc: 'Pekerja pemasangan bekisting pier head jembatan STA 15+800 belum mengaitkan double lanyard full body harness ke lifeline',
    action: 'Stop work sementara, pemasangan horizontal lifeline baja, serta safety coaching langsung di lokasi',
    pic: 'Mandor Struktur & HSE',
    status: 'OPEN',
    beforePhoto: buildFieldDocSvg('pier', 'before'),
    afterPhoto: null,
  },
  {
    id: 'DMT-HSE-03',
    date: '03 Nov',
    zone: 'BRIDGE',
    type: 'Unsafe Condition',
    hazard: 'Lifting & Rigging (Crane)',
    desc: 'Sertifikat SILO Crawler Crane 50 Ton mendekati masa kedaluwarsa & area swing radius belum terpasang barikade penuh',
    action: 'Pemasangan safety cone + barikade swing radius 10m dan koordinasi perpanjangan riksa uji SILO dengan tim peralatan',
    pic: 'Tim Peralatan & Rigger',
    status: 'OPEN',
    beforePhoto: buildFieldDocSvg('crane', 'before'),
    afterPhoto: null,
  },
  {
    id: 'DMT-HSE-04',
    date: '11 Nov',
    zone: 'EARTHWORK',
    type: 'Unsafe Condition',
    hazard: 'Galian Tanah & Lereng Timbunan',
    desc: 'Galian box culvert STA 14+200 sedalam 3,2 meter belum dilengkapi turap penahan tanah (shoring) dan tangga akses standar',
    action: 'Pemasangan proteksi lereng/shoring dan akses tangga besi dengan handrail',
    pic: 'Pelaksana Drainase & Struktur',
    status: 'CLOSED',
    beforePhoto: buildFieldDocSvg('trench', 'before'),
    afterPhoto: buildFieldDocSvg('trench', 'after'),
  },
  {
    id: 'DMT-HSE-05',
    date: '15 Nov',
    zone: 'PLANT',
    type: 'Unsafe Condition',
    hazard: 'Kelistrikan & Batching Plant',
    desc: 'Kabel power mesin bar bender & bar cutter di area fabrikasi besi terkelupas dan tergenang air hujan',
    action: 'Penggantian kabel standar industrial waterproof (IP65) dan penempatan panel di atas dudukan kering',
    pic: 'Tim Mekanikal & Elektrikal',
    status: 'CLOSED',
    beforePhoto: buildFieldDocSvg('electrical', 'before'),
    afterPhoto: buildFieldDocSvg('electrical', 'after'),
  },
  {
    id: 'DMT-HSE-06',
    date: '18 Nov',
    zone: 'PLANT',
    type: 'Unsafe Act',
    hazard: 'Alat Berat & Lalu Lintas Proyek',
    desc: 'Operator vibro roller belum melampirkan pemeriksaan P2H (Pemeriksaan & Perawatan Harian) sebelum shift pagi',
    action: 'Mewajibkan checklist P2H sebelum kunci alat berat diserahkan oleh pengawas lapangan',
    pic: 'Koordinator Alat Berat',
    status: 'CLOSED',
    beforePhoto: buildFieldDocSvg('p2h', 'before'),
    afterPhoto: buildFieldDocSvg('p2h', 'after'),
  },
];

export const initialEmployees: EmployeeRecord[] = [
  {
    nrp: 'DMT-2026-001',
    fullName: 'Ir. Hendra Kusuma, M.T.',
    birthPlace: 'Surabaya',
    birthDate: '1986-04-12',
    gender: 'Laki-laki',
    phone: '0812-8841-2201',
    email: 'hendra.kusuma@dayamuliaturangga.co.id',
    nationality: 'WNI',
    bloodType: 'O+',
    religion: 'Islam',
    maritalStatus: 'Menikah Anak 2 (K/2)',
    spouseName: 'Ratna Dewi Puspita',
    children: [
      { name: 'Nadia Putri Kusuma', birthDate: '2015-08-19', gender: 'Perempuan' },
      { name: 'Raffi Ahmad Kusuma', birthDate: '2019-02-10', gender: 'Laki-laki' },
    ],
    emergencyName: 'Ratna Dewi Puspita (Istri)',
    emergencyPhone: '0812-8841-2202',
    bpjs: '0001458923411',
    address: 'Komplek Griya Utama Blok C-12, Mess Staf Senior PT. DMT',
    education: {
      level: 'S2 (Magister)',
      school: 'Institut Teknologi Sepuluh Nopember',
      major: 'Manajemen Konstruksi & K3',
      year: '2014',
    },
    role: 'HSE Project Manager',
    department: 'HSE / K3 Konstruksi',
    zone: 'ALL',
    employmentStatus: 'PKWTT (Karyawan Tetap)',
    joinDate: '2021-03-01',
    supervisor: 'Direktur Operasional PT. DMT',
    docs: {
      nik: '3578041204860003',
      kk: '3578041002140009',
      npwp: '48.219.884.1-606.000',
      kitasNo: '',
      kitasExp: '',
      ktpUploaded: true,
      kkUploaded: true,
      ktpFileName: 'eKTP_Hendra_Kusuma.pdf',
      kkFileName: 'KK_Hendra_Kusuma.pdf',
      ktpFileData: '',
      kkFileData: '',
    },
    photo: buildEmployeeAvatarSvg('HK', '#2F7A4A'),
    certifications: [
      {
        name: 'Ahli K3 Utama Konstruksi (BNSP)',
        number: 'REG.1842/AK3-KONS/2023',
        issuer: 'Kemnaker / BNSP',
        expiry: '2028-06-30',
        status: 'ACTIVE',
      },
      {
        name: 'Auditor SMK3 PP No. 50/2012',
        number: 'AUD-SMK3-0912',
        issuer: 'Kemnaker RI',
        expiry: '2027-11-15',
        status: 'ACTIVE',
      },
    ],
  },
  {
    nrp: 'DMT-2026-004',
    fullName: 'Bambang Sutrisno',
    birthPlace: 'Klaten',
    birthDate: '1991-09-24',
    gender: 'Laki-laki',
    phone: '0857-2910-4412',
    email: 'bambang.operator@dayamuliaturangga.co.id',
    nationality: 'WNI',
    bloodType: 'B+',
    religion: 'Islam',
    maritalStatus: 'Menikah Anak 1 (K/1)',
    spouseName: 'Wahyuni Lestari',
    children: [{ name: 'Alif Pratama Sutrisno', birthDate: '2021-05-03', gender: 'Laki-laki' }],
    emergencyName: 'Wahyuni Lestari (Istri)',
    emergencyPhone: '0857-2910-4499',
    bpjs: '0002983412098',
    address: 'Mess Operator Alat Berat Blok A-03, STA 15+800',
    education: {
      level: 'SMA / SMK Teknik',
      school: 'SMK Negeri 2 Klaten',
      major: 'Teknik Alat Berat',
      year: '2010',
    },
    role: 'Operator Crawler Crane 50T',
    department: 'Peralatan & Alat Berat (Plant)',
    zone: 'BRIDGE',
    employmentStatus: 'PKWT (Kontrak Proyek)',
    joinDate: '2025-07-15',
    supervisor: 'Koordinator Alat Berat',
    docs: {
      nik: '3310122409910002',
      kk: '3310120811190005',
      npwp: '71.440.112.8-525.000',
      kitasNo: '',
      kitasExp: '',
      ktpUploaded: true,
      kkUploaded: true,
      ktpFileName: 'eKTP_Bambang.jpg',
      kkFileName: 'KK_Bambang.jpg',
      ktpFileData: '',
      kkFileData: '',
    },
    photo: buildEmployeeAvatarSvg('BS', '#B07A1A'),
    certifications: [
      {
        name: 'SIO Operator Mobile/Crawler Crane Kelas II',
        number: 'SIO-PAA-2022-8841',
        issuer: 'Kemnaker RI',
        expiry: '2027-01-20',
        status: 'EXPIRING',
      },
      {
        name: 'Basic Rigging & Lifting Safety',
        number: 'CRT-RIG-4410',
        issuer: 'PJK3 Bina Selamat',
        expiry: '2027-08-12',
        status: 'ACTIVE',
      },
    ],
  },
  {
    nrp: 'DMT-2026-009',
    fullName: 'Kenji Takahashi, B.Eng.',
    birthPlace: 'Osaka, Jepang',
    birthDate: '1988-11-05',
    gender: 'Laki-laki',
    phone: '0811-9023-7741',
    email: 'k.takahashi@dayamuliaturangga.co.id',
    nationality: 'WNA',
    bloodType: 'A+',
    religion: 'Buddha',
    maritalStatus: 'Menikah (K/0)',
    spouseName: 'Yumi Takahashi',
    children: [],
    emergencyName: 'Yumi Takahashi (Istri)',
    emergencyPhone: '0811-9023-7742',
    bpjs: '0008812349912',
    address: 'Apartemen Emerald Tower B Lt. 11, Seksi Tol Timur',
    education: {
      level: 'S1 / D4 (Sarjana)',
      school: 'Osaka University',
      major: 'Civil & Bridge Structural Engineering',
      year: '2011',
    },
    role: 'Bridge Erection Specialist (Advisor)',
    department: 'Engineering & Struktur Jembatan',
    zone: 'BRIDGE',
    employmentStatus: 'PKWT (Kontrak Proyek)',
    joinDate: '2026-01-10',
    supervisor: 'Ir. Hendra Kusuma, M.T.',
    docs: {
      nik: 'PASPOR-TK889210',
      kk: 'SKTT-3273-2026-019',
      npwp: '89.112.405.9-053.000',
      kitasNo: '2C11JD8942-W',
      kitasExp: '2027-04-30',
      ktpUploaded: true,
      kkUploaded: true,
      ktpFileName: 'Paspor_Kenji.pdf',
      kkFileName: 'KITAS_Kenji.pdf',
      ktpFileData: '',
      kkFileData: '',
    },
    photo: buildEmployeeAvatarSvg('KT', '#0284C7'),
    certifications: [
      {
        name: 'Working at Height & Girder Launching Safety',
        number: 'INT-WAH-9921',
        issuer: 'JICA / BNSP Equivalent',
        expiry: '2028-02-15',
        status: 'ACTIVE',
      },
    ],
  },
  {
    nrp: 'DMT-2026-012',
    fullName: 'Dina Maharani, S.K.M.',
    birthPlace: 'Semarang',
    birthDate: '2001-06-18',
    gender: 'Perempuan',
    phone: '0821-4409-1182',
    email: 'dina.maharani@dayamuliaturangga.co.id',
    nationality: 'WNI',
    bloodType: 'AB+',
    religion: 'Islam',
    maritalStatus: 'Belum Menikah (TK/0)',
    spouseName: '',
    children: [],
    emergencyName: 'Drs. Agus Maharani (Ayah)',
    emergencyPhone: '0812-2501-8834',
    bpjs: '0003120984451',
    address: 'Mess Staf HSE Putri Blok D-02, Kantor Lapangan PT. DMT',
    education: {
      level: 'S1 / D4 (Sarjana)',
      school: 'Universitas Diponegoro',
      major: 'Kesehatan Masyarakat (Peminatan K3)',
      year: '2024',
    },
    role: 'HSE Officer / Safety Inspector',
    department: 'HSE / K3 Konstruksi',
    zone: 'EARTHWORK',
    employmentStatus: 'PKWT (Kontrak Proyek)',
    joinDate: '2025-09-01',
    supervisor: 'Ir. Hendra Kusuma, M.T.',
    docs: {
      nik: '3374065806010004',
      kk: '3374061409980001',
      npwp: '94.331.209.4-517.000',
      kitasNo: '',
      kitasExp: '',
      ktpUploaded: true,
      kkUploaded: true,
      ktpFileName: 'eKTP_Dina.jpg',
      kkFileName: 'KK_Dina.jpg',
      ktpFileData: '',
      kkFileData: '',
    },
    photo: buildEmployeeAvatarSvg('DM', '#4F46E5'),
    certifications: [
      {
        name: 'Ahli K3 Umum (AK3U) Kemnaker RI',
        number: 'KEP.9412/NAKER-BINWASK3/2024',
        issuer: 'Kemnaker RI',
        expiry: '2027-10-22',
        status: 'ACTIVE',
      },
      {
        name: 'Petugas P3K di Tempat Kerja',
        number: 'P3K-2025-1108',
        issuer: 'Kemnaker RI',
        expiry: '2028-03-14',
        status: 'ACTIVE',
      },
    ],
  },
];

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

export function buildInitialAparItems(): AparRecord[] {
  const today = getTodayIsoDate();
  return [
    {
      code: 'APAR-PLT-02',
      zone: 'PLANT',
      location: 'Area Genset Utama & Panel Listrik Batching Plant',
      type: 'CO2',
      capacity: '5 kg',
      expiryDate: addDaysIso(today, -14),
      nextMaintenanceDate: addDaysIso(today, -2),
      lastCheckedDate: addDaysIso(today, -32),
      inspector: 'Dina Maharani, S.K.M.',
      checklist: {
        pressureOk: false,
        pinSealOk: true,
        hoseNozzleOk: true,
        bodyCylinderOk: true,
        accessClearOk: true,
        powderNotClumpedOk: true,
      },
      notes: 'Masa berlaku tabung CO2 telah habis. Segera kirim ke vendor untuk hydrotest & isi ulang.',
    },
    {
      code: 'APAR-BRG-01',
      zone: 'BRIDGE',
      location: 'Area Pengelasan Girder & Fabrikasi Besi STA 15+800',
      type: 'Dry Chemical Powder',
      capacity: '9 kg',
      expiryDate: addDaysIso(today, 12),
      nextMaintenanceDate: addDaysIso(today, 5),
      lastCheckedDate: addDaysIso(today, -25),
      inspector: 'Dina Maharani, S.K.M.',
      checklist: {
        pressureOk: true,
        pinSealOk: true,
        hoseNozzleOk: true,
        bodyCylinderOk: true,
        accessClearOk: true,
        powderNotClumpedOk: true,
      },
      notes: 'Mendekati kadaluarsa media powder. Jadwalkan penggantian unit cadangan sebelum refill.',
    },
    {
      code: 'APAR-EW-02',
      zone: 'EARTHWORK',
      location: 'Gudang Solar & Area Refueling Alat Berat STA 12+900',
      type: 'Foam AFFF',
      capacity: '9 L',
      expiryDate: addDaysIso(today, 145),
      nextMaintenanceDate: addDaysIso(today, 3),
      lastCheckedDate: addDaysIso(today, -27),
      inspector: 'Ir. Hendra Kusuma, M.T.',
      checklist: {
        pressureOk: false,
        pinSealOk: true,
        hoseNozzleOk: true,
        bodyCylinderOk: true,
        accessClearOk: true,
        powderNotClumpedOk: true,
      },
      notes: 'Jarum manometer turun mendekati batas bawah zona hijau. Perlu pengecekan tekanan & isi nitrogen.',
    },
    {
      code: 'APAR-EW-01',
      zone: 'EARTHWORK',
      location: 'Kantor Lapangan & Pos Security Utama STA 12+400',
      type: 'Dry Chemical Powder',
      capacity: '6 kg',
      expiryDate: addDaysIso(today, 220),
      nextMaintenanceDate: addDaysIso(today, 19),
      lastCheckedDate: addDaysIso(today, -11),
      inspector: 'Dina Maharani, S.K.M.',
      checklist: {
        pressureOk: true,
        pinSealOk: true,
        hoseNozzleOk: true,
        bodyCylinderOk: true,
        accessClearOk: true,
        powderNotClumpedOk: true,
      },
      notes: 'Kondisi prima, rambu segitiga APAR terpasang rapi di dinding masuk pos.',
    },
    {
      code: 'APAR-BRG-02',
      zone: 'BRIDGE',
      location: 'Dek Kerja Pier Head & Pos Lifting Crane STA 15+800',
      type: 'Dry Chemical Powder',
      capacity: '6 kg',
      expiryDate: addDaysIso(today, 295),
      nextMaintenanceDate: addDaysIso(today, 24),
      lastCheckedDate: addDaysIso(today, -6),
      inspector: 'Bambang Sutrisno',
      checklist: {
        pressureOk: true,
        pinSealOk: true,
        hoseNozzleOk: true,
        bodyCylinderOk: true,
        accessClearOk: true,
        powderNotClumpedOk: true,
      },
      notes: 'Diletakkan dalam box pelindung cuaca dekat area kerja panas.',
    },
    {
      code: 'APAR-PLT-01',
      zone: 'PLANT',
      location: 'Ruang Kontrol Batching Plant & Workshop Mekanik',
      type: 'Clean Agent',
      capacity: '4,5 kg',
      expiryDate: addDaysIso(today, 340),
      nextMaintenanceDate: addDaysIso(today, 27),
      lastCheckedDate: addDaysIso(today, -3),
      inspector: 'Ir. Hendra Kusuma, M.T.',
      checklist: {
        pressureOk: true,
        pinSealOk: true,
        hoseNozzleOk: true,
        bodyCylinderOk: true,
        accessClearOk: true,
        powderNotClumpedOk: true,
      },
      notes: 'Aman untuk panel kontrol elektronik. Seluruh poin inspeksi bulanan terpenuhi.',
    },
  ];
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

export function buildInitialK3Documents(): K3DocumentRecord[] {
  const today = getTodayIsoDate();
  return [
    {
      docNumber: 'PTW-DMT-014',
      category: 'PTW',
      title: 'Izin Kerja Ketinggian & Kerja Panas (Pengelasan) Pier Head',
      zone: 'BRIDGE',
      workLocation: 'Pier Head P14 – STA 15+800 Jembatan Utama',
      revision: 'Rev. 01',
      issueDate: addDaysIso(today, -3),
      validUntil: addDaysIso(today, 4),
      preparedBy: 'Dina Maharani, S.K.M.',
      approvedBy: 'Ir. Hendra Kusuma, M.T.',
      status: 'ACTIVE',
      summary:
        'Izin kerja wajib untuk pekerjaan pemasangan bekisting tepi dan pengelasan sambungan rebar pada elevasi +14m. Wajib didampingi fire watcher dan pengawas K3.',
      keyControls: [
        'Full body harness double lanyard terpasang ke horizontal lifeline baja tersertifikasi',
        'APAR 9 kg Dry Chemical Powder & selimut tahan api (fire blanket) siaga di dek kerja',
        'Area bawah pier head dibarikade radius 10 meter dengan rambu bahaya benda jatuh',
        'Pemeriksaan kecepatan angin (< 35 km/jam) dan kesehatan pekerja (tensi darah) sebelum naik',
      ],
      fileName: '',
      fileData: '',
    },
    {
      docNumber: 'PTW-DMT-015',
      category: 'PTW',
      title: 'Izin Kerja Galian Dalam (> 2 Meter) Box Culvert & Shoring',
      zone: 'EARTHWORK',
      workLocation: 'Box Culvert STA 14+200 Sisi Timur',
      revision: 'Rev. 00',
      issueDate: today,
      validUntil: addDaysIso(today, 7),
      preparedBy: 'Pelaksana Drainase & Struktur',
      approvedBy: 'Menunggu Pengesahan HSE PM',
      status: 'REVIEW',
      summary:
        'Pengajuan izin kerja galian sedalam 3,4 meter untuk pondasi box culvert. Menunggu verifikasi akhir pemasangan turap penahan tanah (sheet pile/shoring) dan pompa dewatering.',
      keyControls: [
        'Penempatan material galian minimal 1,5 meter dari bibir lereng untuk mencegah longsor',
        'Tangga akses besi dengan pegangan tangan dipasang setiap jarak maksimum 7 meter',
        'Pengecekan stabilitas dinding galian setiap pagi dan setelah hujan turun',
        'Jalur alat berat excavator diberi pembatas jarak aman dan dipandu signalman',
      ],
      fileName: '',
      fileData: '',
    },
    {
      docNumber: 'JSA-DMT-001',
      category: 'JSA',
      title: 'Job Safety Analysis (JSA) Erection PC-I Girder Menggunakan Crawler Crane 50T',
      zone: 'BRIDGE',
      workLocation: 'Bentang Abutment A1 – Pier P14 STA 15+800',
      revision: 'Rev. 02',
      issueDate: addDaysIso(today, -18),
      validUntil: addDaysIso(today, 75),
      preparedBy: 'Kenji Takahashi, B.Eng.',
      approvedBy: 'Ir. Hendra Kusuma, M.T.',
      status: 'ACTIVE',
      summary:
        'Analisis keselamatan langkah demi langkah untuk pengangkatan dan pemasangan balok girder pracetak, meliputi persiapan dudukan crane, rigging, pengangkatan, hingga penguncian bracing.',
      keyControls: [
        'Validasi sertifikat SILO Crawler Crane dan SIO Operator Kelas II & Rigger masih aktif',
        'Uji kepadatan tanah dudukan outrigger/track crane menggunakan plat baja 25mm',
        'Penggunaan 2 tali pemandu (tag line) dan komunikasi radio HT saluran khusus lifting',
        'Zona steril swing radius dilarang dilalui pekerja maupun kendaraan selama beban menggantung',
        'Pemasangan temporary bracing langsung setelah girder duduk sempurna di elastomeric bearing',
      ],
      fileName: '',
      fileData: '',
    },
    {
      docNumber: 'JSA-DMT-002',
      category: 'JSA',
      title: 'Job Safety Analysis (JSA) Pekerjaan Cut & Fill serta Hauling Dump Truck',
      zone: 'EARTHWORK',
      workLocation: 'Ruas Timbunan Utama STA 12+400 – STA 13+900',
      revision: 'Rev. 01',
      issueDate: addDaysIso(today, -25),
      validUntil: addDaysIso(today, 90),
      preparedBy: 'Dina Maharani, S.K.M.',
      approvedBy: 'Ir. Hendra Kusuma, M.T.',
      status: 'ACTIVE',
      summary:
        'Identifikasi bahaya tabrakan alat berat, debu pekat, dan bahaya blind spot pada aktivitas pemindahan tanah massal menggunakan excavator, bulldozer, vibro roller, dan dump truck.',
      keyControls: [
        'Batas kecepatan maksimum 20 km/jam di jalur hauling dengan rambu jelas dan flagman aktif',
        'Alarm mundur (reverse alarm), lampu rotary, dan klakson wajib berfungsi pada seluruh unit',
        'Penyiraman berkala water tank truck 3x sehari untuk menjaga jarak pandang bebas debu',
        'Pekerja pejalan kaki wajib mengenakan rompi high-visibility dan memakai jalur pedestrian terpisah',
      ],
      fileName: '',
      fileData: '',
    },
    {
      docNumber: 'CHK-DMT-008',
      category: 'CHECKLIST',
      title: 'Checklist P2H Harian Alat Berat (Excavator, Vibro Roller & Crane)',
      zone: 'PLANT',
      workLocation: 'Workshop Alat Berat & Area Parkir Plant',
      revision: 'Rev. 03',
      issueDate: addDaysIso(today, -10),
      validUntil: addDaysIso(today, 21),
      preparedBy: 'Bambang Sutrisno',
      approvedBy: 'Koordinator Alat Berat',
      status: 'ACTIVE',
      summary:
        'Formulir pemeriksaan dan perawatan harian (P2H) yang wajib diisi operator sebelum mesin dinyalakan setiap awal shift pagi maupun malam.',
      keyControls: [
        'Level oli mesin, oli hidrolik, air radiator, dan kebocoran selang diperiksa sebelum operasi',
        'Sistem rem, kemudi, sabuk pengaman (seatbelt), dan kaca spion bebas retak & bersih',
        'APAR kabin, kotak P3K mini, ganjal roda (wheel chock), dan alarm mundur tersedia baik',
        'Tanda tangan verifikasi pengawas peralatan sebelum kunci unit diserahkan ke operator',
      ],
      fileName: '',
      fileData: '',
    },
    {
      docNumber: 'CHK-DMT-009',
      category: 'CHECKLIST',
      title: 'Checklist Inspeksi Panel Listrik, ELCB & Grounding Batching Plant',
      zone: 'PLANT',
      workLocation: 'Area Batching Plant, Bar Bender & Genset Utama',
      revision: 'Rev. 01',
      issueDate: addDaysIso(today, -16),
      validUntil: addDaysIso(today, 12),
      preparedBy: 'Tim Mekanikal & Elektrikal',
      approvedBy: 'Ir. Hendra Kusuma, M.T.',
      status: 'ACTIVE',
      summary:
        'Pemeriksaan mingguan instalasi listrik sementara proyek untuk mencegah bahaya sengatan listrik dan korsleting akibat genangan air hujan.',
      keyControls: [
        'Seluruh panel distribusi dilengkapi ELCB 30mA yang diuji tombol tes (push-to-test) rutin',
        'Kabel daya menggunakan standar waterproof IP65 dan digantung pada tiang isolator kering',
        'Nilai tahanan pembumian (grounding) terukur < 5 Ohm dengan pintu panel terkunci rapat',
        'Diagram satu garis (single line diagram), stiker bahaya tegangan tinggi, dan LOTO tersedia',
      ],
      fileName: '',
      fileData: '',
    },
    {
      docNumber: 'HIRADC-DMT-001',
      category: 'HIRADC',
      title: 'Matriks HIRADC Induk Proyek Konstruksi Jalan Tol PT. DMT',
      zone: 'ALL',
      workLocation: 'Seluruh Ruas Proyek (STA 12+400 s/d STA 15+800 & Plant)',
      revision: 'Rev. 04',
      issueDate: addDaysIso(today, -45),
      validUntil: addDaysIso(today, 180),
      preparedBy: 'Ir. Hendra Kusuma, M.T.',
      approvedBy: 'Direktur Operasional PT. DMT',
      status: 'ACTIVE',
      summary:
        'Dokumen induk Identifikasi Bahaya, Penilaian Risiko, dan Penetapan Pengendalian (HIRADC) sesuai SMK3 PP No. 50/2012 dan ISO 45001:2018 untuk seluruh aktivitas proyek.',
      keyControls: [
        'Hirarki pengendalian risiko (Eliminasi, Substitusi, Rekayasa, Administrasi, APD) diterapkan',
        'Aktivitas risiko ekstrem (Lifting Girder, Galian >2m, Ketinggian) wajib PTW & JSA khusus',
        'Evaluasi ulang matriks HIRADC setiap 6 bulan atau segera setelah terjadi perubahan metode kerja',
      ],
      fileName: '',
      fileData: '',
    },
    {
      docNumber: 'SOP-DMT-004',
      category: 'SOP',
      title: 'SOP Manajemen Lalu Lintas Proyek (Traffic Management Plan) & Akses Warga',
      zone: 'EARTHWORK',
      workLocation: 'Persimpangan Akses Jalan Nasional & Jalur Hauling STA 12+400',
      revision: 'Rev. 02',
      issueDate: addDaysIso(today, -60),
      validUntil: addDaysIso(today, 240),
      preparedBy: 'Ir. Hendra Kusuma, M.T.',
      approvedBy: 'Project Manager PT. DMT',
      status: 'ACTIVE',
      summary:
        'Prosedur pengaturan keluar-masuk kendaraan proyek di persimpangan jalan umum, pencucian roda (washing bay), dan pengamanan pengguna jalan sekitar.',
      keyControls: [
        'Minimal 2 petugas flagman berseragam reflektif & bendera merah-hijau berjaga di titik keluar-masuk',
        'Pemasangan rambu peringatan mulai jarak 200m, 100m, dan 50m sebelum gerbang proyek',
        'Seluruh dump truck wajib melintasi bak cuci ban (washing bay) agar lumpur tidak mengotori jalan umum',
      ],
      fileName: '',
      fileData: '',
    },
    {
      docNumber: 'TBM-DMT-022',
      category: 'TBM',
      title: 'Rekap Daftar Hadir Toolbox Meeting (TBM) & Simulasi Tanggap Darurat (ERP)',
      zone: 'ALL',
      workLocation: 'Kantor Lapangan Utama & Titik Kumpul (Assembly Point) PT. DMT',
      revision: 'Rev. 01',
      issueDate: addDaysIso(today, -35),
      validUntil: addDaysIso(today, -5),
      preparedBy: 'Dina Maharani, S.K.M.',
      approvedBy: 'Ir. Hendra Kusuma, M.T.',
      status: 'EXPIRED',
      summary:
        'Dokumentasi pengarahan keselamatan harian (TBM), briefing induksi pekerja baru, serta evaluasi latihan evakuasi darurat bulanan yang perlu diperbarui untuk periode bulan berjalan.',
      keyControls: [
        'TBM dilaksanakan 10–15 menit setiap pagi sebelum mulai kerja mencakup topik bahaya harian',
        'Daftar nomor kontak darurat (RS rujukan, Damkar, Ambulans Proyek) terpampang di tiap pos',
        'Jadwalkan pembaruan dokumen rekap TBM & simulasi ERP untuk periode bulan berikutnya',
      ],
      fileName: '',
      fileData: '',
    },
  ];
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
