'use client';

import { RefreshCw, WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="mx-auto mt-10 flex max-w-md flex-col items-center justify-center rounded-xl border border-[#EAE2D9] bg-white px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-[#E5B8B8] bg-[#FDF2F2] text-[#991B1B]">
        <WifiOff className="h-6 w-6" />
      </div>
      <h1 className="text-lg font-bold text-[#1C1917]">Koneksi Terputus</h1>
      <p className="mt-2 text-sm text-[#6F655F]">
        Perangkat sedang offline. Validasi Gate-In dan pembaruan status tiket membutuhkan koneksi aktif ke server agar data tetap akurat dan bebas double-scan.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#6B4235] px-4 py-2 text-[13px] font-medium text-white transition hover:bg-[#573429]"
      >
        <RefreshCw className="h-4 w-4" />
        <span>Coba Muat Ulang</span>
      </button>
    </div>
  );
}
