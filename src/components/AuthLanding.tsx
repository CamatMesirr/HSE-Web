import React, { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { auth } from '../lib/firebase';

export const INTERNAL_AUTH_DOMAIN = 'hse-dmt.local';

interface AuthLandingProps {
  onEnterGuestMode: () => void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

function normalizeIdentifierToEmail(rawInput: string): string {
  const cleaned = rawInput.trim().toLowerCase();
  if (!cleaned) return '';
  if (cleaned.includes('@')) return cleaned;
  const safeUsername = cleaned.replace(/[^a-z0-9._-]/g, '');
  return safeUsername ? `${safeUsername}@${INTERNAL_AUTH_DOMAIN}` : '';
}

export const AuthLanding: React.FC<AuthLandingProps> = ({ onEnterGuestMode, onNotify }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signingIn) return;

    const emailToUse = normalizeIdentifierToEmail(username);
    if (!emailToUse || !password) {
      setErrorMessage('Masukkan username dan kata sandi Anda.');
      return;
    }

    setSigningIn(true);
    setErrorMessage('');
    try {
      await signInWithEmailAndPassword(auth, emailToUse, password);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found' ||
        code === 'auth/invalid-email'
      ) {
        setErrorMessage(
          'Username atau kata sandi tidak sesuai. Pastikan akun telah dibuat oleh Admin HSE.'
        );
      } else if (code === 'auth/operation-not-allowed') {
        setErrorMessage(
          'Login Email/Password belum diaktifkan di Firebase Console. Aktifkan penyedia Email/Password terlebih dahulu atau gunakan Mode Tamu.'
        );
      } else if (code === 'auth/too-many-requests') {
        setErrorMessage(
          'Terlalu banyak percobaan gagal. Tunggu beberapa saat sebelum mencoba lagi.'
        );
      } else {
        setErrorMessage('Gagal masuk. Periksa koneksi internet Anda dan coba lagi.');
      }
      onNotify('Gagal masuk ke HSE Workspace.', 'info');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <section className="min-h-screen bg-[#F8F9FA] flex flex-col justify-between px-4 sm:px-8 py-6">
      {/* Minimal Google-style Top Bar */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#1A73E8] text-white flex items-center justify-center shrink-0 shadow-[var(--shadow-soft)]">
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          </div>
          <div className="min-w-0">
            <span className="font-display text-[15px] font-semibold text-[#202124] block truncate">
              HSE Workspace · PT. DMT
            </span>
            <span className="text-xs text-[#5F6368] block truncate">
              PT. Daya Mulia Turangga · Konstruksi Jalan Tol
            </span>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-[#5F6368] whitespace-nowrap shrink-0">
          <span>SMK3 PP 50/2012</span>
          <span aria-hidden="true" className="text-[#DADCE0]">
            ·
          </span>
          <span>ISO 45001</span>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="max-w-5xl w-full mx-auto my-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Left: Editorial Copy & Clean Highlights */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#1967D2]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Portal K3 Konstruksi Terintegrasi Cloud</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-[#202124] leading-[1.15] [text-wrap:balance]">
            Pantau keselamatan kerja lapangan dalam satu ruang kerja yang rapi.
          </h1>

          <p className="text-sm sm:text-[15px] text-[#5F6368] leading-relaxed max-w-xl">
            Kelola metrik <em>Safe Man-Hours &amp; TRIR</em>, inspeksi CAPA <em>Before–After</em>,
            ceklist lokasi &amp; masa berlaku APAR, serta arsip sertifikasi K3/SIO proyek{' '}
            <strong className="font-medium text-[#202124]">PT. Daya Mulia Turangga</strong>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
            <div className="bg-white rounded-2xl p-4 border border-[#E8EAED]">
              <div className="font-display text-base font-semibold text-[#202124] tabular-nums">
                148.500+
              </div>
              <div className="text-xs text-[#5F6368] mt-1">Jam kerja selamat &amp; Zero LTI</div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-[#E8EAED]">
              <div className="font-display text-base font-semibold text-[#202124]">
                CAPA &amp; APAR
              </div>
              <div className="text-xs text-[#5F6368] mt-1">
                Inspeksi foto &amp; countdown EXP berkala
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-[#E8EAED]">
              <div className="font-display text-base font-semibold text-[#202124]">
                Dossier &amp; SIO
              </div>
              <div className="text-xs text-[#5F6368] mt-1">
                KTP, KK, KITAS &amp; masa berlaku lisensi
              </div>
            </div>
          </div>
        </div>

        {/* Right: Username & Password Login Card + Guest View-Only Option */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-[28px] border border-[#DADCE0] p-7 sm:p-8 shadow-[var(--shadow-soft)] space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-[#202124]">
                Masuk ke HSE Workspace
              </h2>
              <p className="text-xs text-[#5F6368] leading-relaxed">
                Gunakan username dan kata sandi internal yang diberikan oleh Admin HSE untuk
                mengelola data.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="text-xs text-[#B3261E] bg-[#FCE8E6] rounded-2xl px-4 py-3 leading-relaxed"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-xs font-medium text-[#3C4043] mb-1.5"
                >
                  Username
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#5F6368] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: dina.hse atau email akun"
                    className="w-full bg-[#F8F9FA] focus:bg-white border border-[#DADCE0] focus:border-[#1A73E8] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#202124] placeholder:text-[#80868B] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20 transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-[#3C4043] mb-1.5"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#5F6368] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full bg-[#F8F9FA] focus:bg-white border border-[#DADCE0] focus:border-[#1A73E8] rounded-xl pl-10 pr-11 py-2.5 text-sm text-[#202124] placeholder:text-[#80868B] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[#5F6368] hover:text-[#202124] hover:bg-[#E8EAED] transition cursor-pointer"
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={signingIn}
                className="w-full py-2.5 px-5 bg-[#1A73E8] hover:bg-[#1557B0] text-white rounded-full text-sm font-medium transition duration-150 flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Clean Divider */}
            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-[#E8EAED]" />
              <span className="px-3 text-[11px] text-[#5F6368]">atau</span>
              <div className="flex-1 border-t border-[#E8EAED]" />
            </div>

            {/* Guest View-Only Option */}
            <button
              type="button"
              onClick={onEnterGuestMode}
              className="w-full py-2.5 px-5 bg-[#F8F9FA] hover:bg-[#F1F3F4] text-[#202124] border border-[#DADCE0] rounded-full text-xs sm:text-sm font-medium transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Eye className="w-4 h-4 text-[#1967D2]" />
              <span>Masuk sebagai Tamu (Lihat Saja)</span>
            </button>

            <p className="text-[11px] text-[#5F6368] leading-relaxed pt-2 border-t border-[#F1F3F4]">
              Akses akun dibuat khusus oleh Admin HSE melalui Firebase Console (format:{' '}
              <span className="font-mono text-[#202124]">username@{INTERNAL_AUTH_DOMAIN}</span>).
              Mode Tamu hanya menampilkan ringkasan tanpa izin ubah data.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5F6368] pt-4 border-t border-[#E8EAED]">
        <span>PT. Daya Mulia Turangga (PT. DMT) · HSE Field Log &amp; K3 Portfolio</span>
        <span>Dilindungi Firebase Authentication &amp; Cloud Firestore</span>
      </footer>
    </section>
  );
};
