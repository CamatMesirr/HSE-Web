import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  AparChecklist,
  AparRecord,
  CapaItem,
  EmployeeRecord,
  HazardCategory,
  K3DocumentRecord,
  ManHoursRecord,
} from '../types/hse';
import { db, handleFirestoreError, OperationType } from './firebase';

/**
 * SHARED PROJECT WORKSPACE (data bersama proyek).
 *
 * Semua data HSE kini tinggal di SATU ruang kerja proyek, bukan lagi di
 * ruang kerja per akun:
 *   users/project-dmt/capa, apar, employees, k3docs, manhours, settings
 *
 * - Setiap akun HSE yang login membaca & menulis ruang kerja yang sama,
 *   jadi akun lain langsung melihat data yang diunggah metamuse1.
 * - `ownerId` semua record baru adalah SHARED_WORKSPACE_ID.
 * - Data lama metamuse1 TIDAK otomatis pindah: jalankan
 *   scripts/migrate-to-shared-workspace.mjs (lihat docs/SHARED_WORKSPACE.md)
 *   untuk menyalin users/<uid-metamuse1>/... ke users/project-dmt/...
 *   SEBELUM branch ini di-merge, supaya tampilan bersama tidak kosong.
 * - UID metamuse1 TIDAK ditulis di kode (tidak diketahui dari kode saja);
 *   migrasi memakai uid itu sebagai argumen, bukan sebagai konstanta.
 */
export const SHARED_WORKSPACE_ID = 'project-dmt';

// Blueprint-synchronized volumetric limits
export const BLUEPRINT_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  MAX_ID: 128,
  MAX_CAPA_ID: 32,
  MAX_APAR_CODE: 32,
  MAX_K3DOC_NUMBER: 40,
  MAX_NRP: 40,
  MAX_PHOTO_CHARS: 180000,
  MAX_CAPA_PHOTO_CHARS: 200000,
  MAX_DOC_DATA_CHARS: 350000,
  MAX_K3DOC_FILE_DATA_CHARS: 700000,
  MAX_CHILDREN: 10,
  MAX_CERTS: 15,
  MAX_K3DOC_CONTROLS: 10,
  MAX_HAZARD_CATEGORIES: 20,
  MAX_HAZARD_LABEL: 80,
  MAX_MANHOURS: 100000000,
  MAX_MANHOURS_NOTE: 200,
};

function clamp(val: string | null | undefined, max: number): string {
  if (!val) return '';
  return String(val).trim().slice(0, max);
}

