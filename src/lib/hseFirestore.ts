import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  buildInitialAparItems,
  buildInitialK3Documents,
  initialBaseStats,
  initialCapaItems,
  initialEmployees,
} from '../data/initialData';
import type {
  AparChecklist,
  AparRecord,
  BaseStatsMap,
  CapaItem,
  EmployeeRecord,
  K3DocumentRecord,
} from '../types/hse';
import { db, handleFirestoreError, OperationType } from './firebase';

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
    updatedAt: serverTimestamp(),
  };

  return includeCreatedAt ? { ...base, createdAt: serverTimestamp() } : base;
}

function sanitizeK3DocControls(controls?: string[]): string[] {
  if (!Array.isArray(controls)) return [];
  return controls
    .map((item) => clamp(item, 200))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.MAX_K3DOC_CONTROLS);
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
  const safeCategory: K3DocumentRecord['category'] =
    docItem.category === 'PTW' ||
    docItem.category === 'CHECKLIST' ||
    docItem.category === 'HIRADC' ||
    docItem.category === 'SOP' ||
    docItem.category === 'TBM'
      ? docItem.category
      : 'JSA';
  const safeZone: K3DocumentRecord['zone'] =
    docItem.zone === 'EARTHWORK' || docItem.zone === 'BRIDGE' || docItem.zone === 'PLANT'
      ? docItem.zone
      : 'ALL';
  const safeStatus: K3DocumentRecord['status'] =
    docItem.status === 'REVIEW' || docItem.status === 'EXPIRED' ? docItem.status : 'ACTIVE';

  const base = {
    ownerId,
    docNumber: safeDocNumber,
    category: safeCategory,
    title: clamp(docItem.title, 160) || 'Dokumen K3 PT. DMT',
    zone: safeZone,
    workLocation: clamp(docItem.workLocation, 140),
    revision: clamp(docItem.revision, 20) || 'Rev. 00',
    issueDate: clamp(docItem.issueDate, 20) || '2026-11-01',
    validUntil: clamp(docItem.validUntil, 20),
    preparedBy: clamp(docItem.preparedBy, 120) || 'Tim HSE PT. DMT',
    approvedBy: clamp(docItem.approvedBy, 120),
    status: safeStatus,
    summary: clamp(docItem.summary, 600),
    keyControls: sanitizeK3DocControls(docItem.keyControls),
    fileName: clamp(docItem.fileName, 140),
    fileData: clamp(docItem.fileData, BLUEPRINT_LIMITS.MAX_K3DOC_FILE_DATA_CHARS),
    updatedAt: serverTimestamp(),
  };

  return includeCreatedAt ? { ...base, createdAt: serverTimestamp() } : base;
}

