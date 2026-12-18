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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#1C1917]">
            Scanner &amp; Validasi Gate-In
          </h1>
          <p className="mt-0.5 text-[13px] text-[#6F655F]">
            Pindai QR Code via kamera atau scanner barcode keyboard. Transaksi dilindungi pessimistic locking (anti double-scan).
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-lg border border-[#E2D9CE] bg-white px-4 py-2 text-[13px] font-medium text-[#3D342F] transition hover:bg-[#F7F3EE]"
        >
          Kembali ke Dashboard
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Scanner Console */}
        <div className="space-y-5 lg:col-span-2">
          <div className="overflow-hidden rounded-xl border border-[#EAE2D9] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE8E0] px-5 pt-3.5 pb-3 sm:pb-0">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => setMode('keyboard')}
                  className={`inline-flex items-center gap-1.5 border-b-2 pb-3 text-[13px] transition ${
                    mode === 'keyboard'
                      ? 'border-[#6B4235] font-semibold text-[#1C1917]'
                      : 'border-transparent font-medium text-[#786D66] hover:text-[#1C1917]'
                  }`}
                >
                  <Keyboard className="h-3.5 w-3.5" />
                  <span>Keyboard / Manual</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('camera')}
                  className={`inline-flex items-center gap-1.5 border-b-2 pb-3 text-[13px] transition ${
                    mode === 'camera'
                      ? 'border-[#6B4235] font-semibold text-[#1C1917]'
                      : 'border-transparent font-medium text-[#786D66] hover:text-[#1C1917]'
                  }`}
                >
                  <QrCode className="h-3.5 w-3.5" />
                  <span>Kamera QR</span>
                </button>
              </div>

              <div className="flex items-center gap-2 sm:pb-3">
                <select
                  value={gateLane}
                  onChange={(e) => setGateLane(e.target.value)}
                  className="rounded-lg border border-[#E7DFD6] bg-[#FAF8F5] px-2.5 py-1.5 font-mono text-xs font-medium text-[#1C1917] focus:border-[#6B4235] focus:outline-none"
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
                  className="w-36 rounded-lg border border-[#E7DFD6] bg-[#FAF8F5] px-2.5 py-1.5 text-xs text-[#1C1917] focus:border-[#6B4235] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="p-5">
              {mode === 'keyboard' ? (
                <form onSubmit={handleFormSubmit} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
                      Kode Tiket Gate-In
                    </label>
                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <div className="relative flex-1">
                        <ScanLine className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A7E77]" />
                        <input
                          ref={inputRef}
                          type="text"
                          value={ticketCode}
                          onChange={(e) => setTicketCode(e.target.value.toUpperCase())}
                          placeholder="Arahkan scanner barcode atau ketik GTI-..."
                          className="w-full rounded-lg border border-[#E2D9CE] bg-[#FAF8F5] py-2.5 pl-10 pr-4 font-mono text-sm font-medium uppercase text-[#1C1917] focus:border-[#6B4235] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={scanning || !ticketCode.trim()}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#6B4235] px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#573429] disabled:opacity-50"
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

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EFE8E0] bg-[#FAF8F5] px-3.5 py-2.5">
                    <span className="text-xs text-[#6F655F]">
                      Uji anti double-scan langsung (5 request paralel via{' '}
                      <code className="font-mono text-[#1C1917]">Promise.all</code>):
                    </span>
                    <button
                      type="button"
                      disabled={parallelTesting || !ticketCode.trim()}
                      onClick={handleParallelDoubleScanTest}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9B694] bg-white px-3 py-1.5 text-xs font-medium text-[#8C4E19] transition hover:bg-[#FDF7F0] disabled:opacity-50"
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
          </div>

          {/* Scan Result Feedback */}
          {outcome && (
            <div
              className={`rounded-xl border bg-white p-5 ${
                outcome.kind === 'success'
                  ? 'border-[#B8DEC9]'
                  : outcome.kind === 'duplicate'
                  ? 'border-[#E6C9A8]'
                  : 'border-[#E5B8B8]'
              }`}
            >
              <div className="flex items-start gap-3.5">
                {outcome.kind === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#1B7A58]" />
                ) : outcome.kind === 'duplicate' ? (
                  <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[#B46927]" />
                ) : (
                  <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-[#B91C1C]" />
                )}

                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2
                      className={`text-[15px] font-bold ${
                        outcome.kind === 'success'
                          ? 'text-[#145C42]'
                          : outcome.kind === 'duplicate'
                          ? 'text-[#8C4E19]'
                          : 'text-[#991B1B]'
                      }`}
                    >
                      {outcome.kind === 'success'
                        ? 'BERHASIL — GATE-IN VALID'
                        : outcome.kind === 'duplicate'
                        ? 'DITOLAK — SUDAH PERNAH DI-SCAN'
                        : 'GAGAL — TIKET TIDAK VALID'}
                    </h2>
                    <span className="font-mono text-xs font-medium text-[#786D66]">
                      HTTP {outcome.httpStatus}
                    </span>
                  </div>

                  <p className="mt-1 text-[13px] text-[#3D342F]">{outcome.message}</p>

                  {outcome.kind === 'success' && (
                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-[#EFE8E0] bg-[#FAF8F5] p-3.5 text-xs sm:grid-cols-4">
                      <div>
                        <span className="text-[#786D66]">Kontainer</span>
                        <div className="mt-0.5 font-mono font-semibold text-[#1C1917]">
                          {outcome.ticket.container_number}
                        </div>
                      </div>
                      <div>
                        <span className="text-[#786D66]">Plat Truk</span>
                        <div className="mt-0.5 font-mono font-semibold text-[#1C1917]">
                          {outcome.ticket.truck_plate}
                        </div>
                      </div>
                      <div>
                        <span className="text-[#786D66]">Sopir</span>
                        <div className="mt-0.5 font-semibold text-[#1C1917]">
                          {outcome.ticket.driver_name}
                        </div>
                      </div>
                      <div>
                        <span className="text-[#786D66]">Queue Worker</span>
                        <div className="mt-0.5 font-semibold text-[#1B7A58]">
                          Coarri + Barrier Terkirim
                        </div>
                      </div>
                    </div>
                  )}

                  {outcome.kind === 'duplicate' && outcome.ticket && (
                    <div className="mt-3 rounded-lg border border-[#F0DFCB] bg-[#FCF7F1] p-3 text-xs text-[#6F451F]">
                      Tiket <strong className="font-mono">{outcome.ticket.ticket_code}</strong> (Kontainer:{' '}
                      <strong className="font-mono">{outcome.ticket.container_number}</strong>) tercatat sudah masuk pada{' '}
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
                      className="text-xs font-medium text-[#6B4235] underline underline-offset-2 hover:text-[#573429]"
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
            <div className="rounded-xl border border-[#EAE2D9] bg-white p-5">
              <div className="mb-3 flex items-center justify-between border-b border-[#EFE8E0] pb-3">
                <h3 className="text-sm font-bold text-[#1C1917]">
                  Hasil Simulasi Concurrency (5 Request Paralel)
                </h3>
                <span className="font-mono text-xs font-medium text-[#574D47]">
                  {parallelResults.filter((r) => r.httpStatus === 200).length}x 200 OK &bull;{' '}
                  {parallelResults.filter((r) => r.httpStatus === 409).length}x 409 Conflict
                </span>
              </div>
              <div className="divide-y divide-[#F3EDE6]">
                {parallelResults.map((item) => (
                  <div
                    key={item.index}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      {item.httpStatus === 200 ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1B7A58]" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-[#B46927]" />
                      )}
                      <span className="font-semibold text-[#1C1917]">Worker #{item.index}</span>
                      <span className="text-[#574D47]">{item.message}</span>
                    </div>
                    <span
                      className={`font-mono font-semibold ${
                        item.httpStatus === 200 ? 'text-[#1B7A58]' : 'text-[#B46927]'
                      }`}
                    >
                      HTTP {item.httpStatus}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Quick Pick Pending Tickets */}
        <div className="rounded-xl border border-[#EAE2D9] bg-white p-5">
          <div className="mb-3 flex items-center justify-between border-b border-[#EFE8E0] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#1C1917]">Antrean Tiket Pending</h2>
              <p className="text-xs text-[#786D66]">Klik tiket untuk mengisi kode scanner</p>
            </div>
            <button
              type="button"
              onClick={loadPendingTickets}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7DFD6] text-[#574D47] hover:bg-[#FAF8F5]"
              title="Segarkan antrean"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingPending ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {pendingTickets.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E2D9CE] py-8 text-center text-xs text-[#786D66]">
              Tidak ada tiket berstatus Pending. Buat tiket baru di Dashboard.
            </div>
          ) : (
            <div className="space-y-2">
              {pendingTickets.map((t) => {
                const selected = ticketCode === t.ticket_code;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTicketCode(t.ticket_code)}
                    className={`w-full rounded-lg border p-3 text-left transition ${
                      selected
                        ? 'border-[#6B4235] bg-[#F6EFEA]'
                        : 'border-[#EAE2D9] bg-white hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#1C1917]">
                        {t.ticket_code}
                      </span>
                      <span className="font-mono text-[11px] font-medium text-[#786D66]">
                        {t.gate_lane}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-xs font-medium text-[#6B4235]">
                      {t.container_number}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#786D66]">
                      {t.truck_plate} &bull; {t.driver_name}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ScannerPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-[#786D66]">Memuat scanner...</div>}>
      <ScannerWorkspace />
    </Suspense>
  );
}