export function sanitizeDocId(raw: string, fallbackPrefix: string, maxLen = 40): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, maxLen);
  if (cleaned && BLUEPRINT_LIMITS.ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now().toString(36)}`.slice(0, maxLen);
}

function buildCapaPayload(ownerId: string, item: CapaItem, includeCreatedAt: boolean) {
  const safeId = sanitizeDocId(item.id, 'DMT-HSE', BLUEPRINT_LIMITS.MAX_CAPA_ID);
  const safeZone: CapaItem['zone'] =
    item.zone === 'BRIDGE' || item.zone === 'PLANT' ? item.zone : 'EARTHWORK';
  const safeType =
    item.type === 'Unsafe Act' || item.type === 'Near Miss' ? item.type : 'Unsafe Condition';
  const safeStatus: CapaItem['status'] = item.status === 'CLOSED' ? 'CLOSED' : 'OPEN';

  const base = {
    ownerId,
    id: safeId,
    date: clamp(item.date, 32) || 'Hari ini',
    zone: safeZone,
    zoneLabel: clamp(item.zoneLabel || '', 140),
    type: safeType,
    hazard: clamp(item.hazard, 120) || 'Umum',
    desc: clamp(item.desc, 600) || '-',
    action: clamp(item.action, 600) || '-',
    pic: clamp(item.pic, 120) || 'Tim HSE',
    status: safeStatus,
    beforePhoto: clamp(item.beforePhoto || '', BLUEPRINT_LIMITS.MAX_CAPA_PHOTO_CHARS),
    afterPhoto: clamp(item.afterPhoto || '', BLUEPRINT_LIMITS.MAX_CAPA_PHOTO_CHARS),
    updatedAt: serverTimestamp(),
  };

  return includeCreatedAt ? { ...base, createdAt: serverTimestamp() } : base;
}

function buildEmployeePayload(ownerId: string, emp: EmployeeRecord, includeCreatedAt: boolean) {
  const safeNrp = sanitizeDocId(emp.nrp, 'DMT-2026', BLUEPRINT_LIMITS.MAX_NRP);
  const safeNationality = emp.nationality === 'WNA' ? 'WNA' : 'WNI';
  const safeZone =
    emp.zone === 'EARTHWORK' || emp.zone === 'BRIDGE' || emp.zone === 'PLANT' ? emp.zone : 'ALL';

  const safeChildren = (emp.children || []).slice(0, BLUEPRINT_LIMITS.MAX_CHILDREN).map((c) => ({
    name: clamp(c.name, 120),
    birthDate: clamp(c.birthDate, 20),
    gender: clamp(c.gender, 20) || 'Laki-laki',
  }));

  const safeCerts = (emp.certifications || []).slice(0, BLUEPRINT_LIMITS.MAX_CERTS).map((c) => ({
    name: clamp(c.name, 160),
    number: clamp(c.number, 80) || '-',
    issuer: clamp(c.issuer, 100) || 'Kemnaker / BNSP',
    expiry: clamp(c.expiry, 20),
    status: c.status === 'EXPIRING' ? 'EXPIRING' : 'ACTIVE',
  }));

  const base = {
    ownerId,
    nrp: safeNrp,
    fullName: clamp(emp.fullName, 140) || 'Karyawan',
    birthPlace: clamp(emp.birthPlace, 80),
    birthDate: clamp(emp.birthDate, 20),
    gender: clamp(emp.gender, 20) || 'Laki-laki',
    phone: clamp(emp.phone, 40),
    email: clamp(emp.email, 160),
    nationality: safeNationality,
    bloodType: clamp(emp.bloodType, 8) || 'O+',
    religion: clamp(emp.religion, 32) || 'Islam',
    maritalStatus: clamp(emp.maritalStatus, 40),
    spouseName: clamp(emp.spouseName, 120),
    children: safeChildren,
    emergencyName: clamp(emp.emergencyName, 120),
    emergencyPhone: clamp(emp.emergencyPhone, 40),
    bpjs: clamp(emp.bpjs, 40),
    address: clamp(emp.address, 260),
    education: {
      level: clamp(emp.education?.level, 60),
      school: clamp(emp.education?.school, 140),
      major: clamp(emp.education?.major, 140),
      year: clamp(emp.education?.year, 10),
    },
    role: clamp(emp.role, 120) || 'Staff Proyek',
    department: clamp(emp.department, 120),
    zone: safeZone,
    employmentStatus: clamp(emp.employmentStatus, 60),
    joinDate: clamp(emp.joinDate, 20),
    supervisor: clamp(emp.supervisor, 120),
    docs: {
      nik: clamp(emp.docs?.nik, 32) || '-',
      kk: clamp(emp.docs?.kk, 32) || '-',
      npwp: clamp(emp.docs?.npwp, 32),
      kitasNo: clamp(emp.docs?.kitasNo, 40),
      kitasExp: clamp(emp.docs?.kitasExp, 20),
      ktpUploaded: Boolean(emp.docs?.ktpUploaded),
      kkUploaded: Boolean(emp.docs?.kkUploaded),
      ktpFileName: clamp(emp.docs?.ktpFileName, 140),
      kkFileName: clamp(emp.docs?.kkFileName, 140),
      ktpFileData: clamp(emp.docs?.ktpFileData, BLUEPRINT_LIMITS.MAX_DOC_DATA_CHARS),
      kkFileData: clamp(emp.docs?.kkFileData, BLUEPRINT_LIMITS.MAX_DOC_DATA_CHARS),
    },
    photo: clamp(emp.photo, BLUEPRINT_LIMITS.MAX_PHOTO_CHARS),
    certifications: safeCerts,
    updatedAt: serverTimestamp(),
  };

  return includeCreatedAt ? { ...base, createdAt: serverTimestamp() } : base;
}

function sanitizeAparChecklist(c?: Partial<AparChecklist>): AparChecklist {
  return {
    pressureOk: Boolean(c?.pressureOk),
    pinSealOk: Boolean(c?.pinSealOk),
    hoseNozzleOk: Boolean(c?.hoseNozzleOk),
    bodyCylinderOk: Boolean(c?.bodyCylinderOk),
    accessClearOk: Boolean(c?.accessClearOk),
    powderNotClumpedOk: Boolean(c?.powderNotClumpedOk),
  };
}

function buildAparPayload(ownerId: string, apar: AparRecord, includeCreatedAt: boolean) {
  const safeCode = sanitizeDocId(apar.code, 'APAR-DMT', BLUEPRINT_LIMITS.MAX_APAR_CODE);
  const safeZone: AparRecord['zone'] =
    apar.zone === 'BRIDGE' || apar.zone === 'PLANT' ? apar.zone : 'EARTHWORK';
  const safeType: AparRecord['type'] =
    apar.type === 'CO2' || apar.type === 'Foam AFFF' || apar.type === 'Clean Agent'
      ? apar.type
      : 'Dry Chemical Powder';

  const base = {
    ownerId,
    code: safeCode,
    zone: safeZone,
    location: clamp(apar.location, 140) || 'Lokasi Proyek PT. DMT',
    type: safeType,
    capacity: clamp(apar.capacity, 24) || '6 kg',
    expiryDate: clamp(apar.expiryDate, 20) || '2027-01-01',
    nextMaintenanceDate: clamp(apar.nextMaintenanceDate, 20) || '2027-01-01',
    lastCheckedDate: clamp(apar.lastCheckedDate, 20),
    inspector: clamp(apar.inspector, 120) || 'Tim HSE PT. DMT',
    checklist: sanitizeAparChecklist(apar.checklist),
    notes: clamp(apar.notes, 400),
    photo: typeof apar.photo === 'string' ? apar.photo : '',
    updatedAt: serverTimestamp(),
  };

  return includeCreatedAt ? { ...base, createdAt: serverTimestamp() } : base;
}

function buildK3DocumentPayload(
  ownerId: string,
  docItem: K3DocumentRecord,
  includeCreatedAt: boolean
) {
  const safeDocNumber = sanitizeDocId(
    docItem.docNumber,
    'K3-DMT',
    BLUEPRINT_LIMITS.MAX_K3DOC_NUMBER
  );
  // Jenis dokumen bebas diisi manual: simpan apa adanya (maks 50 karakter).
  const safeCategory: K3DocumentRecord['category'] =
    (docItem.category || '').trim().slice(0, 50) || 'Dokumen K3';
  const safeZone: K3DocumentRecord['zone'] =
    docItem.zone === 'EARTHWORK' || docItem.zone === 'BRIDGE' || docItem.zone === 'PLANT'
      ? docItem.zone
      : 'ALL';

  // Model baru yang simpel: jenis (template/arsip), kategori, judul,
  // deskripsi singkat, dan berkas. Field lama tidak lagi ditulis dokumen baru.
  const base = {
    ownerId,
    docNumber: safeDocNumber,
    kind: docItem.kind === 'TEMPLATE' ? 'TEMPLATE' : 'ARCHIVE',
    category: safeCategory,
    title: clamp(docItem.title, 160) || 'Dokumen K3 PT. DMT',
    zone: safeZone,
    description: clamp(docItem.description || docItem.summary || '', 600),
    fileName: clamp(docItem.fileName, 140),
    fileData: clamp(docItem.fileData, BLUEPRINT_LIMITS.MAX_K3DOC_FILE_DATA_CHARS),
    updatedAt: serverTimestamp(),
  };

  return includeCreatedAt ? { ...base, createdAt: serverTimestamp() } : base;
}

function sanitizeHazardCategoryList(categories: HazardCategory[]): HazardCategory[] {
  const cleaned: HazardCategory[] = [];
  const seen = new Set<string>();
  for (const category of (categories || []).slice(0, BLUEPRINT_LIMITS.MAX_HAZARD_CATEGORIES)) {
    const id = sanitizeDocId(category.id, 'kategori', 40);
    const label = clamp(category.label, BLUEPRINT_LIMITS.MAX_HAZARD_LABEL);
    const color = /^#[0-9A-Fa-f]{6}$/.test((category.color || '').trim())
      ? category.color.trim()
      : '#5A625C';
    if (!id || !label || seen.has(id)) continue;
    seen.add(id);
    cleaned.push({ id, label, color });
  }
  return cleaned;
}

function buildHazardCategoriesPayload(
  ownerId: string,
  categories: HazardCategory[],
  includeCreatedAt: boolean
) {
  const base = {
    ownerId,
    id: 'hazardCategories',
    categories: sanitizeHazardCategoryList(categories),
    updatedAt: serverTimestamp(),
  };
  return includeCreatedAt ? { ...base, createdAt: serverTimestamp() } : base;
}

function buildManHoursPayload(ownerId: string, record: ManHoursRecord, includeCreatedAt: boolean) {
  const safeZone: ManHoursRecord['zone'] =
    record.zone === 'BRIDGE' || record.zone === 'PLANT' ? record.zone : 'EARTHWORK';
  const period = /^\d{4}-\d{2}$/.test(record.period || '') ? record.period : '';
  const safeId = `${safeZone}_${period || '0000-00'}`;
  const num = (value: number, max: number) =>
    Number.isFinite(value) ? Math.max(0, Math.min(max, Math.floor(value))) : 0;
  const base = {
    ownerId,
    id: safeId,
    zone: safeZone,
    period,
    manhours: num(record.manhours, BLUEPRINT_LIMITS.MAX_MANHOURS),
    recordable: num(record.recordable, 10000),
    lti: num(record.lti, 10000),
    note: clamp(record.note, BLUEPRINT_LIMITS.MAX_MANHOURS_NOTE),
    updatedAt: serverTimestamp(),
  };
  return includeCreatedAt ? { ...base, createdAt: serverTimestamp() } : base;
}

/**
 * Buat profil ruang kerja pengguna. Ruang kerja baru dimulai KOSONG — tidak
 * ada lagi seeding data dummy (CAPA, APAR, dokumen, karyawan, atau stats
 * simulasi). Pengguna mengisi data nyata lewat tombol tambah yang sudah ada.
 */
export async function ensureUserWorkspace(user: User): Promise<void> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const profileFields = {
    displayName: clamp(user.displayName || user.email?.split('@')[0] || 'Admin HSE PT. DMT', 120),
    email: clamp(user.email || '', 160),
    photoURL: clamp(user.photoURL || '', 500),
  };

  if (!snap.exists()) {
    try {
      await setDoc(userRef, {
        uid,
        ...profileFields,
        seeded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  } else {
    try {
      await updateDoc(userRef, {
        ...profileFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }
}

/**
 * Buat profil ruang kerja bersama proyek (users/project-dmt).
 * Dipanggil saat akun HSE login, sebelum data bersama dibaca/ditulis —
 * rules memakai parentUserExists('project-dmt'), jadi dokumen induk ini
 * harus ada. Hanya akun yang login yang boleh memanggilnya (rules
 * menolak pembuatan profil bersama oleh tamu / tanpa login).
 * Profil per akun (ensureUserWorkspace) tetap dibuat seperti biasa.
 */
export async function ensureSharedWorkspace(): Promise<void> {
  const userPath = `users/${SHARED_WORKSPACE_ID}`;
  const sharedRef = doc(db, 'users', SHARED_WORKSPACE_ID);

  let snap;
  try {
    snap = await getDoc(sharedRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!snap.exists()) {
    try {
      await setDoc(sharedRef, {
        uid: SHARED_WORKSPACE_ID,
        displayName: 'PT. Daya Mulia Turangga — Proyek Bersama',
        email: '',
        photoURL: '',
        seeded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  } else {
    try {
      await updateDoc(sharedRef, { updatedAt: serverTimestamp() });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }
}

export interface WorkspaceSubscriptionCallbacks {
  onCapaChange: (items: CapaItem[]) => void;
  onEmployeesChange: (employees: EmployeeRecord[]) => void;
  onAparChange: (items: AparRecord[]) => void;
  onK3DocsChange: (docs: K3DocumentRecord[]) => void;
  onError: (err: Error) => void;
}

export function subscribeToWorkspaceData(
  uid: string,
  callbacks: WorkspaceSubscriptionCallbacks,
  options?: { includeEmployees?: boolean }
): () => void {
  const includeEmployees = options?.includeEmployees !== false;
  const capaPath = `users/${uid}/capa`;
  const empPath = `users/${uid}/employees`;
  const aparPath = `users/${uid}/apar`;
  const k3DocsPath = `users/${uid}/k3docs`;

  const capaQuery = query(collection(db, 'users', uid, 'capa'), where('ownerId', '==', uid));
  const empQuery = query(collection(db, 'users', uid, 'employees'), where('ownerId', '==', uid));
  const aparQuery = query(collection(db, 'users', uid, 'apar'), where('ownerId', '==', uid));
  const k3DocsQuery = query(collection(db, 'users', uid, 'k3docs'), where('ownerId', '==', uid));

  const unsubCapa = onSnapshot(
    capaQuery,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => {
        const data = d.data();
        const createdMs = data.createdAt?.toMillis ? data.createdAt.toMillis() : 0;
        return {
          createdMs,
          item: {
            id: String(data.id || d.id),
            date: String(data.date || ''),
            zone: (data.zone || 'EARTHWORK') as CapaItem['zone'],
            zoneLabel: data.zoneLabel ? String(data.zoneLabel) : undefined,
            type: String(data.type || 'Unsafe Condition'),
            hazard: String(data.hazard || ''),
            desc: String(data.desc || ''),
            action: String(data.action || ''),
            pic: String(data.pic || ''),
            status: (data.status === 'CLOSED' ? 'CLOSED' : 'OPEN') as CapaItem['status'],
            beforePhoto: data.beforePhoto ? String(data.beforePhoto) : null,
            afterPhoto: data.afterPhoto ? String(data.afterPhoto) : null,
          } satisfies CapaItem,
        };
      });
      // Sort newest first, tie-break by id desc
      rows.sort((a, b) => {
        if (b.createdMs !== a.createdMs) return b.createdMs - a.createdMs;
        return b.item.id.localeCompare(a.item.id);
      });
      callbacks.onCapaChange(rows.map((r) => r.item));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, capaPath);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  const unsubEmp = includeEmployees
    ? onSnapshot(
    empQuery,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => {
        const data = d.data();
        const createdMs = data.createdAt?.toMillis ? data.createdAt.toMillis() : 0;
        return {
          createdMs,
          emp: {
            nrp: String(data.nrp || d.id),
            fullName: String(data.fullName || ''),
            birthPlace: String(data.birthPlace || ''),
            birthDate: String(data.birthDate || ''),
            gender: String(data.gender || 'Laki-laki'),
            phone: String(data.phone || ''),
            email: String(data.email || ''),
            nationality: String(data.nationality || 'WNI'),
            bloodType: String(data.bloodType || 'O+'),
            religion: String(data.religion || 'Islam'),
            maritalStatus: String(data.maritalStatus || ''),
            spouseName: String(data.spouseName || ''),
            children: Array.isArray(data.children) ? data.children : [],
            emergencyName: String(data.emergencyName || ''),
            emergencyPhone: String(data.emergencyPhone || ''),
            bpjs: String(data.bpjs || ''),
            address: String(data.address || ''),
            education: data.education || { level: '', school: '', major: '', year: '' },
            role: String(data.role || ''),
            department: String(data.department || ''),
            zone: (data.zone || 'ALL') as EmployeeRecord['zone'],
            employmentStatus: String(data.employmentStatus || ''),
            joinDate: String(data.joinDate || ''),
            supervisor: String(data.supervisor || ''),
            docs: data.docs || {
              nik: '',
              kk: '',
              npwp: '',
              kitasNo: '',
              kitasExp: '',
              ktpUploaded: false,
              kkUploaded: false,
              ktpFileName: '',
              kkFileName: '',
              ktpFileData: '',
              kkFileData: '',
            },
            photo: String(data.photo || ''),
            certifications: Array.isArray(data.certifications) ? data.certifications : [],
          } satisfies EmployeeRecord,
        };
      });
      rows.sort((a, b) => {
        if (b.createdMs !== a.createdMs) return b.createdMs - a.createdMs;
        return a.emp.nrp.localeCompare(b.emp.nrp);
      });
      callbacks.onEmployeesChange(rows.map((r) => r.emp));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, empPath);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  )
    : () => {};

  const unsubApar = onSnapshot(
    aparQuery,
    (snapshot) => {
      const items: AparRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          code: String(data.code || d.id),
          zone: (data.zone || 'EARTHWORK') as AparRecord['zone'],
          location: String(data.location || ''),
          type: (data.type || 'Dry Chemical Powder') as AparRecord['type'],
          capacity: String(data.capacity || '6 kg'),
          expiryDate: String(data.expiryDate || ''),
          nextMaintenanceDate: String(data.nextMaintenanceDate || ''),
          lastCheckedDate: String(data.lastCheckedDate || ''),
          inspector: String(data.inspector || ''),
          checklist: sanitizeAparChecklist(data.checklist),
          notes: String(data.notes || ''),
          photo: typeof data.photo === 'string' ? data.photo : null,
        };
      });
      // Sort by soonest expiry date first so urgent units stay visible
      items.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.code.localeCompare(b.code));
      callbacks.onAparChange(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, aparPath);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  const unsubK3Docs = onSnapshot(
    k3DocsQuery,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => {
        const data = d.data();
        const createdMs = data.createdAt?.toMillis ? data.createdAt.toMillis() : 0;
        return {
          createdMs,
          doc: {
            docNumber: String(data.docNumber || d.id),
            // Dokumen lama tanpa kind diperlakukan sebagai arsip.
            kind: (data.kind === 'TEMPLATE' ? 'TEMPLATE' : 'ARCHIVE') as K3DocumentRecord['kind'],
            category: (String(data.category || '').trim() ||
              'JSA') as K3DocumentRecord['category'],
            title: String(data.title || ''),
            zone: (data.zone || 'ALL') as K3DocumentRecord['zone'],
            // Deskripsi dokumen lama diambil dari ringkasan (summary) yang dulu diisi.
            description: String(data.description || data.summary || ''),
            fileName: String(data.fileName || ''),
            fileData: String(data.fileData || ''),
            workLocation: String(data.workLocation || ''),
            revision: String(data.revision || ''),
            issueDate: String(data.issueDate || ''),
            validUntil: String(data.validUntil || ''),
            preparedBy: String(data.preparedBy || ''),
            approvedBy: String(data.approvedBy || ''),
            status: (data.status || 'ACTIVE') as K3DocumentRecord['status'],
            summary: String(data.summary || ''),
            keyControls: Array.isArray(data.keyControls)
              ? data.keyControls.map((c) => String(c))
              : [],
          } satisfies K3DocumentRecord,
        };
      });
      rows.sort((a, b) => {
        if (b.createdMs !== a.createdMs) return b.createdMs - a.createdMs;
        return (b.doc.issueDate || '').localeCompare(a.doc.issueDate || '') || a.doc.docNumber.localeCompare(b.doc.docNumber);
      });
      callbacks.onK3DocsChange(rows.map((r) => r.doc));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, k3DocsPath);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  return () => {
    unsubCapa();
    unsubEmp();
    unsubApar();
    unsubK3Docs();
  };
}

/**
 * Subscription baca-saja untuk Mode Tamu (tanpa login).
 * Hanya CAPA, APAR, dan Dokumen K3 — TIDAK PERNAH employees (NIK/KK/NPWP,
 * foto KTP, dan data pribadi lain). Man-hours dibaca terpisah lewat
 * subscribeToManHours(SHARED_WORKSPACE_ID, ...).
 * Rules mengizinkan baca publik hanya di users/project-dmt/{capa,apar,
 * k3docs,manhours,stats}; baca publik employees/settings selalu ditolak.
 */
export function subscribeToSharedPublicData(
  callbacks: Omit<WorkspaceSubscriptionCallbacks, 'onEmployeesChange'>
): () => void {
  return subscribeToWorkspaceData(SHARED_WORKSPACE_ID, {
    ...callbacks,
    onEmployeesChange: () => {},
  }, { includeEmployees: false });
}

export async function createCapaInFirestore(uid: string, entry: CapaItem): Promise<void> {
  const safeId = sanitizeDocId(entry.id, 'DMT-HSE', BLUEPRINT_LIMITS.MAX_CAPA_ID);
  const capaPath = `users/${uid}/capa/${safeId}`;

  try {
    await setDoc(
      doc(db, 'users', uid, 'capa', safeId),
      buildCapaPayload(uid, { ...entry, id: safeId }, true)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, capaPath);
  }
}

export async function deleteCapaInFirestore(uid: string, capaId: string): Promise<void> {
  const safeId = sanitizeDocId(capaId, 'DMT-HSE', BLUEPRINT_LIMITS.MAX_CAPA_ID);
  const capaPath = `users/${uid}/capa/${safeId}`;

  try {
    await deleteDoc(doc(db, 'users', uid, 'capa', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, capaPath);
  }
}

export async function deleteAparInFirestore(uid: string, aparCode: string): Promise<void> {
  const safeCode = sanitizeDocId(aparCode, 'APAR-DMT', BLUEPRINT_LIMITS.MAX_APAR_CODE);
  const aparPath = `users/${uid}/apar/${safeCode}`;

  try {
    await deleteDoc(doc(db, 'users', uid, 'apar', safeCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, aparPath);
  }
}

export async function deleteEmployeeInFirestore(uid: string, nrp: string): Promise<void> {
  const safeNrp = sanitizeDocId(nrp, 'DMT-2026', BLUEPRINT_LIMITS.MAX_NRP);
  const empPath = `users/${uid}/employees/${safeNrp}`;

  try {
    await deleteDoc(doc(db, 'users', uid, 'employees', safeNrp));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, empPath);
  }
}

export async function updateCapaInFirestore(
  uid: string,
  capaId: string,
  status: CapaItem['status'],
  afterPhoto: string | null
): Promise<void> {
  const safeId = sanitizeDocId(capaId, 'DMT-HSE', BLUEPRINT_LIMITS.MAX_CAPA_ID);
  const capaPath = `users/${uid}/capa/${safeId}`;

  try {
    await updateDoc(doc(db, 'users', uid, 'capa', safeId), {
      status,
      afterPhoto: clamp(afterPhoto || '', BLUEPRINT_LIMITS.MAX_CAPA_PHOTO_CHARS),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, capaPath);
  }
}

export async function createEmployeeInFirestore(
  uid: string,
  employee: EmployeeRecord
): Promise<void> {
  const safeNrp = sanitizeDocId(employee.nrp, 'DMT-2026', BLUEPRINT_LIMITS.MAX_NRP);
  const empPath = `users/${uid}/employees/${safeNrp}`;

  try {
    await setDoc(
      doc(db, 'users', uid, 'employees', safeNrp),
      buildEmployeePayload(uid, { ...employee, nrp: safeNrp }, true)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, empPath);
  }
}

export async function createAparInFirestore(uid: string, apar: AparRecord): Promise<void> {
  const safeCode = sanitizeDocId(apar.code, 'APAR-DMT', BLUEPRINT_LIMITS.MAX_APAR_CODE);
  const aparPath = `users/${uid}/apar/${safeCode}`;

  try {
    await setDoc(
      doc(db, 'users', uid, 'apar', safeCode),
      buildAparPayload(uid, { ...apar, code: safeCode }, true)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, aparPath);
  }
}

export async function updateAparInspectionInFirestore(
  uid: string,
  aparCode: string,
  updates: {
    checklist: AparChecklist;
    lastCheckedDate: string;
    nextMaintenanceDate: string;
    inspector: string;
    notes: string;
    expiryDate?: string;
  }
): Promise<void> {
  const safeCode = sanitizeDocId(aparCode, 'APAR-DMT', BLUEPRINT_LIMITS.MAX_APAR_CODE);
  const aparPath = `users/${uid}/apar/${safeCode}`;

  const payload: Record<string, unknown> = {
    checklist: sanitizeAparChecklist(updates.checklist),
    lastCheckedDate: clamp(updates.lastCheckedDate, 20),
    nextMaintenanceDate: clamp(updates.nextMaintenanceDate, 20),
    inspector: clamp(updates.inspector, 120) || 'Tim HSE PT. DMT',
    notes: clamp(updates.notes, 400),
    updatedAt: serverTimestamp(),
  };

  if (updates.expiryDate) {
    payload.expiryDate = clamp(updates.expiryDate, 20);
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'apar', safeCode), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, aparPath);
  }
}

export async function createK3DocumentInFirestore(
  uid: string,
  docItem: K3DocumentRecord
): Promise<void> {
  const safeDocNumber = sanitizeDocId(
    docItem.docNumber,
    'K3-DMT',
    BLUEPRINT_LIMITS.MAX_K3DOC_NUMBER
  );
  const docPath = `users/${uid}/k3docs/${safeDocNumber}`;

  try {
    await setDoc(
      doc(db, 'users', uid, 'k3docs', safeDocNumber),
      buildK3DocumentPayload(uid, { ...docItem, docNumber: safeDocNumber }, true)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

/**
 * Ubah isi dokumen K3: jenis (template/arsip), kategori, judul, deskripsi
 * singkat, dan/atau berkas. Id dokumen (docNumber) tidak berubah.
 */
export async function updateK3DocumentInFirestore(
  uid: string,
  docNumber: string,
  updates: {
    kind?: K3DocumentRecord['kind'];
    category?: K3DocumentRecord['category'];
    title?: string;
    description?: string;
    fileName?: string;
    fileData?: string;
  }
): Promise<void> {
  const safeDocNumber = sanitizeDocId(docNumber, 'K3-DMT', BLUEPRINT_LIMITS.MAX_K3DOC_NUMBER);
  const docPath = `users/${uid}/k3docs/${safeDocNumber}`;

  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.kind === 'TEMPLATE' || updates.kind === 'ARCHIVE') {
    payload.kind = updates.kind;
  }
  if (typeof updates.category === 'string') {
    payload.category = updates.category.trim().slice(0, 50) || 'Dokumen K3';
  }
  if (typeof updates.title === 'string') {
    payload.title = clamp(updates.title, 160) || 'Dokumen K3 PT. DMT';
  }
  if (typeof updates.description === 'string') {
    payload.description = clamp(updates.description, 600);
  }
  if (typeof updates.fileName === 'string') {
    payload.fileName = clamp(updates.fileName, 140);
  }
  if (typeof updates.fileData === 'string') {
    payload.fileData = clamp(updates.fileData, BLUEPRINT_LIMITS.MAX_K3DOC_FILE_DATA_CHARS);
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'k3docs', safeDocNumber), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function updateK3DocumentAttachmentInFirestore(
  uid: string,
  docNumber: string,
  attachment: {
    fileName: string;
    fileData: string;
  }
): Promise<void> {
  const safeDocNumber = sanitizeDocId(docNumber, 'K3-DMT', BLUEPRINT_LIMITS.MAX_K3DOC_NUMBER);
  const docPath = `users/${uid}/k3docs/${safeDocNumber}`;

  try {
    await updateDoc(doc(db, 'users', uid, 'k3docs', safeDocNumber), {
      fileName: clamp(attachment.fileName, 140),
      fileData: clamp(attachment.fileData, BLUEPRINT_LIMITS.MAX_K3DOC_FILE_DATA_CHARS),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteK3DocumentInFirestore(uid: string, docNumber: string): Promise<void> {
  const safeDocNumber = sanitizeDocId(docNumber, 'K3-DMT', BLUEPRINT_LIMITS.MAX_K3DOC_NUMBER);
  const docPath = `users/${uid}/k3docs/${safeDocNumber}`;

  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'k3docs', safeDocNumber));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export interface HazardCategoriesSubscriptionCallbacks {
  /** categories = null bila dokumen belum ada di Firestore (pakai default lokal). */
  onChange: (categories: HazardCategory[] | null) => void;
  onError: (err: Error) => void;
}

export function subscribeToHazardCategories(
  uid: string,
  callbacks: HazardCategoriesSubscriptionCallbacks
): () => void {
  const settingsPath = `users/${uid}/settings/hazardCategories`;
  const settingsRef = doc(db, 'users', uid, 'settings', 'hazardCategories');

  return onSnapshot(
    settingsRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        callbacks.onChange(null);
        return;
      }
      const data = snapshot.data();
      const categories = Array.isArray(data.categories)
        ? sanitizeHazardCategoryList(data.categories as HazardCategory[])
        : [];
      callbacks.onChange(categories);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, settingsPath);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );
}

export async function saveHazardCategories(
  uid: string,
  categories: HazardCategory[]
): Promise<void> {
  const settingsPath = `users/${uid}/settings/hazardCategories`;
  const settingsRef = doc(db, 'users', uid, 'settings', 'hazardCategories');

  try {
    const snap = await getDoc(settingsRef);
    if (snap.exists()) {
      await updateDoc(settingsRef, {
        categories: sanitizeHazardCategoryList(categories),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(settingsRef, buildHazardCategoriesPayload(uid, categories, true));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, settingsPath);
  }
}

export interface ManHoursSubscriptionCallbacks {
  onChange: (records: ManHoursRecord[]) => void;
  onError: (err: Error) => void;
}

export function subscribeToManHours(
  uid: string,
  callbacks: ManHoursSubscriptionCallbacks
): () => void {
  const manHoursPath = `users/${uid}/manhours`;
  const manHoursQuery = query(
    collection(db, 'users', uid, 'manhours'),
    where('ownerId', '==', uid)
  );

  return onSnapshot(
    manHoursQuery,
    (snapshot) => {
      const records: ManHoursRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          zone: (data.zone || 'EARTHWORK') as ManHoursRecord['zone'],
          period: String(data.period || ''),
          manhours: Number(data.manhours) || 0,
          recordable: Number(data.recordable) || 0,
          lti: Number(data.lti) || 0,
          note: String(data.note || ''),
        };
      });
      records.sort((a, b) => a.id.localeCompare(b.id));
      callbacks.onChange(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, manHoursPath);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );
}

export async function saveManHoursRecord(uid: string, record: ManHoursRecord): Promise<void> {
  const payload = buildManHoursPayload(uid, record, true);
  const safeId = sanitizeDocId(payload.id, 'MH', BLUEPRINT_LIMITS.MAX_ID);
  const recordPath = `users/${uid}/manhours/${safeId}`;
  const recordRef = doc(db, 'users', uid, 'manhours', safeId);

  try {
    const snap = await getDoc(recordRef);
    if (snap.exists()) {
      await updateDoc(recordRef, {
        manhours: payload.manhours,
        recordable: payload.recordable,
        lti: payload.lti,
        note: payload.note,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(recordRef, { ...payload, id: safeId });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, recordPath);
  }
}

export async function deleteManHoursRecord(uid: string, recordId: string): Promise<void> {
  const safeId = sanitizeDocId(recordId, 'MH', BLUEPRINT_LIMITS.MAX_ID);
  const recordPath = `users/${uid}/manhours/${safeId}`;

  try {
    await deleteDoc(doc(db, 'users', uid, 'manhours', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, recordPath);
  }
}
