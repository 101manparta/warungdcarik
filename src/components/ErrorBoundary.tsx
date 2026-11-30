import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan pada aplikasi.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Terjadi gangguan saat memuat data dari server.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed.error?.toLowerCase().includes('permission')) {
          friendly = 'Akses data ditolak oleh aturan keamanan Firestore. Pastikan Anda masuk dengan akun admin yang terverifikasi.';
        } else if (parsed.error) {
          friendly = parsed.error;
        }
      } catch {
        friendly = this.state.message;
      }

      return (
        <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center p-6">
          <div className="liquid-glass max-w-md w-full rounded-2xl p-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center mx-auto mb-5">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight mb-2">
              Terjadi Kesalahan Sistem
            </h1>
            <p className="text-sm text-[#B8B8B8] leading-relaxed mb-6">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#080808] text-sm font-medium hover:bg-white/90 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
