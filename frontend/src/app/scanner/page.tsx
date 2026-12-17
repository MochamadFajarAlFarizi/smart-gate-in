'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Keyboard,
  Loader2,
  QrCode,
  RefreshCw,
  ScanLine,
  ShieldAlert,
  XCircle,
  Zap,
} from 'lucide-react';
import { QrCameraScanner } from '@/components/QrCameraScanner';
import { fetchTickets, scanGateTicket } from '@/lib/api';
import type { Ticket } from '@/lib/types';

type ScanOutcome =
  | {
      kind: 'success';
      httpStatus: number;
      message: string;
      ticket: Ticket;
    }
  | {
      kind: 'duplicate';
      httpStatus: number;
      message: string;
      ticket?: Partial<Ticket>;
    }
  | {
      kind: 'error';
      httpStatus: number;
      message: string;
    };

interface ParallelResultItem {
  index: number;
  httpStatus: number;
  success: boolean;
  message: string;
}

function ScannerWorkspace() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get('code') ?? '';

  const [mode, setMode] = useState<'keyboard' | 'camera'>('keyboard');
  const [ticketCode, setTicketCode] = useState(initialCode);
  const [gateLane, setGateLane] = useState('GATE-01');
  const [scannedBy, setScannedBy] = useState('Petugas Gate 01');
  const [scanning, setScanning] = useState(false);
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);
  const [pendingTickets, setPendingTickets] = useState<Ticket[]>([]);
  const [loadingPending, setLoadingPending] = useState(false);
  const [parallelTesting, setParallelTesting] = useState(false);
  const [parallelResults, setParallelResults] = useState<ParallelResultItem[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);

  const loadPendingTickets = useCallback(async () => {
    setLoadingPending(true);
    try {
      const res = await fetchTickets({ status: 'PENDING', per_page: 8 });
      setPendingTickets(res.data);
    } catch {
      // ignore background list error
    } finally {
      setLoadingPending(false);
    }
  }, []);

  useEffect(() => {
    loadPendingTickets();
  }, [loadPendingTickets]);

  useEffect(() => {
    if (mode === 'keyboard') {
      inputRef.current?.focus();
    }
  }, [mode]);

  const executeScan = useCallback(
    async (codeToScan: string) => {
      const normalized = codeToScan.trim().toUpperCase();
      if (!normalized) return;

      setScanning(true);
      setOutcome(null);
      setParallelResults([]);

      try {
        const { httpStatus, envelope } = await scanGateTicket({
          ticket_code: normalized,
          gate_lane: gateLane,
          scanned_by: scannedBy,
        });

        if (httpStatus >= 200 && httpStatus < 300 && envelope.success) {
          setOutcome({
            kind: 'success',
            httpStatus,
            message: envelope.message,
            ticket: envelope.data,
          });
          loadPendingTickets();
        } else if (httpStatus === 409) {
          setOutcome({
            kind: 'duplicate',
            httpStatus,
            message: envelope.message,
            ticket: envelope.data,
          });
        } else {
          setOutcome({
            kind: 'error',
            httpStatus,
            message: envelope.message || 'Validasi Gate-In ditolak.',
          });
        }
      } catch (err) {
        setOutcome({
          kind: 'error',
          httpStatus: 0,
          message: err instanceof Error ? err.message : 'Gagal menghubungi server.',
        });
      } finally {
        setScanning(false);
      }
    },
    [gateLane, scannedBy, loadPendingTickets]
  );

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeScan(ticketCode);
  };

  const handleParallelDoubleScanTest = async () => {
    const normalized = ticketCode.trim().toUpperCase();
    if (!normalized) return;

    setParallelTesting(true);
    setParallelResults([]);
    setOutcome(null);

    try {
      const requests = Array.from({ length: 5 }, (_, idx) =>
        scanGateTicket({
          ticket_code: normalized,
          gate_lane: gateLane,
          scanned_by: `${scannedBy} #${idx + 1}`,
        }).then((res) => ({
          index: idx + 1,
          httpStatus: res.httpStatus,
          success: res.envelope.success,
          message: res.envelope.message,
        }))
      );

      const results = await Promise.all(requests);
      setParallelResults(results);
      loadPendingTickets();
    } finally {
      setParallelTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Scanner &amp; Validasi Gate-In
        </h1>
        <p className="text-sm text-slate-600">
          Pindai QR Code via kamera atau scanner barcode keyboard. Transaksi dilindungi pessimistic locking (anti double-scan).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Scanner Console */}
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setMode('keyboard')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    mode === 'keyboard'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Keyboard className="h-3.5 w-3.5" />
                  <span>Keyboard / Manual</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('camera')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    mode === 'camera'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <QrCode className="h-3.5 w-3.5" />
                  <span>Kamera QR</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={gateLane}
                  onChange={(e) => setGateLane(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                >
                  <option value="GATE-01">GATE-01</option>
                  <option value="GATE-02">GATE-02</option>
                  <option value="GATE-03">GATE-03</option>
                  <option value="GATE-04">GATE-04</option>
                </select>
                <input
                  type="text"
                  value={scannedBy}
                  onChange={(e) => setScannedBy(e.target.value)}
                  placeholder="Nama Petugas"
                  className="w-36 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800"
                />
              </div>
            </div>

            {mode === 'keyboard' ? (
              <form onSubmit={handleFormSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Kode Tiket Gate-In
                  </label>
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <div className="relative flex-1">
                      <ScanLine className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        ref={inputRef}
                        type="text"
                        value={ticketCode}
                        onChange={(e) => setTicketCode(e.target.value.toUpperCase())}
                        placeholder="Arahkan scanner barcode atau ketik GTI-..."
                        className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 font-mono text-sm font-bold uppercase text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={scanning || !ticketCode.trim()}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                    >
                      {scanning ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ScanLine className="h-4 w-4" />
                      )}
                      <span>Validasi Gate-In</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3.5 py-2.5">
                  <span className="text-xs text-slate-600">
                    Uji anti double-scan langsung dari UI (5 request paralel via <code>Promise.all</code>):
                  </span>
                  <button
                    type="button"
                    disabled={parallelTesting || !ticketCode.trim()}
                    onClick={handleParallelDoubleScanTest}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
                  >
                    {parallelTesting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Zap className="h-3.5 w-3.5" />
                    )}
                    <span>Simulasi Double-Scan Paralel (5x)</span>
                  </button>
                </div>
              </form>
            ) : (
              <QrCameraScanner
                onDetected={(code) => {
                  setTicketCode(code);
                  executeScan(code);
                }}
              />
            )}
          </div>

          {/* Scan Result Feedback */}
          {outcome && (
            <div
              className={`rounded-2xl border p-5 shadow-sm ${
                outcome.kind === 'success'
                  ? 'border-emerald-300 bg-emerald-50'
                  : outcome.kind === 'duplicate'
                  ? 'border-amber-300 bg-amber-50'
                  : 'border-rose-300 bg-rose-50'
              }`}
            >
              <div className="flex items-start gap-3.5">
                {outcome.kind === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-600" />
                ) : outcome.kind === 'duplicate' ? (
                  <ShieldAlert className="mt-0.5 h-7 w-7 shrink-0 text-amber-600" />
                ) : (
                  <XCircle className="mt-0.5 h-7 w-7 shrink-0 text-rose-600" />
                )}

                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2
                      className={`text-base font-bold ${
                        outcome.kind === 'success'
                          ? 'text-emerald-900'
                          : outcome.kind === 'duplicate'
                          ? 'text-amber-900'
                          : 'text-rose-900'
                      }`}
                    >
                      {outcome.kind === 'success'
                        ? 'BERHASIL — GATE-IN VALID'
                        : outcome.kind === 'duplicate'
                        ? 'DITOLAK — SUDAH PERNAH DI-SCAN'
                        : 'GAGAL — TIKET TIDAK VALID'}
                    </h2>
                    <span className="rounded-full bg-white/80 px-2.5 py-0.5 font-mono text-xs font-bold text-slate-700">
                      HTTP {outcome.httpStatus}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-slate-800">{outcome.message}</p>

                  {outcome.kind === 'success' && (
                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-white/90 p-3.5 text-xs sm:grid-cols-4">
                      <div>
                        <span className="text-slate-500">Kontainer</span>
                        <div className="font-mono font-bold text-slate-900">
                          {outcome.ticket.container_number}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-500">Plat Truk</span>
                        <div className="font-mono font-bold text-slate-900">
                          {outcome.ticket.truck_plate}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-500">Sopir</span>
                        <div className="font-semibold text-slate-900">
                          {outcome.ticket.driver_name}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-500">Queue Worker</span>
                        <div className="font-semibold text-emerald-700">
                          Coarri + Barrier Dispatched
                        </div>
                      </div>
                    </div>
                  )}

                  {outcome.kind === 'duplicate' && outcome.ticket && (
                    <div className="mt-3 rounded-xl bg-white/90 p-3 text-xs text-amber-900">
                      Tiket <strong>{outcome.ticket.ticket_code}</strong> (Kontainer:{' '}
                      <strong>{outcome.ticket.container_number}</strong>) tercatat sudah masuk pada{' '}
                      <strong>
                        {outcome.ticket.scanned_in_at
                          ? new Date(outcome.ticket.scanned_in_at).toLocaleString('id-ID')
                          : '-'}
                      </strong>
                      .
                    </div>
                  )}

                  <div className="mt-3">
                    <Link
                      href="/logs"
                      className="text-xs font-semibold text-sky-700 underline hover:text-sky-600"
                    >
                      Lihat status pengiriman webhook Coarri &amp; Barrier Gate &rarr;
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Parallel Test Results */}
          {parallelResults.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Hasil Simulasi Concurrency (5 Request Paralel)
                </h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {parallelResults.filter((r) => r.httpStatus === 200).length}x 200 OK &bull;{' '}
                  {parallelResults.filter((r) => r.httpStatus === 409).length}x 409 Conflict
                </span>
              </div>
              <div className="space-y-2">
                {parallelResults.map((item) => (
                  <div
                    key={item.index}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                      item.httpStatus === 200
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {item.httpStatus === 200 ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                      )}
                      <span className="font-semibold">Worker #{item.index}</span>
                      <span className="text-slate-700">{item.message}</span>
                    </div>
                    <span className="font-mono font-bold">HTTP {item.httpStatus}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Quick Pick Pending Tickets */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Antrean Tiket PENDING</h2>
              <p className="text-xs text-slate-500">Klik tiket untuk mengisi kode scanner</p>
            </div>
            <button
              type="button"
              onClick={loadPendingTickets}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"
              title="Segarkan antrean"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingPending ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {pendingTickets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
              Tidak ada tiket berstatus PENDING. Buat tiket baru di Dashboard.
            </div>
          ) : (
            <div className="space-y-2">
              {pendingTickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTicketCode(t.ticket_code)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    ticketCode === t.ticket_code
                      ? 'border-sky-500 bg-sky-50/70 ring-1 ring-sky-500'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {t.ticket_code}
                    </span>
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                      {t.gate_lane}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-xs text-sky-700">{t.container_number}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {t.truck_plate} &bull; {t.driver_name}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ScannerPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-slate-500">Memuat scanner...</div>}>
      <ScannerWorkspace />
    </Suspense>
  );
}
