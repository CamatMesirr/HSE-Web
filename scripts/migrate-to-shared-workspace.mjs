#!/usr/bin/env node
/**
 * Migrate HSE data from ONE personal workspace to the shared project workspace.
 *
 *   users/<SOURCE_UID>/capa, apar, employees, k3docs, manhours, settings, stats
 *     -> users/project-dmt/capa, apar, employees, k3docs, manhours, settings, stats
 *
 * Every copied document keeps its document ID and createdAt/updatedAt, and
 * its `ownerId` is rewritten from <SOURCE_UID> to 'project-dmt'.
 * The source workspace is NEVER deleted or modified — this is a copy, so the
 * migration can be re-run safely and the old data stays as a backup until
 * the owner deletes it by hand in the Firebase Console.
 *
 * HOW THE SOURCE ACCOUNT IS FOUND (no UID needed):
 *   By default the script finds metamuse1 by EMAIL via Firebase Admin
 *   listUsers: --source-email defaults to metamuse1@gmail.com, with a
 *   fallback to metamuse1@hse-dmt.local if the first is not found.
 *   Pass --source-uid=<UID> only to override the email lookup.
 *   The UID is NOT written in this repo on purpose.
 *
 * HOW TO RUN — automated (preferred):
 *   GitHub Actions workflow ".github/workflows/migrate-to-shared-workspace.yml"
 *   (workflow_dispatch, branch: main, apply: false first for a
 *   dry run, then apply: true). It uses the repo secret
 *   FIREBASE_SERVICE_ACCOUNT_METATRADER5_513017 — no service-account
 *   file or UID is needed from the user.
 *
 * HOW TO RUN — manual (on the owner's laptop, needs a Firebase service
 * account; the Admin SDK bypasses firestore.rules, so this works even
 * before the new rules are deployed):
 *
 *   1. npm install firebase-admin        (in a scratch folder, NOT in the repo root)
 *   2. Download a service-account JSON for project metatrader5-513017
 *      (Firebase Console > Project settings > Service accounts).
 *      NEVER commit that JSON file to the repo.
 *   3. Dry run first (writes nothing):
 *        node scripts/migrate-to-shared-workspace.mjs \
 *          --service-account /path/to/service-account.json \
 *          --database ai-studio-hsefieldlogk3por-bb0637e5-2ecf-4852-aa8a-62b4ea84842a
 *   4. If the counts look right, apply:
 *        ... same command ... --apply
 *
 * Exit code is 0 only when every collection copied (or was already copied).
 * Re-running with --apply skips documents that already exist in the target
 * unless --overwrite is given.
 */

import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';

const SHARED_WORKSPACE_ID = 'project-dmt';
const DEFAULT_SOURCE_EMAIL = 'metamuse1@gmail.com';
const FALLBACK_SOURCE_EMAIL = 'metamuse1@hse-dmt.local';
const COLLECTIONS = ['capa', 'apar', 'employees', 'k3docs', 'manhours', 'settings', 'stats'];

function parseArgs(argv) {
  // Accepts both --key=value and --key value (the workflow used to invoke
  // the script space-separated, which the old split('=') parser turned
  // into boolean true and crashed readFileSync on). A bare --flag with no
  // value (e.g. --apply, --overwrite) is still boolean true.
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const eq = token.indexOf('=');
    if (eq !== -1) {
      args[token.slice(2, eq)] = token.slice(eq + 1);
    } else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) {
      args[token.slice(2)] = argv[++i];
    } else {
      args[token.slice(2)] = true;
    }
  }
  return args;
}

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(2);
}

const args = parseArgs(process.argv);
const serviceAccountPath = args['service-account'];
let sourceUid = args['source-uid'] || null;
const sourceEmail = args['source-email'] || DEFAULT_SOURCE_EMAIL;
const databaseId =
  args['database'] || 'ai-studio-hsefieldlogk3por-bb0637e5-2ecf-4852-aa8a-62b4ea84842a';
const apply = args.apply === true || args.apply === 'true';
const overwrite = args.overwrite === true || args.overwrite === 'true';

// --service-account is now OPTIONAL (legacy path only). The preferred
// credentials are Application Default Credentials: the GitHub workflow
// authenticates with google-github-actions/auth, which sets
// GOOGLE_APPLICATION_CREDENTIALS, and admin.credential.applicationDefault()
// picks it up — no JSON file is parsed by this script at all, so a
// secret that GitHub log-masking / shell quoting mangles cannot break
// the run with a JSON.parse error (that is what killed run 47693630292).
// If --service-account IS given and parses, it is still honoured;
// if it does not parse, the script falls back to ADC instead of dying.
// sourceUid is optional: if not given it is resolved in main() by email
// lookup (metamuse1@gmail.com, fallback metamuse1@hse-dmt.local).
if (sourceUid === SHARED_WORKSPACE_ID) fail('source-uid must not be the shared workspace id');

/** Find a Firebase Auth UID by exact email (case-insensitive), paging listUsers. */
async function findUidByEmail(email) {
  let pageToken;
  do {
    const result = await admin.auth().listUsers(1000, pageToken);
    const found = result.users.find((u) => (u.email || '').toLowerCase() === email.toLowerCase());
    if (found) return found.uid;
    pageToken = result.pageToken;
  } while (pageToken);
  return null;
}