export async function ensureUserWorkspaceAndSeed(user: User): Promise<void> {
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
      const batch = writeBatch(db);
      batch.set(userRef, {
        uid,
        ...profileFields,
        seeded: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const item of initialCapaItems) {
        const capaRef = doc(db, 'users', uid, 'capa', item.id);
        batch.set(capaRef, buildCapaPayload(uid, item, true));
      }

      for (const emp of initialEmployees) {
        const empRef = doc(db, 'users', uid, 'employees', emp.nrp);
        batch.set(empRef, buildEmployeePayload(uid, emp, true));
      }

      for (const apar of buildInitialAparItems()) {
        const aparRef = doc(db, 'users', uid, 'apar', apar.code);
        batch.set(aparRef, buildAparPayload(uid, apar, true));
      }

      for (const k3Doc of buildInitialK3Documents()) {
        const k3DocRef = doc(db, 'users', uid, 'k3docs', k3Doc.docNumber);
        batch.set(k3DocRef, buildK3DocumentPayload(uid, k3Doc, true));
      }

      const statsRef = doc(db, 'users', uid, 'stats', 'default');
      batch.set(statsRef, {
        ownerId: uid,
        zones: initialBaseStats,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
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

    // Migrate existing workspaces that were seeded before the APAR module existed
    const aparPath = `users/${uid}/apar`;
    try {
      const existingAparSnap = await getDocs(
        query(collection(db, 'users', uid, 'apar'), where('ownerId', '==', uid), limit(1))
      );
      if (existingAparSnap.empty) {
        const aparBatch = writeBatch(db);
        for (const apar of buildInitialAparItems()) {
          const aparRef = doc(db, 'users', uid, 'apar', apar.code);
          aparBatch.set(aparRef, buildAparPayload(uid, apar, true));
        }
        await aparBatch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, aparPath);
    }

    // Migrate existing workspaces that were seeded before the K3 Documents module existed
    const k3DocsPath = `users/${uid}/k3docs`;
    try {
      const existingDocsSnap = await getDocs(
        query(collection(db, 'users', uid, 'k3docs'), where('ownerId', '==', uid), limit(1))
      );
      if (existingDocsSnap.empty) {
        const docsBatch = writeBatch(db);
        for (const k3Doc of buildInitialK3Documents()) {
          const k3DocRef = doc(db, 'users', uid, 'k3docs', k3Doc.docNumber);
          docsBatch.set(k3DocRef, buildK3DocumentPayload(uid, k3Doc, true));
        }
        await docsBatch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, k3DocsPath);
    }
  }
}

export interface WorkspaceSubscriptionCallbacks {
  onCapaChange: (items: CapaItem[]) => void;
  onEmployeesChange: (employees: EmployeeRecord[]) => void;
  onAparChange: (items: AparRecord[]) => void;
  onK3DocsChange: (docs: K3DocumentRecord[]) => void;
  onStatsChange: (stats: BaseStatsMap) => void;
  onError: (err: Error) => void;
}

export function subscribeToWorkspaceData(
  uid: string,
  callbacks: WorkspaceSubscriptionCallbacks
): () => void {
  const capaPath = `users/${uid}/capa`;
  const empPath = `users/${uid}/employees`;
  const aparPath = `users/${uid}/apar`;
  const k3DocsPath = `users/${uid}/k3docs`;
  const statsPath = `users/${uid}/stats/default`;

  const capaQuery = query(collection(db, 'users', uid, 'capa'), where('ownerId', '==', uid));
  const empQuery = query(collection(db, 'users', uid, 'employees'), where('ownerId', '==', uid));
  const aparQuery = query(collection(db, 'users', uid, 'apar'), where('ownerId', '==', uid));
  const k3DocsQuery = query(collection(db, 'users', uid, 'k3docs'), where('ownerId', '==', uid));
  const statsRef = doc(db, 'users', uid, 'stats', 'default');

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

  const unsubEmp = onSnapshot(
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
  );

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
            category: (data.category || 'JSA') as K3DocumentRecord['category'],
            title: String(data.title || ''),
            zone: (data.zone || 'ALL') as K3DocumentRecord['zone'],
            workLocation: String(data.workLocation || ''),
            revision: String(data.revision || 'Rev. 00'),
            issueDate: String(data.issueDate || ''),
            validUntil: String(data.validUntil || ''),
            preparedBy: String(data.preparedBy || ''),
            approvedBy: String(data.approvedBy || ''),
            status: (data.status || 'ACTIVE') as K3DocumentRecord['status'],
            summary: String(data.summary || ''),
            keyControls: Array.isArray(data.keyControls)
              ? data.keyControls.map((c) => String(c))
              : [],
            fileName: String(data.fileName || ''),
            fileData: String(data.fileData || ''),
          } satisfies K3DocumentRecord,
        };
      });
      rows.sort((a, b) => {
        if (b.createdMs !== a.createdMs) return b.createdMs - a.createdMs;
        return b.doc.issueDate.localeCompare(a.doc.issueDate) || a.doc.docNumber.localeCompare(b.doc.docNumber);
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

  const unsubStats = onSnapshot(
    statsRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data?.zones) {
          callbacks.onStatsChange(data.zones as BaseStatsMap);
        }
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, statsPath);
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
    unsubStats();
  };
}

