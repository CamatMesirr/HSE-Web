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
import { AnimatedGroup } from './motion/animated-group';
import { TextEffect } from './motion/text-effect';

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
    <section className="min-h-screen bg-paper flex flex-col justify-between px-4 sm:px-8 py-6">
      {/* Ruled top bar */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 border-b border-rule pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <ShieldCheck className="w-5 h-5 text-ink shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <span className="text-[15px] font-semibold text-ink block truncate">
              HSE Workspace — PT. DMT
            </span>
            <span className="text-xs text-muted block truncate">
              PT. Daya Mulia Turangga — Konstruksi Jalan Tol
            </span>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-muted whitespace-nowrap shrink-0">
          <span>SMK3 PP 50/2012</span>
          <span aria-hidden="true" className="text-rule-strong">
            —
          </span>
          <span>ISO 45001</span>
        </div>
      </header>

      {/* Main split content */}
      <main className="max-w-5xl w-full mx-auto my-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Left: copy and ruled figures — pola Hero 7 Watermelon, disesuaikan:
            judul dua baris satu warna (tanpa kata aksen), tanpa gambar latar,
            tanpa nav item / pemilih bahasa / petunjuk scroll. */}
        <AnimatedGroup
          preset="fade"
          variants={{
            container: { visible: { transition: { staggerChildren: 0.05 } } },
            item: {
              hidden: { opacity: 0 },
              visible: { opacity: 1, transition: { duration: 0.25, ease: 'easeOut' } },
            },
          }}
          className="lg:col-span-7 space-y-6"
        >
          <h1 className="text-3xl sm:text-4xl font-semibold text-ink leading-[1.15] [text-wrap:balance]">
            <TextEffect as="span" per="word" preset="fade" speedReveal={2} className="block">
              Pantau keselamatan kerja lapangan
            </TextEffect>
            <TextEffect as="span" per="word" preset="fade" speedReveal={2} delay={0.1} className="block">
              dalam satu ruang kerja yang rapi.
            </TextEffect>
          </h1>

          <p className="text-sm sm:text-[15px] text-muted leading-relaxed max-w-xl">
            Kelola metrik <em>Safe Man-Hours &amp; TRIR</em>, inspeksi CAPA <em>Before–After</em>,
            ceklist lokasi &amp; masa berlaku APAR, serta arsip sertifikasi K3/SIO proyek{' '}
            <strong className="font-medium text-ink">PT. Daya Mulia Turangga</strong>.
          </p>

          <div className="ruled grid grid-cols-1 sm:grid-cols-3 gap-x-4 pt-2">
            <div className="py-4">
              <div className="text-base font-semibold text-ink">
                Data Nyata Proyek
              </div>
              <div className="text-xs text-muted mt-1">
                Man-Hours &amp; TRIR dihitung dari data yang Anda isi
              </div>
            </div>
            <div className="py-4">
              <div className="text-base font-semibold text-ink">
                CAPA &amp; APAR
              </div>
              <div className="text-xs text-muted mt-1">
                Inspeksi foto &amp; countdown EXP berkala
              </div>
            </div>
            <div className="py-4">
              <div className="text-base font-semibold text-ink">
                Dossier &amp; SIO
              </div>
              <div className="text-xs text-muted mt-1">
                KTP, KK, KITAS &amp; masa berlaku lisensi
              </div>
            </div>
          </div>
        </AnimatedGroup>

        {/* Right: notebook entry login card */}
        <div className="lg:col-span-5">
          <div className="bg-paper-2 rounded-xl border border-ink p-7 sm:p-8 space-y-5">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold text-ink">
                Masuk ke HSE Workspace
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                Gunakan username dan kata sandi internal yang diberikan oleh Admin HSE untuk
                mengelola data.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="text-xs text-danger bg-danger-soft rounded-md px-4 py-3 leading-relaxed"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-xs font-medium text-ink-2 mb-1.5"
                >
                  Username
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: dina.hse atau email akun"
                    className="w-full bg-paper focus:bg-paper-2 border border-rule focus:border-accent-hover rounded-md pl-10 pr-4 h-10 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent-hover/20 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-ink-2 mb-1.5"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full bg-paper focus:bg-paper-2 border border-rule focus:border-accent-hover rounded-md pl-10 pr-11 h-10 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent-hover/20 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted hover:text-ink hover:bg-paper-3 transition-colors cursor-pointer"
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={signingIn}
                className="w-full h-10 px-5 bg-accent hover:bg-accent-hover text-white rounded-md text-sm font-medium transition-transform duration-150 flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer active:scale-[0.98]"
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

            {/* Divider */}
            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-rule" />
              <span className="px-3 text-xs text-muted">atau</span>
              <div className="flex-1 border-t border-rule" />
            </div>

            {/* Guest View-Only Option */}
            <button
              type="button"
              onClick={onEnterGuestMode}
              className="w-full h-10 px-5 bg-paper hover:bg-paper-3 text-ink border border-rule rounded-md text-xs sm:text-sm font-medium transition-transform flex items-center justify-center gap-2 cursor-pointer"
            >
              <Eye className="w-4 h-4 text-accent-deep" />
              <span>Masuk sebagai Tamu (Lihat Saja)</span>
            </button>

            <p className="text-xs text-muted leading-relaxed pt-2 border-t border-paper-3">
              Akses akun dibuat khusus oleh Admin HSE melalui Firebase Console (format:{' '}
              <span className="font-mono text-ink">username@{INTERNAL_AUTH_DOMAIN}</span>).
              Mode Tamu hanya menampilkan ringkasan tanpa izin ubah data.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted pt-4 border-t border-rule">
        <span>PT. Daya Mulia Turangga (PT. DMT) — HSE Field Log &amp; K3 Portfolio</span>
        <span>Dilindungi Firebase Authentication &amp; Cloud Firestore</span>
      </footer>
    </section>
  );
};
