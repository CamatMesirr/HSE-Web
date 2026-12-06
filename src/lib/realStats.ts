import type {
  CapaItem,
  EmployeeRecord,
  ManHoursRecord,
  ManHoursSummary,
  PeriodMode,
  SioCompliance,
  TrendSeries,
  ZoneKey,
} from '../types/hse';

const ID_MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  mei: 4,
  may: 4,
  jun: 5,
  jul: 6,
  agu: 7,
  aug: 7,
  sep: 8,
  okt: 9,
  oct: 9,
  nov: 10,
  des: 11,
  dec: 11,
};

export interface ParsedCapaDate {
  year: number | null;
  month: number | null;
  day: number | null;
}

/**
 * Urai tanggal temuan CAPA.
 * - Format baru (disimpan ReportModal): ISO `YYYY-MM-DD` — persis.
 * - Format lama: `14 Okt` / `03 Nov 2026` — bulan & hari terbaca, tahun
 *   kosong bila tidak tertulis. Tahun kosong dianggap tahun proyek berjalan
 *   saat memfilter (lihat capaMatchesPeriod), bukan angka karangan.
 */
export function parseCapaDate(dateStr: string): ParsedCapaDate {
  const empty: ParsedCapaDate = { year: null, month: null, day: null };
  const cleaned = (dateStr || '').trim();
  if (!cleaned) return empty;

  const iso = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    return {
      year: Number.parseInt(iso[1], 10),
      month: Number.parseInt(iso[2], 10) - 1,
      day: Number.parseInt(iso[3], 10),
    };
  }

  const text = cleaned.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s*(\d{4})?/);
  if (text) {
    const month = ID_MONTHS[text[2].toLowerCase().slice(0, 3)];
    if (month === undefined) return empty;
    return {
      year: text[3] ? Number.parseInt(text[3], 10) : null,
      month,
      day: Number.parseInt(text[1], 10),
    };
  }

  return empty;
}

/**
 * Apakah temuan masuk periode aktif? Temuan tanpa tanggal yang bisa diurai
 * (mis. tertulis "Hari ini") dianggap temuan terbaru dan ikut periode aktif,
 * supaya tidak ada data yang hilang diam-diam dari beranda.
 */
export function capaMatchesPeriod(
  item: CapaItem,
  periodMode: PeriodMode,
  period: string,
  year: string
): boolean {
  const parsed = parseCapaDate(item.date);
  if (parsed.month === null) return true;

  const periodYear = Number.parseInt(period.slice(0, 4), 10);
  const periodMonth = Number.parseInt(period.slice(5, 7), 10) - 1;
  const selectedYear = Number.parseInt(year, 10);

  if (periodMode === 'YEARLY') {
    return parsed.year === null || parsed.year === selectedYear;
  }
  const monthMatches = parsed.month === periodMonth;
  const yearMatches = parsed.year === null || parsed.year === periodYear;
  return monthMatches && yearMatches;
}

export function filterCapaByZoneAndPeriod(
  items: CapaItem[],
  zone: ZoneKey,
  periodMode: PeriodMode,
  period: string,
  year: string
): CapaItem[] {
  return items.filter(
    (item) =>
      (zone === 'ALL' || item.zone === zone) &&
      capaMatchesPeriod(item, periodMode, period, year)
  );
}

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function countByType(items: CapaItem[]): { uc: number; ua: number; nm: number; kk: number } {
  let uc = 0;
  let ua = 0;
  let nm = 0;
  let kk = 0;
  for (const item of items) {
    if (item.type === 'Unsafe Condition') uc += 1;
    else if (item.type === 'Unsafe Act') ua += 1;
    else if (item.type === 'Near Miss') nm += 1;
    else if (item.type === 'Kecelakaan Kerja') kk += 1;
  }
  return { uc, ua, nm, kk };
}

/**
 * Deret tren HANYA temuan lapangan (Unsafe Condition, Unsafe Act, Near Miss,
 * Kecelakaan Kerja) dari data CAPA nyata. Bulanan: 4 ember minggu dalam bulan
 * aktif. Tahunan: 12 ember bulan dalam tahun aktif.
 */
