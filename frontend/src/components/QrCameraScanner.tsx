'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff } from 'lucide-react';

interface QrCameraScannerProps {
  onDetected: (code: string) => void;
}

export function QrCameraScanner({ onDetected }: QrCameraScannerProps) {
  const [active, setActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const lastScannedRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const scannerRef = useRef<import('html5-qrcode').Html5Qrcode | null>(null);

  useEffect(() => {
    let cancelled = false;

    const startScanner = async () => {
      if (!active) return;
      setCameraError(null);

      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        if (cancelled) return;

        const instance = new Html5Qrcode('qr-reader-region');
        scannerRef.current = instance;

        await instance.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            const cleaned = decodedText.trim().toUpperCase();
            const now = Date.now();
            if (
              cleaned === lastScannedRef.current.code &&
              now - lastScannedRef.current.at < 2500
            ) {
              return;
            }
            lastScannedRef.current = { code: cleaned, at: now };
            onDetected(cleaned);
          },
          () => {
            // Ignore per-frame decode misses
          }
        );
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err instanceof Error
              ? `Kamera tidak tersedia atau izin ditolak: ${err.message}`
              : 'Kamera tidak tersedia pada perangkat ini.'
          );
          setActive(false);
        }
      }
    };

    startScanner();

    return () => {
      cancelled = true;
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (instance) {
        instance
          .stop()
          .then(() => instance.clear())
          .catch(() => {});
      }
    };
  }, [active, onDetected]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-600">
          Gunakan kamera perangkat untuk memindai QR Code pada Gate Pass PDF.
        </p>
        <button
          type="button"
          onClick={() => setActive((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            active
              ? 'bg-rose-600 text-white hover:bg-rose-500'
              : 'bg-sky-600 text-white hover:bg-sky-500'
          }`}
        >
          {active ? (
            <>
              <CameraOff className="h-3.5 w-3.5" />
              <span>Matikan Kamera</span>
            </>
          ) : (
            <>
              <Camera className="h-3.5 w-3.5" />
              <span>Aktifkan Kamera</span>
            </>
          )}
        </button>
      </div>

      {cameraError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {cameraError}
        </div>
      )}

      <div
        id="qr-reader-region"
        className={`overflow-hidden rounded-xl border border-slate-200 bg-slate-900 ${
          active ? 'min-h-[260px]' : 'flex min-h-[160px] items-center justify-center'
        }`}
      >
        {!active && (
          <div className="px-4 text-center text-xs text-slate-400">
            Klik &ldquo;Aktifkan Kamera&rdquo; untuk mulai memindai QR Code, atau gunakan mode Keyboard Scanner.
          </div>
        )}
      </div>
    </div>
  );
}
