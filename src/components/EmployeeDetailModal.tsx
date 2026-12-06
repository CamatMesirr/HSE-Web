import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Eye, FileText, X } from 'lucide-react';
import { formatDateId, shortZoneNames } from '../data/initialData';
import type { EmployeeRecord } from '../types/hse';

interface EmployeeDetailModalProps {
  employee: EmployeeRecord | null;
  onClose: () => void;
}

interface PreviewDoc {
  title: string;
  fileName: string;
  dataUrl: string;
}

export const EmployeeDetailModal: React.FC<EmployeeDetailModalProps> = ({
  employee,
  onClose,
}) => {
  const [activeDocPreview, setActiveDocPreview] = useState<PreviewDoc | null>(null);

  useEffect(() => {
    setActiveDocPreview(null);
  }, [employee?.nrp]);

  if (!employee) return null;

  const isSafePreviewUrl = (url: string) =>
    url.startsWith('data:image/') ||
    url.startsWith('data:application/pdf') ||
    url.startsWith('https://');

  const isImageUrl = (url: string, fileName: string) =>
    url.startsWith('data:image/') ||
    url.startsWith('https://lh3.googleusercontent.com/') ||
    /\.(png|jpe?g|webp|gif)$/i.test(fileName);

  const isPdfUrl = (url: string, fileName: string) =>
    url.startsWith('data:application/pdf') || /\.pdf$/i.test(fileName);

  const renderDocAction = (
    label: string,
    fileName: string,
    fileData: string,
    uploaded: boolean
  ) => {
    const hasFile = Boolean(fileData && isSafePreviewUrl(fileData));
    return (
      <div className="bg-white border border-[#E8EAED] rounded-2xl p-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[#E8F0FE] flex items-center justify-center text-[#1A73E8] shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#202124]">{label}</p>
            <p className="text-[11px] text-[#5F6368] truncate">
              {fileName || (uploaded ? 'Terverifikasi di arsip fisik' : 'Belum diunggah')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasFile ? (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveDocPreview({
                    title: label,
                    fileName: fileName || `${label}.file`,
                    dataUrl: fileData,
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-medium text-[#1967D2] bg-[#E8F0FE] hover:bg-[#D2E3FC] rounded-full transition cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Pratinjau</span>
              </button>
              <a
                href={fileData}
                download={fileName || `${employee.nrp}_${label.replace(/\s+/g, '_')}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-medium text-[#3C4043] bg-[#F1F3F4] hover:bg-[#E8EAED] rounded-full transition whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh</span>
              </a>
            </>
          ) : (
            <span className="text-[11px] text-[#80868B] whitespace-nowrap">
              {uploaded ? 'Arsip simulasi' : 'Kosong'}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#202124]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emp-detail-title"
    >
      <div className="bg-white rounded-[28px] shadow-[var(--shadow-float)] border border-[#DADCE0] max-w-2xl w-full overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-5 border-b border-[#F1F3F4] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={employee.photo}
              alt={employee.fullName}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border border-[#DADCE0] shrink-0 bg-[#F1F3F4]"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="font-mono font-semibold text-[#1A73E8] tabular-nums">
                  {employee.nrp}
                </span>
                <span aria-hidden="true" className="text-[#DADCE0]">
                  ·
                </span>
                <span className="text-[#5F6368]">{employee.employmentStatus}</span>
              </div>
              <h3
                id="emp-detail-title"
                className="font-display text-base font-semibold text-[#202124] truncate mt-0.5"
              >
                {employee.fullName}
              </h3>
              <p className="text-xs text-[#5F6368] truncate">
                {employee.role} · {employee.department}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#5F6368] hover:text-[#202124] hover:bg-[#F1F3F4] p-2 rounded-full transition cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {activeDocPreview && (
            <div className="bg-[#202124] text-white rounded-2xl overflow-hidden border border-[#3C4043]">
              <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-[#3C4043]">
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{activeDocPreview.title}</p>
                  <p className="text-[11px] text-[#9AA0A6] truncate">{activeDocPreview.fileName}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={activeDocPreview.dataUrl}
                    download={activeDocPreview.fileName}
                    className="inline-flex items-center gap-1 px-3 py-1 text-[11px] font-medium bg-[#1A73E8] hover:bg-[#1557B0] text-white rounded-full transition"
                  >
                    <Download className="w-3 h-3" />
                    <span>Unduh</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveDocPreview(null)}
                    className="p-1.5 text-[#9AA0A6] hover:text-white rounded-full cursor-pointer"
                    aria-label="Tutup pratinjau dokumen"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="p-3 bg-black/40 flex items-center justify-center">
                {isImageUrl(activeDocPreview.dataUrl, activeDocPreview.fileName) ? (
                  <img
                    src={activeDocPreview.dataUrl}
                    alt={activeDocPreview.title}
                    referrerPolicy="no-referrer"
                    className="max-h-72 w-auto rounded-xl object-contain bg-white"
                  />
                ) : isPdfUrl(activeDocPreview.dataUrl, activeDocPreview.fileName) ? (
                  <iframe
                    src={activeDocPreview.dataUrl}
                    title={activeDocPreview.title}
                    className="w-full h-72 rounded-xl bg-white"
                  />
                ) : (
                  <div className="py-6 text-center text-[#DADCE0] space-y-2">
                    <p>Pratinjau langsung tidak tersedia untuk format ini.</p>
                    <a
                      href={activeDocPreview.dataUrl}
                      download={activeDocPreview.fileName}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#1A73E8] text-white rounded-full"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh Berkas</span>
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 1. Identitas */}
          <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-[#E8EAED] space-y-3">
            <h4 className="font-semibold text-[#1A73E8]">1. Identitas Pribadi &amp; Medis Darurat</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
              <div>
                <span className="text-[#5F6368]">Tempat, Tanggal Lahir:</span>
                <p className="font-medium text-[#202124]">
                  {employee.birthPlace}, {formatDateId(employee.birthDate)}
                </p>
              </div>
              <div>
                <span className="text-[#5F6368]">Jenis Kelamin / Kewarganegaraan:</span>
                <p className="font-medium text-[#202124]">
                  {employee.gender} · {employee.nationality}
                </p>
              </div>
              <div>
                <span className="text-[#5F6368]">Golongan Darah / Agama:</span>
                <p className="font-medium text-[#202124]">
                  {employee.bloodType} · {employee.religion}
                </p>
              </div>
              <div>
                <span className="text-[#5F6368]">No. BPJS Kesehatan / TK:</span>
                <p className="font-mono font-medium text-[#202124] tabular-nums">
                  {employee.bpjs || '—'}
                </p>
              </div>
              <div>
                <span className="text-[#5F6368]">Telepon &amp; Email:</span>
                <p className="font-medium text-[#202124]">
                  {employee.phone} · {employee.email}
                </p>
              </div>
              <div>
                <span className="text-[#5F6368]">Kontak Darurat:</span>
                <p className="font-medium text-[#D93025]">
                  {employee.emergencyName} ({employee.emergencyPhone})
                </p>
              </div>
              <div className="sm:col-span-2">
                <span className="text-[#5F6368]">Alamat Domisili / Mess Proyek:</span>
                <p className="font-medium text-[#202124]">{employee.address}</p>
              </div>
            </div>
          </div>

          {/* 2 & 3. Penempatan & Pendidikan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-[#E8EAED] space-y-2">
              <h4 className="font-semibold text-[#1A73E8]">2. Penempatan Proyek Tol</h4>
              <div>
                <span className="text-[#5F6368]">Zona Proyek:</span>
                <p className="font-medium text-[#202124]">
                  {shortZoneNames[employee.zone] || employee.zone}
                </p>
              </div>
              <div>
                <span className="text-[#5F6368]">Tanggal Bergabung &amp; Induksi:</span>
                <p className="font-medium text-[#202124]">{formatDateId(employee.joinDate)}</p>
              </div>
              <div>
                <span className="text-[#5F6368]">Atasan Langsung:</span>
                <p className="font-medium text-[#202124]">{employee.supervisor || '—'}</p>
              </div>
            </div>

            <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-[#E8EAED] space-y-2">
              <h4 className="font-semibold text-[#1A73E8]">3. Pendidikan &amp; Keluarga</h4>
              <div>
                <span className="text-[#5F6368]">Pendidikan Terakhir:</span>
                <p className="font-medium text-[#202124]">
                  {employee.education.level} — {employee.education.major}
                </p>
                <p className="text-[11px] text-[#5F6368]">
                  {employee.education.school} ({employee.education.year})
                </p>
              </div>
              <div>
                <span className="text-[#5F6368]">Status &amp; Pasangan:</span>
                <p className="font-medium text-[#202124]">
                  {employee.maritalStatus}
                  {employee.spouseName ? ` · ${employee.spouseName}` : ''}
                </p>
              </div>
              {employee.children.length > 0 && (
                <div>
                  <span className="text-[#5F6368]">
                    Tanggungan Anak ({employee.children.length}):
                  </span>
                  <ul className="mt-1 space-y-0.5 text-[#3C4043]">
                    {employee.children.map((child, idx) => (
                      <li key={idx}>
                        • {child.name} ({child.gender}, {formatDateId(child.birthDate)})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* 4. Dokumen Legal */}
          <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-[#E8EAED] space-y-3">
            <h4 className="font-semibold text-[#1A73E8]">
              4. Dokumen Legal (e-KTP, Kartu Keluarga &amp; KITAS)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <span className="text-[#5F6368]">NIK / Paspor:</span>
                <p className="font-mono font-medium text-[#202124] tabular-nums">
                  {employee.docs.nik}
                </p>
              </div>
              <div>
                <span className="text-[#5F6368]">No. Kartu Keluarga:</span>
                <p className="font-mono font-medium text-[#202124] tabular-nums">
                  {employee.docs.kk}
                </p>
              </div>
              <div>
                <span className="text-[#5F6368]">No. NPWP:</span>
                <p className="font-mono font-medium text-[#202124] tabular-nums">
                  {employee.docs.npwp || '—'}
                </p>
              </div>
              {employee.docs.kitasNo && (
                <div className="sm:col-span-3 pt-2 border-t border-[#E8EAED]">
                  <span className="text-[#E37400] font-medium">
                    KITAS / KITAP: <span className="font-mono">{employee.docs.kitasNo}</span> ·
                    Berlaku s.d. {formatDateId(employee.docs.kitasExp)}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {renderDocAction(
                'Scan e-KTP / Paspor',
                employee.docs.ktpFileName,
                employee.docs.ktpFileData,
                employee.docs.ktpUploaded
              )}
              {renderDocAction(
                'Scan Kartu Keluarga (KK)',
                employee.docs.kkFileName,
                employee.docs.kkFileData,
                employee.docs.kkUploaded
              )}
            </div>
          </div>

          {/* 5. Sertifikasi */}
          <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-[#E8EAED] space-y-2.5">
            <h4 className="font-semibold text-[#1A73E8]">
              5. Sertifikasi Kompetensi &amp; Lisensi K3 / SIO
            </h4>
            {employee.certifications.length > 0 ? (
              <div className="space-y-2">
                {employee.certifications.map((cert, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-[#E8EAED] rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-[#202124]">{cert.name}</p>
                      <p className="text-[11px] text-[#5F6368] mt-0.5">
                        <span className="font-mono">{cert.number}</span> · {cert.issuer}
                      </p>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      {cert.status === 'EXPIRING' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#E37400]">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Segera Perpanjang</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1E8E3E]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Aktif</span>
                        </span>
                      )}
                      <p className="text-[11px] text-[#5F6368] tabular-nums mt-0.5">
                        Berlaku s.d. {formatDateId(cert.expiry)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[#5F6368]">Belum ada data sertifikasi K3/SIO tercatat.</p>
            )}
          </div>
        </div>

        <div className="px-6 py-4 bg-[#F8F9FA] border-t border-[#F1F3F4] flex items-center justify-between shrink-0">
          <span className="text-[11px] text-[#5F6368]">
            Arsip Personalia &amp; Kepatuhan K3 · PT. Daya Mulia Turangga
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-medium bg-[#1A73E8] hover:bg-[#1557B0] text-white rounded-full transition cursor-pointer"
          >
            Tutup Profil
          </button>
        </div>
      </div>
    </div>
  );
};
