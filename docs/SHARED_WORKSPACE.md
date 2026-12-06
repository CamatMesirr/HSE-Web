# Data bersama proyek (shared workspace)

## Masalah yang diperbaiki

Data HSE disimpan per akun di Firestore (`users/{uid}/capa`, `.../apar`,
`.../employees`, `.../k3docs`, `.../manhours`, `.../settings`), dengan
`ownerId == uid` dan aturan yang hanya mengizinkan pemilik membaca.
Akibatnya:

- Akun lain yang login mendapat workspace baru yang **kosong**.
- Mode Tamu tidak login, jadi tidak bisa membaca Firestore sama sekali
  (tampil 0 dokumen).
- Data yang diunggah metamuse1 (34 Dokumen K3: 22 Template + 12 Arsip)
  hanya terlihat saat login sebagai metamuse1.

## Desain (perubahan terkecil yang aman)

**Satu ruang kerja proyek tetap:** `users/project-dmt/...`

- Semua akun HSE yang login membaca & menulis ruang kerja yang **sama**.
  `ownerId` semua record baru adalah `project-dmt`.
- Kode: `SHARED_WORKSPACE_ID = 'project-dmt'` di `src/lib/hseFirestore.ts`.
  `src/App.tsx` memakai konstanta itu untuk semua baca/tulis data
  (CAPA, APAR, karyawan, Dokumen K3, Man-Hours, kategori bahaya).
  Profil per akun (`ensureUserWorkspace`) tetap dibuat seperti biasa.
- Rules: `isSharedMember(userId)` = akun login (bukan anonim) dan
  `userId == 'project-dmt'`. Aturan lama per pemilik tetap berlaku untuk
  workspace pribadi lain, jadi data lama di luar `project-dmt` tidak
  tiba-tiba terbuka untuk orang lain.

### Mode Tamu (tanpa login, baca saja)

Tamu kini membaca data bersama proyek lewat
`subscribeToSharedPublicData()` — hanya **CAPA, APAR, Dokumen K3,
Man-Hours**. Rules mengizinkan baca publik hanya di
`users/project-dmt/{capa,apar,k3docs,manhours,stats}`.

**Karyawan (PII) tidak pernah dibaca tamu:** tidak ada subscribe
employees di mode tamu, dan rules tetap menolak baca publik
`users/*/employees` dan `users/*/settings` untuk siapa pun tanpa login.
Data karyawan (NIK, KK, NPWP, foto KTP/KK, alamat, telepon) hanya
terlihat oleh akun HSE yang login.

## Data lama metamuse1 — migrasi wajib

**Data lama TIDAK otomatis pindah.** Kode baru membaca
`users/project-dmt/...`, sedangkan data metamuse1 masih ada di
`users/<uid-metamuse1>/...`. Sampai migrasi dijalankan, tampilan bersama
akan kosong.

UID metamuse1 **tidak ditulis di kode** (tidak bisa diketahui dari kode
saja). Cara mendapatkannya: Firebase Console > Authentication > Users >
metamuse1 > "User UID".

Jalankan migrasi **sebelum merge** (Admin SDK melewati rules, jadi bisa
dijalankan kapan saja, bahkan sebelum rules baru di-deploy):

```bash
npm install firebase-admin   # di folder scratch, BUKAN di root repo
node scripts/migrate-to-shared-workspace.mjs \
  --service-account /path/to/service-account.json \
  --source-uid <UID-metamuse1> \
  --database ai-studio-hsefieldlogk3por-bb0637e5-2ecf-4852-aa8a-62b4ea84842a
# cek hitungan, lalu ulangi dengan --apply
```

Skrip ini hanya **menyalin** (copy): dokumen sumber tidak dihapus/diubah,
ID dokumen dan `createdAt`/`updatedAt` dipertahankan, `ownerId` diubah
menjadi `project-dmt`. Menjalankannya ulang aman (dokumen yang sudah ada
di target dilewati, kecuali `--overwrite`).

Hitungan yang diharapkan setelah migrasi (dari upload 7 Des 2026):
`users/project-dmt/k3docs` = **34 dokumen (22 Template + 12 Arsip)**,
plus CAPA/APAR/karyawan/man-hours dari workspace metamuse1.

## Urutan peluncuran

1. Jalankan migrasi (dry-run, lalu `--apply`) dan verifikasi hitungan di
   Firebase Console > Firestore.
2. Merge branch `shared-workspace` ke `main` (PR, review dulu — jangan
   merge langsung tanpa cek preview).
3. Deploy rules dari laptop pemilik:
   `firebase deploy --only firestore:rules --project metatrader5-513017`
   Tanpa langkah ini, baca/tulis bersama dan baca tamu akan ditolak
   aturan lama.
4. Verifikasi di live https://hse-dashboard.web.app/ (lihat checklist
   di bawah).

## Checklist verifikasi live

- [ ] Login sebagai metamuse1: Dokumen K3 tampil 34 (22 Template + 12 Arsip).
- [ ] Login sebagai akun HSE lain: Dokumen K3 tampil 34 yang sama; tambah
      satu dokumen percobaan, lalu login kembali sebagai metamuse1 dan
      pastikan dokumen percobaan itu terlihat, lalu hapus dokumen
      percobaan itu.
- [ ] Mode Tamu (tanpa login): CAPA, APAR, Dokumen K3, dan Man-Hours
      tampil sama; **data karyawan tampil kosong / tidak ada**; tidak ada
      tombol tambah/ubah/hapus yang aktif.
- [ ] Tamu tidak bisa menulis: aturan menolak create/update/delete tanpa
      login (kasus 17 di `firestore.rules.test.ts`).
- [ ] Workspace lama metamuse1 (`users/<uid-metamuse1>/...`) masih ada
      sebagai cadangan sampai pemilik menghapusnya sendiri.

## Risiko yang diketahui

- **Semua akun HSE yang login bisa mengubah/menghapus data bersama**
  (tidak ada lagi pemisahan per akun). Ini disengaja — sesuai permintaan
  "data bersama proyek" — tapi siapa pun yang punya akun HSE bisa
  menghapus dokumen. Jangan berikan akun HSE ke orang yang tidak boleh
  mengubah data.
- **Baca tamu bersifat publik.** Siapa pun yang membuka situs tanpa login
  bisa melihat CAPA, APAR, Dokumen K3, dan Man-Hours (termasuk isi berkas
  yang terlampir di Dokumen K3). Jangan simpan dokumen sensitif di
  Dokumen K3 kalau tidak ingin tamu melihatnya. Data karyawan tetap
  terkunci untuk akun login.
- **Jendela kosong:** antara merge dan migrasi, tampilan bersama kosong.
  Karena itu migrasi harus dijalankan dulu (langkah 1 di atas).
- **Aturan lama di live:** sampai rules baru di-deploy, aplikasi baru
  akan gagal baca/tulis (izin ditolak) dan tamu tetap tampil kosong.
