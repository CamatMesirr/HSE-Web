# Security Specification — HSE Field Log & K3 Portfolio (PT. DMT)

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: All HSE CAPA records (`/users/{userId}/capa/{capaId}`), APAR inspection records (`/users/{userId}/apar/{aparId}`), K3 operational documents (`/users/{userId}/k3docs/{docId}`), Employee dossiers containing PII such as NIK, KK, KITAS, phone, email, address, and document scans (`/users/{userId}/employees/{employeeId}`), and Workspace statistics (`/users/{userId}/stats/{statId}`) belong strictly to `/users/{userId}` and can only be read or written by the authenticated non-anonymous account owner (`request.auth.uid == userId`) or a verified administrator (`isAdmin()`). Guest ("Tamu") mode is strictly client-side read-only simulation and never reads or writes any Firestore document.
2. **Master Gate Parent Existence**: Creating or updating a child CAPA, APAR, K3 Document, Employee, or Stats record verifies parent `/users/{userId}` exists (`exists(...) || existsAfter(...)`) and `incoming().ownerId == userId == request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `ownerId`, `docNumber`/`code`/`id`/`nrp`, and `createdAt` can never change after creation; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
4. **Strict Key & Volumetric Boundaries**: Every document enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, `isValidId()` regex + length <= 128 on all document IDs, string `.size()` limits on every string field, strict 6-boolean `checklist` map validation on APAR records, bounded `keyControls.size() <= 10` on K3 documents, and bounded list sizes (`children.size() <= 10`, `certifications.size() <= 15`).
5. **No Privilege Escalation**: `/admins/{adminId}` is completely non-writable from clients, and `/users/{userId}` forbids any shadow RBAC keys (`role`, `isAdmin`).
6. **Verified Admin & Non-Anonymous Auth Requirement**: Admin overrides (`isBootstrappedAdmin()` / `isAdmin()`) strictly require `request.auth.token.email_verified == true`. Standard admin-provisioned Email/Password user workspaces require non-anonymous Firebase authentication (`sign_in_provider != 'anonymous'`) bound strictly to `request.auth.uid == userId`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Unauthenticated Read of Employee PII / K3 Docs**: `GET /users/uid_alice/k3docs/JSA-DMT-001` or `/employees/DMT-2026-001` with `auth: null`.
2. **Cross-Tenant PII / Document Theft**: `GET /users/uid_alice/k3docs/JSA-DMT-001` authenticated as `uid_bob` (`email_verified: true`).
3. **Cross-Tenant List Scraping**: `LIST /users/uid_alice/k3docs` or `LIST /users/uid_alice/apar` authenticated as `uid_bob`.
4. **Identity Spoofing on K3 Document Create**: `CREATE /users/uid_bob/k3docs/JSA-DMT-99` as `uid_bob` with `{"ownerId": "uid_alice", ...}`.
5. **Shadow Field Injection (User Privilege Escalation)**: `CREATE /users/uid_bob` with extra field `{"isAdmin": true, "role": "superadmin"}`.
6. **Shadow Field Injection on K3 Doc Update**: `UPDATE /users/uid_alice/k3docs/JSA-DMT-001` with `{"status": "ACTIVE", "bypassApproval": true}`.
7. **Admin Email Spoofing without Verification**: `GET /users/uid_alice/k3docs/JSA-DMT-001` with `email: "khoirulasn9@gmail.com"` and `email_verified: false`.
8. **ID Poisoning / Resource Exhaustion**: `CREATE /users/uid_alice/k3docs/invalid$id!with@chars` with invalid characters or length > 40.
9. **Value Poisoning on Allowed K3 Doc Field**: `UPDATE /users/uid_alice/k3docs/JSA-DMT-001` with `{"category": "INVALID_CAT", "status": "HACKED"}`.
10. **Immutable Timestamp & DocNumber Tampering**: `UPDATE /users/uid_alice/k3docs/JSA-DMT-001` changing `docNumber` or `createdAt`.
11. **Unbounded Array / Denial of Wallet**: `CREATE /users/uid_alice/k3docs/JSA-DMT-999` with `keyControls` array length > 10 or `fileData` > 350000 chars.
12. **Direct Admin Registry Write**: `CREATE /admins/uid_bob` with `{"uid": "uid_bob"}` as `uid_bob`.
