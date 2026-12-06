export type ZoneKey = 'ALL' | 'EARTHWORK' | 'BRIDGE' | 'PLANT';
export type PeriodMode = 'MONTHLY' | 'YEARLY';
export type SidebarModule = 'HOME' | 'OVERVIEW' | 'CAPA' | 'APAR' | 'DOCS' | 'EMPLOYEES';
export type CapaStatus = 'OPEN' | 'CLOSED';
export type CapaFilter = 'ALL' | 'OPEN' | 'CLOSED';
export type CertStatus = 'ACTIVE' | 'EXPIRING';
export type CertFilter = 'ALL' | 'ACTIVE' | 'EXPIRING';
export type AparType = 'Dry Chemical Powder' | 'CO2' | 'Foam AFFF' | 'Clean Agent';
export type AparStatus = 'READY' | 'MAINTENANCE' | 'EXPIRED';
export type AparFilter = 'ALL' | 'ATTENTION' | 'EXPIRED' | 'READY';
// Jenis dokumen K3 diisi bebas oleh pengguna (teks manual). Enam jenis lama
// (JSA, PTW, Checklist, HIRADC, SOP, TBM) hanya dipakai sebagai saran di
// datalist form, bukan lagi daftar yang mengunci pilihan.
export type K3DocCategory = string;
export type K3DocStatus = 'ACTIVE' | 'REVIEW' | 'EXPIRED';
export type K3DocCategoryFilter = 'ALL' | string;
export type K3DocStatusFilter = 'ALL' | K3DocStatus;
export type CloudSyncState = 'idle' | 'syncing' | 'connected' | 'error';

/** Dua jenis dokumen K3: template kosong dan arsip yang sudah terisi/digunakan. */
export type K3DocKind = 'TEMPLATE' | 'ARCHIVE';

export interface K3DocumentRecord {
  /** Id internal (dipakai sebagai id dokumen Firestore). Tidak ditampilkan ke pengguna. */
  docNumber: string;
  kind: K3DocKind;
  category: K3DocCategory;
  title: string;
  zone: ZoneKey;
  /** Deskripsi singkat. Untuk arsip: berisi untuk apa dokumen ini dan pekerjaan apa yang menggunakannya. */
  description: string;
  fileName: string;
  fileData: string;
  // --- Field lama (dokumen sebelum penyederhanaan). Tidak lagi ditampilkan
  // atau diminta di form/detail, tapi dipertahankan agar data lama tetap
  // terbaca dan tidak hilang dari Firestore. ---
  workLocation?: string;
  revision?: string;
  issueDate?: string;
  validUntil?: string;
  preparedBy?: string;
  approvedBy?: string;
  status?: K3DocStatus;
  summary?: string;
  keyControls?: string[];
}

export interface AparChecklist {
  pressureOk: boolean;
  pinSealOk: boolean;
  hoseNozzleOk: boolean;
  bodyCylinderOk: boolean;
  accessClearOk: boolean;
  powderNotClumpedOk: boolean;
}

export interface AparRecord {
  code: string;
  zone: Exclude<ZoneKey, 'ALL'>;
  location: string;
  type: AparType;
  capacity: string;
  expiryDate: string;
  nextMaintenanceDate: string;
  lastCheckedDate: string;
  inspector: string;
  checklist: AparChecklist;
  notes: string;
  /** Foto unit APAR (data URL JPEG terkompresi). Opsional — unit lama tidak punya. */
  photo?: string | null;
}

/** Kategori bahaya yang bisa dikelola pengguna (disimpan di Firestore settings). */
export interface HazardCategory {
  id: string;
  label: string;
  color: string;
}

export interface HazardSlice {
  id: string;
  label: string;
  color: string;
  count: number;
  percent: number;
}

/**
 * Satu catatan man-hours bulanan per zona. Disimpan di
 * users/{uid}/manhours/{zone}_{period}, mis. EARTHWORK_2026-11.
 * `recordable` = jumlah kecelakaan recordable, `lti` = lost-time injury.
 */
export interface ManHoursRecord {
  id: string;
  zone: Exclude<ZoneKey, 'ALL'>;
  period: string;
  manhours: number;
  recordable: number;
  lti: number;
  note: string;
}

export interface TrendSeries {
  labels: string[];
  uc: number[];
  ua: number[];
  nm: number[];
  /** Kecelakaan Kerja */
  kk: number[];
}

export interface ManHoursSummary {
  manhours: number | null;
  recordable: number;
  lti: number;
  trir: number | null;
  ltifr: number | null;
  hasData: boolean;
}

export interface SioCompliance {
  rate: number | null;
  withCerts: number;
  compliant: number;
}

/** Semua angka beranda/grafik, dihitung dari data nyata yang sudah difilter. */
export interface RealDashboardStats {
  trend: TrendSeries;
  manhours: ManHoursSummary;
  compliance: SioCompliance;
  hazardSlices: HazardSlice[];
  totalFindings: number;
}

export interface CapaItem {
  id: string;
  date: string;
  zone: Exclude<ZoneKey, 'ALL'>;
  zoneLabel?: string;
  type: 'Unsafe Condition' | 'Unsafe Act' | 'Near Miss' | string;
  hazard: string;
  desc: string;
  action: string;
  pic: string;
  status: CapaStatus;
  beforePhoto: string | null;
  afterPhoto: string | null;
}

export interface EmployeeChild {
  name: string;
  birthDate: string;
  gender: 'Laki-laki' | 'Perempuan' | string;
}

export interface EmployeeEducation {
  level: string;
  school: string;
  major: string;
  year: string;
}

export interface EmployeeDocs {
  nik: string;
  kk: string;
  npwp: string;
  kitasNo: string;
  kitasExp: string;
  ktpUploaded: boolean;
  kkUploaded: boolean;
  ktpFileName: string;
  kkFileName: string;
  ktpFileData: string;
  kkFileData: string;
}

export interface EmployeeCertification {
  name: string;
  number: string;
  issuer: string;
  expiry: string;
  status: CertStatus;
}

export interface EmployeeRecord {
  nrp: string;
  fullName: string;
  birthPlace: string;
  birthDate: string;
  gender: string;
  phone: string;
  email: string;
  nationality: 'WNI' | 'WNA' | string;
  bloodType: string;
  religion: string;
  maritalStatus: string;
  spouseName: string;
  children: EmployeeChild[];
  emergencyName: string;
  emergencyPhone: string;
  bpjs: string;
  address: string;
  education: EmployeeEducation;
  role: string;
  department: string;
  zone: ZoneKey;
  employmentStatus: string;
  joinDate: string;
  supervisor: string;
  docs: EmployeeDocs;
  photo: string;
  certifications: EmployeeCertification[];
}

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'info' | 'error';
}
