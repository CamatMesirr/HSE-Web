import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isQuotaError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error?.message || 'Terjadi kesalahan tidak terduga.';
    const isQuota = raw.toLowerCase().includes('quota exceeded');
    let friendly = raw;
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed?.error) {
        friendly = `Operasi Firestore (${parsed.operationType || 'akses'}) pada ${parsed.path || 'database'} gagal: ${parsed.error}`;
      }
    } catch {
      // Keep original string
    }
    return {
      hasError: true,
      message: friendly,
      isQuotaError: isQuota,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-paper flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-paper-2 rounded-xl border border-rule p-7 text-center space-y-4 shadow-[var(--shadow-float)]">
            <AlertTriangle className="w-6 h-6 text-danger mx-auto" />
            <h2 className="text-lg font-semibold text-ink">
              {this.state.isQuotaError ? 'Kuota Harian Firestore Tercapai' : 'Terjadi Gangguan Koneksi Data'}
            </h2>
            <p className="text-xs text-muted leading-relaxed break-words">
              {this.state.isQuotaError
                ? 'Batas baca/tulis harian gratis Firestore tercapai dan akan otomatis diatur ulang esok hari.'
                : this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-medium transition cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Muat Ulang Aplikasi</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
