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
      message: error?.message || 'Ralat tidak dijangka berlaku.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('e-SRITSAT ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendlyText =
        'Sambungan data atau kebenaran akses menghadapi masalah. Sila muat semula halaman atau log masuk semula menggunakan akaun Google rasmi anda.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyText =
          'Akses Firestore ditolak oleh peraturan keselamatan. Pastikan anda log masuk dengan akaun Google SRITSAT yang disahkan.';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendlyText =
          'Had kuota bacaan harian pangkalan data Firestore telah dicapai. Kuota akan ditetapkan semula pada hari berikutnya.';
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-8 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-700 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900">Gangguan Sistem e-SRITSAT</h1>
                <p className="text-xs text-slate-500">Pemulihan Keselamatan &amp; Sambungan</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">{friendlyText}</p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-900 hover:bg-emerald-950 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Muat Semula Sistem
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