export function buildTrendSeries(items: CapaItem[], periodMode: PeriodMode): TrendSeries {
  if (periodMode === 'YEARLY') {
    const labels = MONTH_SHORT;
    const uc = new Array<number>(12).fill(0);
    const ua = new Array<number>(12).fill(0);
    const nm = new Array<number>(12).fill(0);
    const kk = new Array<number>(12).fill(0);
    for (const item of items) {
      const parsed = parseCapaDate(item.date);
      const monthIdx = parsed.month ?? new Date().getMonth();
      if (item.type === 'Unsafe Condition') uc[monthIdx] += 1;
      else if (item.type === 'Unsafe Act') ua[monthIdx] += 1;
      else if (item.type === 'Near Miss') nm[monthIdx] += 1;
      else if (item.type === 'Kecelakaan Kerja') kk[monthIdx] += 1;
    }
    return { labels, uc, ua, nm, kk };
  }

  const labels = ['Minggu 1 (1–7)', 'Minggu 2 (8–14)', 'Minggu 3 (15–21)', 'Minggu 4 (22–akhir)'];
  const buckets: CapaItem[][] = [[], [], [], []];
  for (const item of items) {
    const parsed = parseCapaDate(item.date);
    const day = parsed.day ?? new Date().getDate();
    const bucketIdx = day <= 7 ? 0 : day <= 14 ? 1 : day <= 21 ? 2 : 3;
    buckets[bucketIdx].push(item);
  }
  const counted = buckets.map(countByType);
  return {
    labels,
    uc: counted.map((c) => c.uc),
    ua: counted.map((c) => c.ua),
    nm: counted.map((c) => c.nm),
    kk: counted.map((c) => c.kk),
  };
}

/**
 * Ringkas man-hours dari catatan bulanan nyata. Bila belum ada catatan untuk
 * zona + periode aktif, manhours/TRIR/LTIFR null — ditampilkan kosong,
 * bukan nol karangan. TRIR = recordable × 200.000 / man-hours,
 * LTIFR = LTI × 1.000.000 / man-hours.
 */
export function summarizeManHours(
  records: ManHoursRecord[],
  zone: ZoneKey,
  periodMode: PeriodMode,
  period: string,
  year: string
): ManHoursSummary {
  const matching = records.filter((record) => {
    const zoneMatches = zone === 'ALL' || record.zone === zone;
    if (!zoneMatches) return false;
    if (periodMode === 'YEARLY') return record.period.startsWith(`${year}-`);
    return record.period === period;
  });

  if (matching.length === 0) {
    return { manhours: null, recordable: 0, lti: 0, trir: null, ltifr: null, hasData: false };
  }

  let manhours = 0;
  let recordable = 0;
  let lti = 0;
  for (const record of matching) {
    manhours += record.manhours;
    recordable += record.recordable;
    lti += record.lti;
  }
  return {
    manhours,
    recordable,
    lti,
    trir: manhours > 0 ? (recordable * 200000) / manhours : null,
    ltifr: manhours > 0 ? (lti * 1000000) / manhours : null,
    hasData: true,
  };
}

/**
 * Kepatuhan SIO dari data karyawan nyata: personel yang punya minimal satu
 * sertifikat dan tidak ada satu pun yang berstatus EXPIRING. Null bila belum
 * ada personel bersertifikat di zona aktif.
 */
export function computeSioCompliance(
  employees: EmployeeRecord[],
  zone: ZoneKey
): SioCompliance {
  const inZone = employees.filter(
    (emp) => zone === 'ALL' || emp.zone === 'ALL' || emp.zone === zone
  );
  let withCerts = 0;
  let compliant = 0;
  for (const emp of inZone) {
    const certs = emp.certifications || [];
    if (certs.length === 0) continue;
    withCerts += 1;
    if (!certs.some((cert) => cert.status === 'EXPIRING')) compliant += 1;
  }
  return {
    rate: withCerts > 0 ? (compliant / withCerts) * 100 : null,
    withCerts,
    compliant,
  };
}
