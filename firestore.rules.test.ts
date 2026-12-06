/**
 * Payload-First Security TDD Specification for firestore.rules
 * Verifies all "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 *
 * Run against the Firebase Emulator Suite with @firebase/rules-unit-testing when available.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: {
    uid: string;
    email?: string;
    email_verified?: boolean;
  } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read of Employee PII',
    operation: 'get',
    path: '/users/uid_alice/employees/DMT-2026-001',
    auth: null,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-Tenant PII Theft',
    operation: 'get',
    path: '/users/uid_alice/employees/DMT-2026-001',
    auth: { uid: 'uid_bob', email: 'bob@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-Tenant CAPA List Scraping',
    operation: 'list',
    path: '/users/uid_alice/capa',
    auth: { uid: 'uid_bob', email: 'bob@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity Spoofing on CAPA Create',
    operation: 'create',
    path: '/users/uid_bob/capa/DMT-HSE-99',
    auth: { uid: 'uid_bob', email: 'bob@example.com', email_verified: true },
    payload: {
      ownerId: 'uid_alice',
      id: 'DMT-HSE-99',
      date: '27 Nov',
      zone: 'EARTHWORK',
      zoneLabel: 'STA 12+400',
      type: 'Unsafe Condition',
      hazard: 'Alat Berat',
      desc: 'Spoofed owner test',
      action: 'None',
      pic: 'Tester',
      status: 'OPEN',
      beforePhoto: '',
      afterPhoto: '',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Field Injection (User Privilege Escalation)',
    operation: 'create',
    path: '/users/uid_bob',
    auth: { uid: 'uid_bob', email: 'bob@example.com', email_verified: true },
    payload: {
      uid: 'uid_bob',
      displayName: 'Bob',
      email: 'bob@example.com',
      photoURL: '',
      seeded: false,
      isAdmin: true,
      role: 'superadmin',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Field Injection on CAPA Update',
    operation: 'update',
    path: '/users/uid_alice/capa/DMT-HSE-01',
    auth: { uid: 'uid_alice', email: 'alice@example.com', email_verified: true },
    payload: {
      status: 'CLOSED',
      isVerifiedByAudit: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Admin Email Spoofing without Verification',
    operation: 'get',
    path: '/users/uid_alice/employees/DMT-2026-001',
    auth: { uid: 'uid_attacker', email: 'khoirulasn9@gmail.com', email_verified: false },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'ID Poisoning / Invalid Path Variable',
    operation: 'create',
    path: '/users/uid_alice/capa/invalid$id!with@chars',
    auth: { uid: 'uid_alice', email: 'alice@example.com', email_verified: true },
    payload: { ownerId: 'uid_alice', id: 'invalid$id!with@chars' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value Poisoning on Allowed Update Field',
    operation: 'update',
    path: '/users/uid_alice/capa/DMT-HSE-01',
    auth: { uid: 'uid_alice', email: 'alice@example.com', email_verified: true },
    payload: {
      status: 'HACKED_INVALID_ENUM',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable Timestamp Tampering',
    operation: 'update',
    path: '/users/uid_alice/capa/DMT-HSE-01',
    auth: { uid: 'uid_alice', email: 'alice@example.com', email_verified: true },
    payload: {
      createdAt: '2020-01-01T00:00:00Z',
      status: 'CLOSED',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unbounded Array / Resource Exhaustion',
    operation: 'create',
    path: '/users/uid_alice/employees/DMT-2026-999',
    auth: { uid: 'uid_alice', email: 'alice@example.com', email_verified: true },
    payload: {
      ownerId: 'uid_alice',
      nrp: 'DMT-2026-999',
      certifications: Array.from({ length: 20 }, (_, i) => ({ name: `Cert ${i}` })),
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Direct Admin Registry Write',
    operation: 'create',
    path: '/admins/uid_bob',
    auth: { uid: 'uid_bob', email: 'bob@example.com', email_verified: true },
    payload: { uid: 'uid_bob' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Cross-Tenant APAR List Scraping',
    operation: 'list',
    path: '/users/uid_alice/apar',
    auth: { uid: 'uid_bob', email: 'bob@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 14,
    name: 'Shadow Field & Value Poisoning on APAR Checklist Update',
    operation: 'update',
    path: '/users/uid_alice/apar/APAR-EW-01',
    auth: { uid: 'uid_alice', email: 'alice@example.com', email_verified: true },
    payload: {
      checklist: { pressureOk: 'not-a-boolean' },
      bypassAudit: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 15,
    name: 'Unauthenticated Read of Shared Employee PII (shared workspace)',
    operation: 'get',
    path: '/users/project-dmt/employees/DMT-2026-001',
    auth: null,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 16,
    name: 'Unauthenticated List of Shared Employee PII (shared workspace)',
    operation: 'list',
    path: '/users/project-dmt/employees',
    auth: null,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 17,
    name: 'Unauthenticated Write to Shared K3Docs (guest must be read-only)',
    operation: 'create',
    path: '/users/project-dmt/k3docs/K3-TEST-01',
    auth: null,
    payload: {
      ownerId: 'project-dmt',
      docNumber: 'K3-TEST-01',
      category: 'Checklist',
      title: 'Guest write attempt',
      zone: 'ALL',
      fileName: '',
      fileData: '',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 18,
    name: 'Shared Member Cannot Read Another Personal Workspace Employee PII',
    operation: 'get',
    path: '/users/uid_alice/employees/DMT-2026-001',
    auth: { uid: 'uid_bob', email: 'bob@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
];