let credential;
let projectId = 'metatrader5-513017';
if (serviceAccountPath && typeof serviceAccountPath === 'string') {
  try {
    const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
    credential = admin.credential.cert(serviceAccount);
    projectId = serviceAccount.project_id || projectId;
    console.log('Using --service-account file for credentials (legacy path).');
  } catch (error) {
    console.log(
      `NOTE: --service-account file could not be parsed (${error.message}); ` +
        'falling back to Application Default Credentials.'
    );
  }
}
if (!credential) {
  credential = admin.credential.applicationDefault();
  console.log('Using Application Default Credentials (GOOGLE_APPLICATION_CREDENTIALS).');
}
admin.initializeApp({
  credential,
  databaseURL: `https://${projectId}.firebaseio.com`,
});
const db = admin.firestore();
db.settings({ databaseId });

async function copyCollection(name) {
  const sourceRef = db.collection('users').doc(sourceUid).collection(name);
  const targetRef = db.collection('users').doc(SHARED_WORKSPACE_ID).collection(name);
  const snap = await sourceRef.get();
  let copied = 0;
  let skipped = 0;
  let batch = db.batch();
  let pending = 0;
  const flush = async () => {
    if (pending > 0) {
      await batch.commit();
      batch = db.batch();
      pending = 0;
    }
  };
  for (const docSnap of snap.docs) {
    const targetDoc = targetRef.doc(docSnap.id);
    if (!overwrite) {
      const existing = await targetDoc.get();
      if (existing.exists) {
        skipped++;
        continue;
      }
    }
    const data = { ...docSnap.data(), ownerId: SHARED_WORKSPACE_ID };
    batch.set(targetDoc, data, { merge: false });
    pending++;
    copied++;
    if (pending >= 400) await flush();
  }
  await flush();
  return { source: snap.size, copied, skipped };
}

async function main() {
  // Resolve the source workspace by email when no UID was supplied.
  if (!sourceUid) {
    sourceUid = await findUidByEmail(sourceEmail);
    if (!sourceUid && sourceEmail.toLowerCase() !== FALLBACK_SOURCE_EMAIL.toLowerCase()) {
      console.log(`NOTE: no Auth user with email ${sourceEmail}; trying ${FALLBACK_SOURCE_EMAIL}`);
      sourceUid = await findUidByEmail(FALLBACK_SOURCE_EMAIL);
    }
    if (!sourceUid) {
      fail(
        `no Firebase Auth user found with email ${sourceEmail} (or ${FALLBACK_SOURCE_EMAIL}); ` +
          'pass --source-uid=<UID> explicitly'
      );
    }
    console.log(`Resolved source email ${sourceEmail} -> UID ${sourceUid}`);
  }
  if (sourceUid === SHARED_WORKSPACE_ID) fail('source-uid must not be the shared workspace id');

  console.log(`Source workspace : users/${sourceUid}`);
  console.log(`Target workspace : users/${SHARED_WORKSPACE_ID}`);
  console.log(`Database         : ${databaseId}`);
  console.log(`Mode             : ${apply ? 'APPLY (writing)' : 'DRY RUN (no writes)'}`);
  console.log('');

  // The shared parent document must exist (rules' parentUserExists check).
  const sharedRef = db.collection('users').doc(SHARED_WORKSPACE_ID);
  const sharedSnap = await sharedRef.get();
  if (apply && !sharedSnap.exists) {
    await sharedRef.set({
      uid: SHARED_WORKSPACE_ID,
      displayName: 'PT. Daya Mulia Turangga — Proyek Bersama',
      email: '',
      photoURL: '',
      seeded: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    console.log('Created shared parent document users/project-dmt');
  } else if (!sharedSnap.exists) {
    console.log('NOTE: shared parent document users/project-dmt does not exist yet;');
    console.log('      it will be created by --apply, or by the app on first login.');
  }

  let failed = false;
  for (const name of COLLECTIONS) {
    try {
      const result = await (async () => {
        if (!apply) {
          const snap = await db.collection('users').doc(sourceUid).collection(name).get();
          const target = await db.collection('users').doc(SHARED_WORKSPACE_ID).collection(name).get();
          return { source: snap.size, copied: 0, skipped: target.size };
        }
        return copyCollection(name);
      })();
      console.log(
        `${name.padEnd(10)} source=${result.source} ` +
          (apply ? `copied=${result.copied} already-there=${result.skipped}` : `already-in-target=${result.skipped}`)
      );
      // Idempotency / completeness check (apply only): every source doc must
      // end up either newly copied or already present in the target.
      if (apply && result.copied + result.skipped !== result.source) {
        failed = true;
        console.error(
          `${name.padEnd(10)} VERIFY FAILED: copied (${result.copied}) + already-there (${result.skipped}) != source (${result.source})`
        );
      }
    } catch (error) {
      failed = true;
      console.error(`${name.padEnd(10)} FAILED: ${error.message}`);
    }
  }

  console.log('');
  if (!apply) {
    console.log('Dry run finished — nothing was written. Re-run with --apply to copy.');
  } else if (failed) {
    console.log('Migration finished WITH ERRORS — see lines above; re-run to retry.');
    process.exit(1);
  } else {
    console.log('Migration finished. Verify in Firestore Console that');
    console.log('users/project-dmt/k3docs has 34 documents (22 Template + 12 Arsip),');
    console.log('then merge the shared-workspace branch and deploy firestore.rules.');
  }
}

main().catch((error) => {
  console.error('FATAL:', error);
  process.exit(1);
});
