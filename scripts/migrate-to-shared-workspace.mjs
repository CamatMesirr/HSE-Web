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
 * HOW TO FIND THE SOURCE UID (metamuse1):
 *   Firebase Console > Authentication > Users > metamuse1 > "User UID",
 *   or Firestore Console > users collection > the document whose
 *   email is metamuse1@hse-dmt.local / metamuse1@gmail.com.
 *   The UID is NOT written in this repo on purpose — pass it as an argument.
 *
 * HOW TO RUN (on the owner's laptop — needs a Firebase service account;
 * the Admin SDK bypasses firestore.rules, so this works even before the
 * new rules are deployed):
 *
 *   1. npm install firebase-admin        (in a scratch folder, NOT in the repo root)
 *   2. Download a service-account JSON for project metatrader5-513017
 *      (Firebase Console > Project settings > Service accounts).
 *      NEVER commit that JSON file to the repo.
 *   3. Dry run first (writes nothing):
 *        node scripts/migrate-to-shared-workspace.mjs \
 *          --service-account /path/to/service-account.json \
 *          --source-uid <UID-metamuse1> \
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
const COLLECTIONS = ['capa', 'apar', 'employees', 'k3docs', 'manhours', 'settings', 'stats'];

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const [key, value] = argv[i].split('=');
    if (key.startsWith('--')) args[key.slice(2)] = value ?? true;
  }
  return args;
}

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(2);
}

const args = parseArgs(process.argv);
const serviceAccountPath = args['service-account'];
const sourceUid = args['source-uid'];
const databaseId =
  args['database'] || 'ai-studio-hsefieldlogk3por-bb0637e5-2ecf-4852-aa8a-62b4ea84842a';
const apply = args.apply === true || args.apply === 'true';
const overwrite = args.overwrite === true || args.overwrite === 'true';

if (!serviceAccountPath) fail('missing --service-account=/path/to/service-account.json');
if (!sourceUid) fail('missing --source-uid=<UID-metamuse1> (see header for how to find it)');
if (sourceUid === SHARED_WORKSPACE_ID) fail('source-uid must not be the shared workspace id');

const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: `https://${serviceAccount.project_id}.firebaseio.com`,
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