export async function createCapaInFirestore(
  uid: string,
  entry: CapaItem,
  updatedStats: BaseStatsMap
): Promise<void> {
  const safeId = sanitizeDocId(entry.id, 'DMT-HSE', BLUEPRINT_LIMITS.MAX_CAPA_ID);
  const capaPath = `users/${uid}/capa/${safeId}`;
  const statsPath = `users/${uid}/stats/default`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'capa', safeId), buildCapaPayload(uid, { ...entry, id: safeId }, true));
    batch.update(doc(db, 'users', uid, 'stats', 'default'), {
      zones: updatedStats,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${capaPath} | ${statsPath}`);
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

export async function updateK3DocumentStatusInFirestore(
  uid: string,
  docNumber: string,
  updates: {
    status: K3DocumentRecord['status'];
    approvedBy?: string;
    validUntil?: string;
    revision?: string;
  }
): Promise<void> {
  const safeDocNumber = sanitizeDocId(docNumber, 'K3-DMT', BLUEPRINT_LIMITS.MAX_K3DOC_NUMBER);
  const docPath = `users/${uid}/k3docs/${safeDocNumber}`;

  const payload: Record<string, unknown> = {
    status: updates.status,
    updatedAt: serverTimestamp(),
  };
  if (typeof updates.approvedBy === 'string') {
    payload.approvedBy = clamp(updates.approvedBy, 120);
  }
  if (typeof updates.validUntil === 'string') {
    payload.validUntil = clamp(updates.validUntil, 20);
  }
  if (typeof updates.revision === 'string') {
    payload.revision = clamp(updates.revision, 20);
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

export async function resetWorkspaceInFirestore(
  uid: string,
  existingCapaIds: string[],
  existingEmployeeNrps: string[],
  existingAparCodes: string[] = [],
  existingK3DocNumbers: string[] = []
): Promise<void> {
  const basePath = `users/${uid}`;
  try {
    const seededApar = buildInitialAparItems();
    const seededK3Docs = buildInitialK3Documents();
    const allCapaIds = new Set<string>([
      ...existingCapaIds,
      ...initialCapaItems.map((i) => i.id),
    ]);
    const allEmployeeNrps = new Set<string>([
      ...existingEmployeeNrps,
      ...initialEmployees.map((e) => e.nrp),
    ]);
    const allAparCodes = new Set<string>([
      ...existingAparCodes,
      ...seededApar.map((a) => a.code),
    ]);
    const allK3DocNumbers = new Set<string>([
      ...existingK3DocNumbers,
      ...seededK3Docs.map((d) => d.docNumber),
    ]);

    // Step 1: Delete all existing subcollection documents so fresh creates satisfy immutable createdAt rules
    const deleteBatch = writeBatch(db);
    for (const id of allCapaIds) {
      const safeId = sanitizeDocId(id, 'DMT-HSE', BLUEPRINT_LIMITS.MAX_CAPA_ID);
      deleteBatch.delete(doc(db, 'users', uid, 'capa', safeId));
    }
    for (const nrp of allEmployeeNrps) {
      const safeNrp = sanitizeDocId(nrp, 'DMT-2026', BLUEPRINT_LIMITS.MAX_NRP);
      deleteBatch.delete(doc(db, 'users', uid, 'employees', safeNrp));
    }
    for (const code of allAparCodes) {
      const safeCode = sanitizeDocId(code, 'APAR-DMT', BLUEPRINT_LIMITS.MAX_APAR_CODE);
      deleteBatch.delete(doc(db, 'users', uid, 'apar', safeCode));
    }
    for (const docNum of allK3DocNumbers) {
      const safeNum = sanitizeDocId(docNum, 'K3-DMT', BLUEPRINT_LIMITS.MAX_K3DOC_NUMBER);
      deleteBatch.delete(doc(db, 'users', uid, 'k3docs', safeNum));
    }
    deleteBatch.delete(doc(db, 'users', uid, 'stats', 'default'));
    await deleteBatch.commit();

    // Step 2: Re-seed initial simulation data cleanly as fresh documents
    const seedBatch = writeBatch(db);
    for (const item of initialCapaItems) {
      seedBatch.set(doc(db, 'users', uid, 'capa', item.id), buildCapaPayload(uid, item, true));
    }
    for (const emp of initialEmployees) {
      seedBatch.set(
        doc(db, 'users', uid, 'employees', emp.nrp),
        buildEmployeePayload(uid, emp, true)
      );
    }
    for (const apar of seededApar) {
      seedBatch.set(doc(db, 'users', uid, 'apar', apar.code), buildAparPayload(uid, apar, true));
    }
    for (const k3Doc of seededK3Docs) {
      seedBatch.set(
        doc(db, 'users', uid, 'k3docs', k3Doc.docNumber),
        buildK3DocumentPayload(uid, k3Doc, true)
      );
    }
    seedBatch.set(doc(db, 'users', uid, 'stats', 'default'), {
      ownerId: uid,
      zones: initialBaseStats,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await seedBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, basePath);
  }
}
