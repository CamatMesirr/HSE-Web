import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Eye, FileText, X } from 'lucide-react';
import { formatDateId, shortZoneNames } from '../data/initialData';
import type { EmployeeRecord } from '../types/hse';
import { ModalTransition } from './motion/modal-transition';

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
      <div className="bg-paper-2 border border-rule rounded-xl p-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="w-4 h-4 text-accent-deep shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink">{label}</p>
            <p className="text-xs text-muted truncate">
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
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-accent-deep bg-accent-soft hover:bg-accent-soft rounded-md transition cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Pratinjau</span>
              </button>
              <a
                href={fileData}
                download={fileName || `${employee.nrp}_${label.replace(/\s+/g, '_')}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-ink-2 bg-paper-3 hover:bg-rule rounded-md transition whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh</span>
              </a>
            </>
          ) : (
            <span className="text-xs text-muted whitespace-nowrap">
              {uploaded ? 'Arsip simulasi' : 'Kosong'}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <ModalTransition
      isOpen={!!employee}
      overlayClassName="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/45"
      panelClassName="bg-paper-2 rounded-xl shadow-[var(--shadow-float)] border border-rule max-w-2xl w-full overflow-hidden max-h-[90vh] flex flex-col"
      labelledBy="emp-detail-title"
      onOverlayClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
        <div className="px-6 py-5 border-b border-paper-3 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={employee.photo}
              alt={employee.fullName}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-md object-cover border border-rule shrink-0 bg-paper-3"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono font-semibold text-accent-deep tabular-nums">
                  {employee.nrp}
                </span>
                <span aria-hidden="true" className="text-rule">
                  —
                </span>
                <span className="text-muted">{employee.employmentStatus}</span>
              </div>
              <h3
                id="emp-detail-title"
                className="text-base font-semibold text-ink truncate mt-0.5"
              >
                {employee.fullName}
              </h3>
              <p className="text-xs text-muted truncate">
                {employee.role} — {employee.department}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted hover:text-ink hover:bg-paper-3 p-2 rounded-md transition cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {activeDocPreview && (
            <div className="bg-ink text-paper-2 rounded-xl overflow-hidden border border-ink-2">
              <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-ink-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{activeDocPreview.title}</p>
                  <p className="text-xs text-rule-strong truncate">{activeDocPreview.fileName}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={activeDocPreview.dataUrl}
                    download={activeDocPreview.fileName}
                    className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium bg-accent hover:bg-accent-hover text-white rounded-md transition"
                  >
                    <Download className="w-3 h-3" />
                    <span>Unduh</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveDocPreview(null)}
                    className="p-1.5 text-rule-strong hover:text-paper-2 rounded-md cursor-pointer"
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
                    className="max-h-72 w-auto rounded-xl object-contain bg-paper-2"
                  />
                ) : isPdfUrl(activeDocPreview.dataUrl, activeDocPreview.fileName) ? (
                  <iframe
                    src={activeDocPreview.dataUrl}
                    title={activeDocPreview.title}
                    className="w-full h-72 rounded-xl bg-paper-2"
                  />
                ) : (
                  <div className="py-6 text-center text-rule space-y-2">
                    <p>Pratinjau langsung tidak tersedia untuk format ini.</p>
                    <a
                      href={activeDocPreview.dataUrl}
                      download={activeDocPreview.fileName}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-accent text-white rounded-md"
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
          <div className="bg-paper rounded-xl p-4 border border-rule space-y-3">
            <h4 className="font-semibold text-accent-deep">1. Identitas Pribadi &amp; Medis Darurat</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
              <div>
                <span className="text-muted">Tempat, Tanggal Lahir:</span>
                <p className="font-medium text-ink">
                  {employee.birthPlace}, {formatDateId(employee.birthDate)}
                </p>
              </div>
              <div>
                <span className="text-muted">Jenis Kelamin / Kewarganegaraan:</span>
                <p className="font-medium text-ink">
                  {employee.gender} — {employee.nationality}
                </p>
              </div>
              <div>
                <span className="text-muted">Golongan Darah / Agama:</span>
                <p className="font-medium text-ink">
                  {employee.bloodType} — {employee.religion}
                </p>
              </div>
              <div>
                <span className="text-muted">No. BPJS Kesehatan / TK:</span>
                <p className="font-mono font-medium text-ink tabular-nums">
                  {employee.bpjs || '—'}
                </p>
              </div>
              <div>
                <span className="text-muted">Telepon &amp; Email:</span>
                <p className="font-medium text-ink">
                  {employee.phone} — {employee.email}
                </p>
              </div>
              <div>
                <span className="text-muted">Kontak Darurat:</span>
                <p className="font-medium text-danger">
                  {employee.emergencyName} ({employee.emergencyPhone})
                </p>
              </div>
              <div className="sm:col-span-2">
                <span className="text-muted">Alamat Domisili / Mess Proyek:</span>
                <p className="font-medium text-ink">{employee.address}</p>
              </div>
            </div>
          </div>

          {/* 2 & 3. Penempatan & Pendidikan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-paper rounded-xl p-4 border border-rule space-y-2">
              <h4 className="font-semibold text-accent-deep">2. Penempatan Proyek Tol</h4>
              <div>
                <span className="text-muted">Zona Proyek:</span>
                <p className="font-medium text-ink">
                  {shortZoneNames[employee.zone] || employee.zone}
                </p>
              </div>
              <div>
                <span className="text-muted">Tanggal Bergabung &amp; Induksi:</span>
                <p className="font-medium text-ink">{formatDateId(employee.joinDate)}</p>
              </div>
              <div>
                <span className="text-muted">Atasan Langsung:</span>
                <p className="font-medium text-ink">{employee.supervisor || '—'}</p>
              </div>
            </div>

            <div className="bg-paper rounded-xl p-4 border border-rule space-y-2">
              <h4 className="font-semibold text-accent-deep">3. Pendidikan &amp; Keluarga</h4>
              <div>
                <span className="text-muted">Pendidikan Terakhir:</span>
                <p className="font-medium text-ink">
                  {employee.education.level} — {employee.education.major}
                </p>
                <p className="text-xs text-muted">
                  {employee.education.school} ({employee.education.year})
                </p>
              </div>
              <div>
                <span className="text-muted">Status &amp; Pasangan:</span>
                <p className="font-medium text-ink">
                  {employee.maritalStatus}
                  {employee.spouseName ? ` — ${employee.spouseName}` : ''}
                </p>
              </div>
              {employee.children.length > 0 && (
                <div>
                  <span className="text-muted">
                    Tanggungan Anak ({employee.children.length}):
                  </span>
                  <ul className="mt-1 space-y-0.5 text-ink-2">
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
          <div className="bg-paper rounded-xl p-4 border border-rule space-y-3">
            <h4 className="font-semibold text-accent-deep">
              4. Dokumen Legal (e-KTP, Kartu Keluarga &amp; KITAS)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <span className="text-muted">NIK / Paspor:</span>
                <p className="font-mono font-medium text-ink tabular-nums">
                  {employee.docs.nik}
                </p>
              </div>
              <div>
                <span className="text-muted">No. Kartu Keluarga:</span>
                <p className="font-mono font-medium text-ink tabular-nums">
                  {employee.docs.kk}
                </p>
              </div>
              <div>
                <span className="text-muted">No. NPWP:</span>
                <p className="font-mono font-medium text-ink tabular-nums">
                  {employee.docs.npwp || '—'}
                </p>
              </div>
              {employee.docs.kitasNo && (
                <div className="sm:col-span-3 pt-2 border-t border-rule">
                  <span className="text-warn font-medium">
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
          <div className="bg-paper rounded-xl p-4 border border-rule space-y-2.5">
            <h4 className="font-semibold text-accent-deep">
              5. Sertifikasi Kompetensi &amp; Lisensi K3 / SIO
            </h4>
            {employee.certifications.length > 0 ? (
              <div className="space-y-2">
                {employee.certifications.map((cert, idx) => (
                  <div
                    key={idx}
                    className="bg-paper-2 border border-rule rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-ink">{cert.name}</p>
                      <p className="text-xs text-muted mt-0.5">
                        <span className="font-mono">{cert.number}</span> — {cert.issuer}
                      </p>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      {cert.status === 'EXPIRING' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-warn">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Segera Perpanjang</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-green">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Aktif</span>
                        </span>
                      )}
                      <p className="text-xs text-muted tabular-nums mt-0.5">
                        Berlaku s.d. {formatDateId(cert.expiry)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted">Belum ada data sertifikasi K3/SIO tercatat.</p>
            )}
          </div>
        </div>

        <div className="px-6 py-4 bg-paper border-t border-paper-3 flex items-center justify-between shrink-0">
          <span className="text-xs text-muted">
            Arsip Personalia &amp; Kepatuhan K3 — PT. Daya Mulia Turangga
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-medium bg-accent hover:bg-accent-hover text-white rounded-md transition cursor-pointer"
          >
            Tutup Profil
          </button>
        </div>
    </ModalTransition>
  );
};
