export type ZoneKey = 'ALL' | 'EARTHWORK' | 'BRIDGE' | 'PLANT';
export type PeriodBucket = 'FULL' | 'M1_2' | 'M3_4';
export type PeriodMode = 'MONTHLY' | 'YEARLY';
export type SidebarModule = 'HOME' | 'OVERVIEW' | 'CAPA' | 'APAR' | 'DOCS' | 'EMPLOYEES';
export type CapaStatus = 'OPEN' | 'CLOSED';
export type CapaFilter = 'ALL' | 'OPEN' | 'CLOSED';
export type CertStatus = 'ACTIVE' | 'EXPIRING';
export type CertFilter = 'ALL' | 'ACTIVE' | 'EXPIRING';
export type AparType = 'Dry Chemical Powder' | 'CO2' | 'Foam AFFF' | 'Clean Agent';
export type AparStatus = 'READY' | 'MAINTENANCE' | 'EXPIRED';
export type AparFilter = 'ALL' | 'ATTENTION' | 'EXPIRED' | 'READY';
export type K3DocCategory = 'JSA' | 'PTW' | 'CHECKLIST' | 'HIRADC' | 'SOP' | 'TBM';
export type K3DocStatus = 'ACTIVE' | 'REVIEW' | 'EXPIRED';
export type K3DocCategoryFilter = 'ALL' | K3DocCategory;
export type K3DocStatusFilter = 'ALL' | K3DocStatus;
export type CloudSyncState = 'idle' | 'syncing' | 'connected' | 'error';

export interface K3DocumentRecord {
  docNumber: string;
  category: K3DocCategory;
  title: string;
  zone: ZoneKey;
  workLocation: string;
  revision: string;
  issueDate: string;
  validUntil: string;
  preparedBy: string;
  approvedBy: string;
  status: K3DocStatus;
  summary: string;
  keyControls: string[];
  fileName: string;
  fileData: string;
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
}

export interface ZoneStatsEntry {
  manhours: number;
  trir: number;
  ltifr: number;
  compliance: number;
  months: string[];
  tbm: number[];
  uc: number[];
  ua: number[];
  nm: number[];
  hazards: number[];
}

export type BaseStatsMap = Record<ZoneKey, Record<PeriodBucket, ZoneStatsEntry>>;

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

export interface AdminSession {
  name: string;
  role: string;
  loginAt: string;
}

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'info' | 'error';
}
