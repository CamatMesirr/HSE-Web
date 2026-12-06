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
      <div className="bg-paper-2 border border-[#DDD5C2] rounded-[10px] p-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-md bg-[#FBE3C8] flex items-center justify-center text-[#7A4A12] shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#28221B]">{label}</p>
            <p className="text-[11px] text-[#6E665C] truncate">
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
                className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-medium text-[#7A4A12] bg-[#FBE3C8] hover:bg-[#FBE3C8] rounded-md transition cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Pratinjau</span>
              </button>
              <a
                href={fileData}
                download={fileName || `${employee.nrp}_${label.replace(/\s+/g, '_')}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-medium text-[#453E36] bg-[#EDE6D6] hover:bg-[#DDD5C2] rounded-md transition whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh</span>
              </a>
            </>
          ) : (
            <span className="text-[11px] text-[#8A8172] whitespace-nowrap">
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#28221B]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emp-detail-title"
    >
      <div className="bg-paper-2 rounded-[14px] shadow-[var(--shadow-float)] border border-[#DDD5C2] max-w-2xl w-full overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-5 border-b border-[#EDE6D6] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={employee.photo}
              alt={employee.fullName}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-md object-cover border border-[#DDD5C2] shrink-0 bg-[#EDE6D6]"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="font-mono font-semibold text-[#7A4A12] tabular-nums">
                  {employee.nrp}
                </span>
                <span aria-hidden="true" className="text-[#DDD5C2]">
                  —
                </span>
                <span className="text-[#6E665C]">{employee.employmentStatus}</span>
              </div>
              <h3
                id="emp-detail-title"
                className="font-display text-base font-semibold text-[#28221B] truncate mt-0.5"
              >
                {employee.fullName}
              </h3>
              <p className="text-xs text-[#6E665C] truncate">
                {employee.role} — {employee.department}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#6E665C] hover:text-[#28221B] hover:bg-[#EDE6D6] p-2 rounded-md transition cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {activeDocPreview && (
            <div className="bg-[#28221B] text-[#FDFBF6] rounded-[10px] overflow-hidden border border-[#453E36]">
              <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-[#453E36]">
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{activeDocPreview.title}</p>
                  <p className="text-[11px] text-[#A39A89] truncate">{activeDocPreview.fileName}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={activeDocPreview.dataUrl}
                    download={activeDocPreview.fileName}
                    className="inline-flex items-center gap-1 px-3 py-1 text-[11px] font-medium bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] rounded-md transition"
                  >
                    <Download className="w-3 h-3" />
                    <span>Unduh</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveDocPreview(null)}
                    className="p-1.5 text-[#A39A89] hover:text-[#FDFBF6] rounded-md cursor-pointer"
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
                    className="max-h-72 w-auto rounded-[10px] object-contain bg-paper-2"
                  />
                ) : isPdfUrl(activeDocPreview.dataUrl, activeDocPreview.fileName) ? (
                  <iframe
                    src={activeDocPreview.dataUrl}
                    title={activeDocPreview.title}
                    className="w-full h-72 rounded-[10px] bg-paper-2"
                  />
                ) : (
                  <div className="py-6 text-center text-[#DDD5C2] space-y-2">
                    <p>Pratinjau langsung tidak tersedia untuk format ini.</p>
                    <a
                      href={activeDocPreview.dataUrl}
                      download={activeDocPreview.fileName}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#DF7A2E] text-[#28221B] rounded-md"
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
          <div className="bg-[#F6F1E7] rounded-[10px] p-4 border border-[#DDD5C2] space-y-3">
            <h4 className="font-semibold text-[#7A4A12]">1. Identitas Pribadi &amp; Medis Darurat</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
              <div>
                <span className="text-[#6E665C]">Tempat, Tanggal Lahir:</span>
                <p className="font-medium text-[#28221B]">
                  {employee.birthPlace}, {formatDateId(employee.birthDate)}
                </p>
              </div>
              <div>
                <span className="text-[#6E665C]">Jenis Kelamin / Kewarganegaraan:</span>
                <p className="font-medium text-[#28221B]">
                  {employee.gender} — {employee.nationality}
                </p>
              </div>
              <div>
                <span className="text-[#6E665C]">Golongan Darah / Agama:</span>
                <p className="font-medium text-[#28221B]">
                  {employee.bloodType} — {employee.religion}
                </p>
              </div>
              <div>
                <span className="text-[#6E665C]">No. BPJS Kesehatan / TK:</span>
                <p className="font-mono font-medium text-[#28221B] tabular-nums">
                  {employee.bpjs || '—'}
                </p>
              </div>
              <div>
                <span className="text-[#6E665C]">Telepon &amp; Email:</span>
                <p className="font-medium text-[#28221B]">
                  {employee.phone} — {employee.email}
                </p>
              </div>
              <div>
                <span className="text-[#6E665C]">Kontak Darurat:</span>
                <p className="font-medium text-[#9E2B1E]">
                  {employee.emergencyName} ({employee.emergencyPhone})
                </p>
              </div>
              <div className="sm:col-span-2">
                <span className="text-[#6E665C]">Alamat Domisili / Mess Proyek:</span>
                <p className="font-medium text-[#28221B]">{employee.address}</p>
              </div>
            </div>
          </div>

          {/* 2 & 3. Penempatan & Pendidikan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#F6F1E7] rounded-[10px] p-4 border border-[#DDD5C2] space-y-2">
              <h4 className="font-semibold text-[#7A4A12]">2. Penempatan Proyek Tol</h4>
              <div>
                <span className="text-[#6E665C]">Zona Proyek:</span>
                <p className="font-medium text-[#28221B]">
                  {shortZoneNames[employee.zone] || employee.zone}
                </p>
              </div>
              <div>
                <span className="text-[#6E665C]">Tanggal Bergabung &amp; Induksi:</span>
                <p className="font-medium text-[#28221B]">{formatDateId(employee.joinDate)}</p>
              </div>
              <div>
                <span className="text-[#6E665C]">Atasan Langsung:</span>
                <p className="font-medium text-[#28221B]">{employee.supervisor || '—'}</p>
              </div>
            </div>

            <div className="bg-[#F6F1E7] rounded-[10px] p-4 border border-[#DDD5C2] space-y-2">
              <h4 className="font-semibold text-[#7A4A12]">3. Pendidikan &amp; Keluarga</h4>
              <div>
                <span className="text-[#6E665C]">Pendidikan Terakhir:</span>
                <p className="font-medium text-[#28221B]">
                  {employee.education.level} — {employee.education.major}
                </p>
                <p className="text-[11px] text-[#6E665C]">
                  {employee.education.school} ({employee.education.year})
                </p>
              </div>
              <div>
                <span className="text-[#6E665C]">Status &amp; Pasangan:</span>
                <p className="font-medium text-[#28221B]">
                  {employee.maritalStatus}
                  {employee.spouseName ? ` — ${employee.spouseName}` : ''}
                </p>
              </div>
              {employee.children.length > 0 && (
                <div>
                  <span className="text-[#6E665C]">
                    Tanggungan Anak ({employee.children.length}):
                  </span>
                  <ul className="mt-1 space-y-0.5 text-[#453E36]">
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
          <div className="bg-[#F6F1E7] rounded-[10px] p-4 border border-[#DDD5C2] space-y-3">
            <h4 className="font-semibold text-[#7A4A12]">
              4. Dokumen Legal (e-KTP, Kartu Keluarga &amp; KITAS)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <span className="text-[#6E665C]">NIK / Paspor:</span>
                <p className="font-mono font-medium text-[#28221B] tabular-nums">
                  {employee.docs.nik}
                </p>
              </div>
              <div>
                <span className="text-[#6E665C]">No. Kartu Keluarga:</span>
                <p className="font-mono font-medium text-[#28221B] tabular-nums">
                  {employee.docs.kk}
                </p>
              </div>
              <div>
                <span className="text-[#6E665C]">No. NPWP:</span>
                <p className="font-mono font-medium text-[#28221B] tabular-nums">
                  {employee.docs.npwp || '—'}
                </p>
              </div>
              {employee.docs.kitasNo && (
                <div className="sm:col-span-3 pt-2 border-t border-[#DDD5C2]">
                  <span className="text-[#B07A1A] font-medium">
                    KITAS / KITAP: <span className="font-mono">{employee.docs.kitasNo}</span> —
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
          <div className="bg-[#F6F1E7] rounded-[10px] p-4 border border-[#DDD5C2] space-y-2.5">
            <h4 className="font-semibold text-[#7A4A12]">
              5. Sertifikasi Kompetensi &amp; Lisensi K3 / SIO
            </h4>
            {employee.certifications.length > 0 ? (
              <div className="space-y-2">
                {employee.certifications.map((cert, idx) => (
                  <div
                    key={idx}
                    className="bg-paper-2 border border-[#DDD5C2] rounded-[10px] p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-[#28221B]">{cert.name}</p>
                      <p className="text-[11px] text-[#6E665C] mt-0.5">
                        <span className="font-mono">{cert.number}</span> — {cert.issuer}
                      </p>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      {cert.status === 'EXPIRING' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B07A1A]">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Segera Perpanjang</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2F7A4A]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Aktif</span>
                        </span>
                      )}
                      <p className="text-[11px] text-[#6E665C] tabular-nums mt-0.5">
                        Berlaku s.d. {formatDateId(cert.expiry)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[#6E665C]">Belum ada data sertifikasi K3/SIO tercatat.</p>
            )}
          </div>
        </div>

        <div className="px-6 py-4 bg-[#F6F1E7] border-t border-[#EDE6D6] flex items-center justify-between shrink-0">
          <span className="text-[11px] text-[#6E665C]">
            Arsip Personalia &amp; Kepatuhan K3 — PT. Daya Mulia Turangga
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-medium bg-[#DF7A2E] hover:bg-[#C96A1E] text-[#28221B] rounded-md transition cursor-pointer"
          >
            Tutup Profil
          </button>
        </div>
      </div>
    </div>
  );
};
