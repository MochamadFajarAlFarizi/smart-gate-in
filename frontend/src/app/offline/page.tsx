'use client';

import { RefreshCw, WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
        <WifiOff className="h-7 w-7" />
      </div>
      <h1 className="text-xl font-bold text-slate-900">Koneksi Terputus</h1>
      <p className="mt-2 text-sm text-slate-600">
        Perangkat sedang offline. Validasi Gate-In dan pembaruan status tiket membutuhkan koneksi aktif ke server agar data tetap akurat dan bebas double-scan.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
      >
        <RefreshCw className="h-4 w-4" />
        <span>Coba Muat Ulang</span>
      </button>
    </div>
  );
}
