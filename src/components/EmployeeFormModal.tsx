import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, User, X } from 'lucide-react';
import {
  buildEmployeeAvatarSvg,
  compressImageFile,
  computeCertStatus,
  getInitials,
  readDocumentFile,
} from '../data/initialData';
import type {
  EmployeeCertification,
  EmployeeChild,
  EmployeeRecord,
  ZoneKey,
} from '../types/hse';

interface EmployeeFormModalProps {
  isOpen: boolean;
  nextSequenceNumber: number;
  onClose: () => void;
  onSubmit: (employee: EmployeeRecord) => void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

interface CertDraft {
  name: string;
  number: string;
  issuer: string;
  expiry: string;
}

const AVATAR_COLORS = ['#DF7A2E', '#2F7A4A', '#B07A1A', '#DF7A2E', '#6E665C'];

export const EmployeeFormModal: React.FC<EmployeeFormModalProps> = ({
  isOpen,
  nextSequenceNumber,
  onClose,
  onSubmit,
  onNotify,
}) => {
  const [step, setStep] = useState(1);

  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [nrp, setNrp] = useState('');
  const [fullName, setFullName] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState('Laki-laki');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [nationality, setNationality] = useState<'WNI' | 'WNA'>('WNI');
  const [bloodType, setBloodType] = useState('O+');
  const [religion, setReligion] = useState('Islam');
  const [maritalStatus, setMaritalStatus] = useState('Belum Menikah (TK/0)');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [bpjs, setBpjs] = useState('');
  const [address, setAddress] = useState('');

  const [spouseName, setSpouseName] = useState('');
  const [children, setChildren] = useState<EmployeeChild[]>([]);
  const [eduLevel, setEduLevel] = useState('S1 / D4 (Sarjana)');
  const [eduSchool, setEduSchool] = useState('');
  const [eduYear, setEduYear] = useState('2025');
  const [eduMajor, setEduMajor] = useState('');

  const [role, setRole] = useState('');
  const [department, setDepartment] = useState('HSE / K3 Konstruksi');
  const [zone, setZone] = useState<ZoneKey>('EARTHWORK');
  const [employmentStatus, setEmploymentStatus] = useState('PKWT (Kontrak Proyek)');
  const [joinDate, setJoinDate] = useState('');
  const [supervisor, setSupervisor] = useState('');

  const [nik, setNik] = useState('');
  const [kk, setKk] = useState('');
  const [npwp, setNpwp] = useState('');
  const [kitasNo, setKitasNo] = useState('');
  const [kitasExp, setKitasExp] = useState('');
  const [ktpFile, setKtpFile] = useState<{ dataUrl: string; fileName: string }>({
    dataUrl: '',
    fileName: '',
  });
  const [kkFile, setKkFile] = useState<{ dataUrl: string; fileName: string }>({
    dataUrl: '',
    fileName: '',
  });
  const [certs, setCerts] = useState<CertDraft[]>([
    { name: '', number: '', issuer: '', expiry: '' },
  ]);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const ktpInputRef = useRef<HTMLInputElement | null>(null);
  const kkInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      const todayIso = new Date().toISOString().split('T')[0];
      setStep(1);
      setPhotoDataUrl('');
      setNrp(`DMT-2026-${String(nextSequenceNumber).padStart(3, '0')}`);
      setFullName('');
      setBirthPlace('');
      setBirthDate('');
      setGender('Laki-laki');
      setPhone('');
      setEmail('');
      setNationality('WNI');
      setBloodType('O+');
      setReligion('Islam');
      setMaritalStatus('Belum Menikah (TK/0)');
      setEmergencyName('');
      setEmergencyPhone('');
      setBpjs('');
      setAddress('');
      setSpouseName('');
      setChildren([]);
      setEduLevel('S1 / D4 (Sarjana)');
      setEduSchool('');
      setEduYear('2025');
      setEduMajor('');
      setRole('');
      setDepartment('HSE / K3 Konstruksi');
      setZone('EARTHWORK');
      setEmploymentStatus('PKWT (Kontrak Proyek)');
      setJoinDate(todayIso);
      setSupervisor('');
      setNik('');
      setKk('');
      setNpwp('');
      setKitasNo('');
      setKitasExp('');
      setKtpFile({ dataUrl: '', fileName: '' });
      setKkFile({ dataUrl: '', fileName: '' });
      setCerts([{ name: '', number: '', issuer: '', expiry: '' }]);
    }
  }, [isOpen, nextSequenceNumber]);

  if (!isOpen) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 440, 0.72);
      setPhotoDataUrl(compressed);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal memproses foto profil.',
        'info'
      );
    }
  };

  const handleDocUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    docType: 'ktp' | 'kk'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await readDocumentFile(file);
      if (docType === 'ktp') {
        setKtpFile(result);
      } else {
        setKkFile(result);
      }
      onNotify(`Berkas ${docType.toUpperCase()} "${result.fileName}" siap disimpan.`, 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal memproses berkas dokumen.',
        'info'
      );
      e.target.value = '';
    }
  };

  const addChildRow = () => {
    if (children.length >= 10) {
      onNotify('Maksimal 10 data tanggungan anak.', 'info');
      return;
    }
    setChildren((prev) => [...prev, { name: '', birthDate: '', gender: 'Laki-laki' }]);
  };

  const updateChildRow = (idx: number, field: keyof EmployeeChild, value: string) => {
    setChildren((prev) =>
      prev.map((child, i) => (i === idx ? { ...child, [field]: value } : child))
    );
  };

  const removeChildRow = (idx: number) => {
    setChildren((prev) => prev.filter((_, i) => i !== idx));
  };

  const addCertRow = () => {
    if (certs.length >= 15) {
      onNotify('Maksimal 15 sertifikasi per karyawan.', 'info');
      return;
    }
    setCerts((prev) => [...prev, { name: '', number: '', issuer: '', expiry: '' }]);
  };

  const updateCertRow = (idx: number, field: keyof CertDraft, value: string) => {
    setCerts((prev) => prev.map((c, i) => (i === idx ? { ...c, [field]: value } : c)));
  };

  const removeCertRow = (idx: number) => {
    setCerts((prev) => prev.filter((_, i) => i !== idx));
  };

  const validateStep = (targetStep: number): boolean => {
    if (targetStep === 1) {
      if (
        !nrp.trim() ||
        !fullName.trim() ||
        !birthPlace.trim() ||
        !birthDate ||
        !phone.trim() ||
        !email.trim() ||
        !emergencyName.trim() ||
        !emergencyPhone.trim() ||
        !address.trim()
      ) {
        onNotify('Mohon lengkapi semua kolom wajib (*) pada Langkah 1 (Identitas).', 'info');
        return false;
      }
    }
    if (targetStep === 2) {
      if (!eduSchool.trim() || !eduYear.trim() || !eduMajor.trim()) {
        onNotify('Mohon lengkapi data Riwayat Pendidikan Terakhir pada Langkah 2.', 'info');
        return false;
      }
    }
    if (targetStep === 3) {
      if (!role.trim() || !joinDate) {
        onNotify('Mohon lengkapi Jabatan dan Tanggal Bergabung pada Langkah 3.', 'info');
        return false;
      }
    }
    if (targetStep === 4) {
      if (!nik.trim() || !kk.trim()) {
        onNotify('Mohon lengkapi Nomor NIK KTP dan Nomor KK pada Langkah 4.', 'info');
        return false;
      }
      if (nationality === 'WNA' && !kitasNo.trim()) {
        onNotify('Karyawan WNA wajib mencantumkan Nomor KITAS / KITAP.', 'info');
        return false;
      }
    }
    return true;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((prev) => Math.min(4, prev + 1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    for (let s = 1; s <= 4; s++) {
      if (!validateStep(s)) {
        setStep(s);
        return;
      }
    }

    const validChildren = children.filter((c) => c.name.trim());
    const validCerts: EmployeeCertification[] = certs
      .filter((c) => c.name.trim())
      .map((c) => ({
        name: c.name.trim(),
        number: c.number.trim() || '—',
        issuer: c.issuer.trim() || 'Kemnaker / BNSP',
        expiry: c.expiry || '',
        status: computeCertStatus(c.expiry),
      }));

    const colorHex = AVATAR_COLORS[nextSequenceNumber % AVATAR_COLORS.length];
    const finalPhoto =
      photoDataUrl || buildEmployeeAvatarSvg(getInitials(fullName.trim()), colorHex);

    const newEmployee: EmployeeRecord = {
      nrp: nrp.trim(),
      fullName: fullName.trim(),
      birthPlace: birthPlace.trim(),
      birthDate,
      gender,
      phone: phone.trim(),
      email: email.trim(),
      nationality,
      bloodType,
      religion,
      maritalStatus,
      spouseName: spouseName.trim(),
      children: validChildren,
      emergencyName: emergencyName.trim(),
      emergencyPhone: emergencyPhone.trim(),
      bpjs: bpjs.trim(),
      address: address.trim(),
      education: {
        level: eduLevel,
        school: eduSchool.trim(),
        major: eduMajor.trim(),
        year: eduYear.trim(),
      },
      role: role.trim(),
      department,
      zone,
      employmentStatus,
      joinDate,
      supervisor: supervisor.trim() || 'Ir. Hendra Kusuma, M.T.',
      docs: {
        nik: nik.trim(),
        kk: kk.trim(),
        npwp: npwp.trim(),
        kitasNo: kitasNo.trim(),
        kitasExp,
        ktpUploaded: Boolean(ktpFile.dataUrl),
        kkUploaded: Boolean(kkFile.dataUrl),
        ktpFileName: ktpFile.fileName,
        kkFileName: kkFile.fileName,
        ktpFileData: ktpFile.dataUrl,
        kkFileData: kkFile.dataUrl,
      },
      photo: finalPhoto,
      certifications: validCerts,
    };

    onSubmit(newEmployee);
  };

  const tabItems = [
    { id: 1, label: '1. Identitas & Foto' },
    { id: 2, label: '2. Keluarga & Pendidikan' },
    { id: 3, label: '3. Detail Pekerjaan' },
    { id: 4, label: '4. Dokumen & Sertifikasi' },
  ];

  const inputClass =
    'w-full bg-[#F6F1E7] focus:bg-paper-2 border border-[#DDD5C2] rounded-xl px-3.5 py-2.5 text-sm text-[#28221B] placeholder:text-[#8A8172] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20 focus:border-[#DF7A2E]';

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#28221B]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emp-modal-title"
    >
      <div className="bg-paper-2 rounded-[14px] shadow-[var(--shadow-float)] border border-[#DDD5C2] max-w-4xl w-full overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#EDE6D6] flex items-center justify-between shrink-0 bg-[#F6F1E7]">
          <div>
            <span className="text-xs font-medium text-[#7A4A12]">
              HR &amp; HSE Onboarding Portal
            </span>
            <h3
              id="emp-modal-title"
              className="font-display text-base sm:text-lg font-semibold text-[#28221B] mt-0.5"
            >
              Formulir Pendaftaran &amp; Induksi Karyawan Baru
            </h3>
            <p className="text-xs text-[#6E665C]">
              Input identitas, keluarga, pendidikan, penempatan proyek, dokumen legal &amp; lisensi
              K3
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#6E665C] hover:text-[#28221B] hover:bg-[#DDD5C2] p-2 rounded-md transition cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Navigation */}
        <div className="px-6 py-3 border-b border-[#EDE6D6] bg-paper-2 flex items-center gap-2 overflow-x-auto shrink-0 text-xs">
          {tabItems.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStep(tab.id)}
              className={`px-4 py-1.5 rounded-md font-medium whitespace-nowrap transition cursor-pointer ${
                step === tab.id
                  ? 'bg-[#FBE3C8] text-[#7A4A12]'
                  : 'text-[#6E665C] hover:text-[#28221B] hover:bg-[#EDE6D6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="bg-[#F6F1E7] p-4 rounded-[10px] border border-[#DDD5C2] flex flex-col sm:flex-row items-center gap-4">
                <div className="relative w-20 h-20 rounded-md overflow-hidden border border-[#DDD5C2] bg-paper-2 flex items-center justify-center shrink-0">
                  {photoDataUrl ? (
                    <img
                      src={photoDataUrl}
                      alt="Foto Karyawan"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center text-[#8A8172]">
                      <User className="w-7 h-7 mx-auto" />
                      <span className="text-[10px] block mt-0.5">Foto ID</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 text-center sm:text-left">
                  <h4 className="text-xs font-semibold text-[#28221B]">
                    Foto Profil Karyawan (ID Badge Proyek)
                  </h4>
                  <p className="text-[11px] text-[#6E665C] mt-0.5">
                    Unggah pas foto formal atau foto lapangan terbaru (JPG/PNG, otomatis
                    dikompresi).
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handlePhotoUpload}
                    />
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="px-3.5 py-1.5 text-xs font-medium bg-paper-2 hover:bg-[#EDE6D6] text-[#7A4A12] border border-[#DDD5C2] rounded-md transition cursor-pointer"
                    >
                      Pilih / Ambil Foto
                    </button>
                    {photoDataUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoDataUrl('');
                          if (photoInputRef.current) photoInputRef.current.value = '';
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-[#9E2B1E] hover:bg-[#F7E4D9] rounded-md cursor-pointer"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#7A4A12] mb-3">
                  A. Identitas Utama Karyawan
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      ID / NRP Karyawan *
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={nrp}
                      onChange={(e) => setNrp(e.target.value)}
                      placeholder="DMT-2026-015"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Nama Lengkap (Sesuai KTP/Paspor) *
                    </label>
                    <input
                      type="text"
                      maxLength={140}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Contoh: Raka Pratama Wijaya, S.T."
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Tempat Lahir *
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={birthPlace}
                      onChange={(e) => setBirthPlace(e.target.value)}
                      placeholder="Bandung"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Tanggal Lahir *
                    </label>
                    <input
                      type="date"
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Jenis Kelamin *
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className={inputClass}
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      No. Telepon / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      maxLength={40}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812-3456-7890"
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Email Aktif *
                    </label>
                    <input
                      type="email"
                      maxLength={160}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="raka.wijaya@dayamuliaturangga.co.id"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#EDE6D6]">
                <h4 className="text-xs font-semibold text-[#7A4A12] mb-3">
                  B. Identitas Tambahan &amp; Medis Darurat
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Kewarganegaraan
                    </label>
                    <select
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value as 'WNI' | 'WNA')}
                      className={inputClass}
                    >
                      <option value="WNI">WNI (Indonesia)</option>
                      <option value="WNA">WNA (Ekspatriat / KITAS)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Golongan Darah
                    </label>
                    <select
                      value={bloodType}
                      onChange={(e) => setBloodType(e.target.value)}
                      className={inputClass}
                    >
                      {['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'].map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">Agama</label>
                    <select
                      value={religion}
                      onChange={(e) => setReligion(e.target.value)}
                      className={inputClass}
                    >
                      {[
                        'Islam',
                        'Kristen Protestan',
                        'Katolik',
                        'Hindu',
                        'Buddha',
                        'Konghucu',
                      ].map((rel) => (
                        <option key={rel} value={rel}>
                          {rel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Status Pernikahan
                    </label>
                    <select
                      value={maritalStatus}
                      onChange={(e) => setMaritalStatus(e.target.value)}
                      className={inputClass}
                    >
                      <option value="Belum Menikah (TK/0)">Belum Menikah (TK/0)</option>
                      <option value="Menikah (K/0)">Menikah (K/0)</option>
                      <option value="Menikah Anak 1 (K/1)">Menikah Anak 1 (K/1)</option>
                      <option value="Menikah Anak 2 (K/2)">Menikah Anak 2 (K/2)</option>
                      <option value="Menikah Anak 3 (K/3)">Menikah Anak 3 (K/3)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Kontak Darurat (Nama &amp; Hubungan) *
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={emergencyName}
                      onChange={(e) => setEmergencyName(e.target.value)}
                      placeholder="Contoh: Siti Aminah (Istri / Ibu)"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      No. Telepon Darurat *
                    </label>
                    <input
                      type="tel"
                      maxLength={40}
                      value={emergencyPhone}
                      onChange={(e) => setEmergencyPhone(e.target.value)}
                      placeholder="0813-9876-5432"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      No. BPJS Kesehatan / TK
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={bpjs}
                      onChange={(e) => setBpjs(e.target.value)}
                      placeholder="0001234567890"
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Alamat Domisili / Mess Proyek *
                    </label>
                    <input
                      type="text"
                      maxLength={260}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Jl. Raya Tol Km 14, Mess Karyawan PT. DMT Blok B-04"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <h4 className="text-xs font-semibold text-[#7A4A12]">
                      A. Informasi Anak &amp; Tanggungan Keluarga
                    </h4>
                    <p className="text-[11px] text-[#6E665C]">
                      Digunakan untuk administrasi BPJS Kesehatan keluarga &amp; tunjangan proyek
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addChildRow}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#7A4A12] bg-[#FBE3C8] hover:bg-[#FBE3C8] px-3.5 py-1.5 rounded-md transition cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Data Anak</span>
                  </button>
                </div>

                <div className="mb-3">
                  <label className="block text-xs font-medium text-[#453E36] mb-1">
                    Nama Pasangan (Suami / Istri){' '}
                    <span className="text-[#8A8172] font-normal">(Opsional)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={spouseName}
                    onChange={(e) => setSpouseName(e.target.value)}
                    placeholder="Kosongkan jika belum menikah"
                    className={inputClass}
                  />
                </div>

                {children.length > 0 ? (
                  <div className="space-y-2.5">
                    {children.map((child, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-[#F6F1E7] p-3.5 rounded-[10px] border border-[#DDD5C2]"
                      >
                        <div className="sm:col-span-5">
                          <label className="block text-[11px] font-medium text-[#6E665C] mb-1">
                            Nama Lengkap Anak #{idx + 1}
                          </label>
                          <input
                            type="text"
                            maxLength={120}
                            value={child.name}
                            onChange={(e) => updateChildRow(idx, 'name', e.target.value)}
                            placeholder="Nama lengkap anak"
                            className="w-full bg-paper-2 border border-[#DDD5C2] rounded-[10px] px-3 py-2 text-xs text-[#28221B]"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium text-[#6E665C] mb-1">
                            Tanggal Lahir
                          </label>
                          <input
                            type="date"
                            value={child.birthDate}
                            onChange={(e) => updateChildRow(idx, 'birthDate', e.target.value)}
                            className="w-full bg-paper-2 border border-[#DDD5C2] rounded-[10px] px-3 py-2 text-xs text-[#28221B]"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium text-[#6E665C] mb-1">
                            Jenis Kelamin
                          </label>
                          <select
                            value={child.gender}
                            onChange={(e) => updateChildRow(idx, 'gender', e.target.value)}
                            className="w-full bg-paper-2 border border-[#DDD5C2] rounded-[10px] px-3 py-2 text-xs text-[#28221B]"
                          >
                            <option value="Laki-laki">Laki-laki</option>
                            <option value="Perempuan">Perempuan</option>
                          </select>
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeChildRow(idx)}
                            className="p-2 text-[#9E2B1E] hover:bg-[#F7E4D9] rounded-md transition cursor-pointer"
                            aria-label="Hapus baris anak"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#6E665C] bg-[#F6F1E7] border border-dashed border-[#DDD5C2] rounded-[10px] p-4 text-center">
                    Belum ada data anak ditambahkan. Klik &quot;Tambah Data Anak&quot; jika memiliki
                    tanggungan anak.
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-[#EDE6D6]">
                <h4 className="text-xs font-semibold text-[#7A4A12] mb-3">
                  B. Riwayat Pendidikan Terakhir
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Jenjang Pendidikan *
                    </label>
                    <select
                      value={eduLevel}
                      onChange={(e) => setEduLevel(e.target.value)}
                      className={inputClass}
                    >
                      <option value="SMA / SMK Teknik">SMA / SMK Teknik</option>
                      <option value="D3 (Diploma)">D3 (Diploma)</option>
                      <option value="S1 / D4 (Sarjana)">S1 / D4 (Sarjana)</option>
                      <option value="S2 (Magister)">S2 (Magister)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Nama Institusi / Universitas *
                    </label>
                    <input
                      type="text"
                      maxLength={140}
                      value={eduSchool}
                      onChange={(e) => setEduSchool(e.target.value)}
                      placeholder="Contoh: Universitas Sebelas Maret / Politeknik Negeri"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Tahun Lulus *
                    </label>
                    <input
                      type="number"
                      min={1980}
                      max={2030}
                      value={eduYear}
                      onChange={(e) => setEduYear(e.target.value)}
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Jurusan / Program Studi *
                    </label>
                    <input
                      type="text"
                      maxLength={140}
                      value={eduMajor}
                      onChange={(e) => setEduMajor(e.target.value)}
                      placeholder="Contoh: Keselamatan dan Kesehatan Kerja (K3) / Teknik Sipil"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h4 className="text-xs font-semibold text-[#7A4A12] mb-3">
                  Detail Pekerjaan &amp; Penempatan Proyek Jalan Tol
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Jabatan / Posisi *
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Contoh: HSE Officer / Operator Crawler Crane"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Divisi / Departemen *
                    </label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className={inputClass}
                    >
                      <option value="HSE / K3 Konstruksi">HSE / K3 Konstruksi</option>
                      <option value="Engineering & Struktur Jembatan">
                        Engineering &amp; Struktur Jembatan
                      </option>
                      <option value="Earthwork & Pekerjaan Tanah">
                        Earthwork &amp; Pekerjaan Tanah
                      </option>
                      <option value="Peralatan & Alat Berat (Plant)">
                        Peralatan &amp; Alat Berat (Plant)
                      </option>
                      <option value="QA/QC & Batching Plant">QA/QC &amp; Batching Plant</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Zona Penempatan Proyek Tol *
                    </label>
                    <select
                      value={zone}
                      onChange={(e) => setZone(e.target.value as ZoneKey)}
                      className={inputClass}
                    >
                      <option value="EARTHWORK">
                        STA 12+400 – Pekerjaan Tanah &amp; Timbunan (Earthwork)
                      </option>
                      <option value="BRIDGE">
                        STA 15+800 – Struktur Jembatan &amp; Erection Girder
                      </option>
                      <option value="PLANT">Batching Plant &amp; Workshop Alat Berat</option>
                      <option value="ALL">Seluruh Zona Ruas Tol (Mobile / Korporat)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Status Kepegawaian *
                    </label>
                    <select
                      value={employmentStatus}
                      onChange={(e) => setEmploymentStatus(e.target.value)}
                      className={inputClass}
                    >
                      <option value="PKWT (Kontrak Proyek)">PKWT (Kontrak Proyek)</option>
                      <option value="PKWTT (Karyawan Tetap)">PKWTT (Karyawan Tetap)</option>
                      <option value="Subkontraktor / Vendor">Subkontraktor / Vendor</option>
                      <option value="Magang / HSE Intern">Magang / HSE Intern</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Tanggal Bergabung &amp; Safety Induction *
                    </label>
                    <input
                      type="date"
                      value={joinDate}
                      onChange={(e) => setJoinDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Atasan Langsung / Site Manager
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={supervisor}
                      onChange={(e) => setSupervisor(e.target.value)}
                      placeholder="Contoh: Ir. Hendra Kusuma (HSE Manager)"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h4 className="text-xs font-semibold text-[#7A4A12] mb-3">
                  A. Dokumen Identitas Legal (KTP, KK &amp; KITAS)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Nomor NIK KTP (16 Digit) *
                    </label>
                    <input
                      type="text"
                      maxLength={32}
                      value={nik}
                      onChange={(e) => setNik(e.target.value)}
                      placeholder="3273012345670001"
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Nomor Kartu Keluarga (KK) *
                    </label>
                    <input
                      type="text"
                      maxLength={32}
                      value={kk}
                      onChange={(e) => setKk(e.target.value)}
                      placeholder="3273010987650002"
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      No. NPWP <span className="text-[#8A8172] font-normal">(Opsional)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={32}
                      value={npwp}
                      onChange={(e) => setNpwp(e.target.value)}
                      placeholder="09.254.294.3-407.000"
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                </div>

                {/* KITAS Row */}
                <div
                  className={`mt-3 rounded-[10px] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 border ${
                    nationality === 'WNA'
                      ? 'bg-[#F6ECD2] border-[#B07A1A]/50'
                      : 'bg-[#F6F1E7] border-[#DDD5C2]'
                  }`}
                >
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Nomor KITAS / KITAP{' '}
                      {nationality === 'WNA' ? '(Wajib untuk WNA) *' : '(Khusus Tenaga Kerja Asing)'}
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={kitasNo}
                      onChange={(e) => setKitasNo(e.target.value)}
                      placeholder="Kosongkan jika WNI (Contoh: 2C11AB4567-W)"
                      className="w-full bg-paper-2 border border-[#DDD5C2] rounded-[10px] px-3.5 py-2 text-sm text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#453E36] mb-1">
                      Masa Berlaku KITAS
                    </label>
                    <input
                      type="date"
                      value={kitasExp}
                      onChange={(e) => setKitasExp(e.target.value)}
                      className="w-full bg-paper-2 border border-[#DDD5C2] rounded-[10px] px-3.5 py-2 text-sm text-[#28221B] focus:outline-none focus:ring-2 focus:ring-[#DF7A2E]/20"
                    />
                  </div>
                </div>

                {/* Upload Scan KTP & KK */}
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-[#F6F1E7] border border-[#DDD5C2] rounded-[10px] p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#28221B]">Scan / Foto e-KTP</p>
                      <p
                        className={`text-[11px] truncate ${
                          ktpFile.fileName ? 'text-[#2F7A4A] font-medium' : 'text-[#6E665C]'
                        }`}
                      >
                        {ktpFile.fileName || 'Gambar dikompresi — PDF maks 250 KB'}
                      </p>
                    </div>
                    <input
                      ref={ktpInputRef}
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) => handleDocUpload(e, 'ktp')}
                    />
                    <button
                      type="button"
                      onClick={() => ktpInputRef.current?.click()}
                      className="px-3 py-1.5 text-xs font-medium bg-paper-2 border border-[#DDD5C2] rounded-md hover:bg-[#EDE6D6] text-[#7A4A12] shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      {ktpFile.fileName ? 'Ganti KTP' : 'Unggah KTP'}
                    </button>
                  </div>

                  <div className="bg-[#F6F1E7] border border-[#DDD5C2] rounded-[10px] p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#28221B]">
                        Scan / Foto Kartu Keluarga (KK)
                      </p>
                      <p
                        className={`text-[11px] truncate ${
                          kkFile.fileName ? 'text-[#2F7A4A] font-medium' : 'text-[#6E665C]'
                        }`}
                      >
                        {kkFile.fileName || 'Gambar dikompresi — PDF maks 250 KB'}
                      </p>
                    </div>
                    <input
                      ref={kkInputRef}
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) => handleDocUpload(e, 'kk')}
                    />
                    <button
                      type="button"
                      onClick={() => kkInputRef.current?.click()}
                      className="px-3 py-1.5 text-xs font-medium bg-paper-2 border border-[#DDD5C2] rounded-md hover:bg-[#EDE6D6] text-[#7A4A12] shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      {kkFile.fileName ? 'Ganti KK' : 'Unggah KK'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Certifications */}
              <div className="pt-4 border-t border-[#EDE6D6]">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <h4 className="text-xs font-semibold text-[#7A4A12]">
                      B. Sertifikasi Kompetensi &amp; Lisensi K3 (AK3U / SIO / BNSP)
                    </h4>
                    <p className="text-[11px] text-[#6E665C]">
                      Catat lisensi Kemnaker / BNSP yang dimiliki karyawan
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addCertRow}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#7A4A12] bg-[#FBE3C8] hover:bg-[#FBE3C8] px-3.5 py-1.5 rounded-md transition cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Sertifikat</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {certs.map((cert, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end bg-[#F6F1E7] p-3.5 rounded-[10px] border border-[#DDD5C2]"
                    >
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-medium text-[#6E665C] mb-1">
                          Nama Sertifikat / Lisensi
                        </label>
                        <input
                          type="text"
                          maxLength={160}
                          value={cert.name}
                          onChange={(e) => updateCertRow(idx, 'name', e.target.value)}
                          placeholder="Contoh: Ahli K3 Umum / SIO Crane"
                          className="w-full bg-paper-2 border border-[#DDD5C2] rounded-[10px] px-3 py-2 text-xs text-[#28221B]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-[#6E665C] mb-1">
                          Nomor Lisensi
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={cert.number}
                          onChange={(e) => updateCertRow(idx, 'number', e.target.value)}
                          placeholder="SIO-2026-001"
                          className="w-full bg-paper-2 border border-[#DDD5C2] rounded-[10px] px-3 py-2 text-xs font-mono text-[#28221B]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-[#6E665C] mb-1">
                          Penerbit
                        </label>
                        <input
                          type="text"
                          maxLength={100}
                          value={cert.issuer}
                          onChange={(e) => updateCertRow(idx, 'issuer', e.target.value)}
                          placeholder="Kemnaker RI"
                          className="w-full bg-paper-2 border border-[#DDD5C2] rounded-[10px] px-3 py-2 text-xs text-[#28221B]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-[#6E665C] mb-1">
                          Berlaku s.d.
                        </label>
                        <input
                          type="date"
                          value={cert.expiry}
                          onChange={(e) => updateCertRow(idx, 'expiry', e.target.value)}
                          className="w-full bg-paper-2 border border-[#DDD5C2] rounded-[10px] px-3 py-2 text-xs text-[#28221B]"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        {certs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeCertRow(idx)}
                            className="p-2 text-[#9E2B1E] hover:bg-[#F7E4D9] rounded-md transition cursor-pointer"
                            aria-label="Hapus sertifikat"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="pt-4 border-t border-[#EDE6D6] flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((prev) => Math.max(1, prev - 1))}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-[#453E36] hover:bg-[#EDE6D6] rounded-md transition cursor-pointer"
              >
                ← Sebelumnya
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-[#6E665C] hover:bg-[#EDE6D6] rounded-md transition cursor-pointer"
              >
                Batal
              </button>

              {step < 4 ? (
                <button
                  type="button"
                  onClick={goNext}
                  className="px-5 py-2 text-xs sm:text-sm font-medium bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] rounded-md transition cursor-pointer"
                >
                  Lanjut →
                </button>
              ) : (
                <button
                  type="submit"
                  className="px-5 py-2 text-xs sm:text-sm font-medium bg-[#2F7A4A] hover:bg-[#256B3E] text-[#FDFBF6] rounded-md transition cursor-pointer"
                >
                  Simpan Data Karyawan
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
