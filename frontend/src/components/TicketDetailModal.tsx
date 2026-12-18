'use client';

import { useEffect, useState } from 'react';
import { FileText, Loader2, RefreshCw, X } from 'lucide-react';
import { downloadGatePassPdf, fetchTicketDetail } from '@/lib/api';
import type { Ticket } from '@/lib/types';

interface TicketDetailModalProps {
  ticketId: number | null;
  onClose: () => void;
}

export function TicketDetailModal({ ticketId, onClose }: TicketDetailModalProps) {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const loadDetail = async (id: number) => {
    setLoading(true);
    try {
      const res = await fetchTicketDetail(id);
      setTicket(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ticketId !== null) {
      loadDetail(ticketId);
    } else {
      setTicket(null);
    }
  }, [ticketId]);

  if (ticketId === null) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#EAE2D9] bg-white shadow-xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-[#EFE8E0] bg-white px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-[#1C1917]">Detail Tiket &amp; Integrasi</h2>
            <p className="font-mono text-xs text-[#786D66]">
              {ticket?.ticket_code ?? 'Memuat...'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {ticket && (
              <button
                type="button"
                onClick={() => loadDetail(ticket.id)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7DFD6] text-[#574D47] hover:bg-[#FAF8F5]"
                title="Segarkan detail"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#786D66] hover:bg-[#FAF8F5] hover:text-[#1C1917]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {loading && !ticket ? (
            <div className="flex items-center justify-center py-12 text-[#786D66]">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              <span>Memuat detail tiket...</span>
            </div>
          ) : ticket ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#EAE2D9] bg-[#FAF8F5] p-4 text-sm">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
                    Nomor Kontainer
                  </span>
                  <div className="mt-0.5 font-mono font-semibold text-[#1C1917]">
                    {ticket.container_number}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
                    Status
                  </span>
                  <div className="mt-0.5 text-xs font-medium">
                    {ticket.status === 'SCANNED_IN' ? (
                      <span className="inline-flex items-center gap-1.5 text-[#1B7A58]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#1B7A58]" />
                        <span>Scanned In</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[#B46927]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#B46927]" />
                        <span>Pending</span>
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
                    No. Polisi Truk
                  </span>
                  <div className="mt-0.5 font-mono font-semibold text-[#1C1917]">
                    {ticket.truck_plate}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
                    Nama Sopir
                  </span>
                  <div className="mt-0.5 font-semibold text-[#1C1917]">{ticket.driver_name}</div>
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
                    Jalur Gerbang
                  </span>
                  <div className="mt-0.5 font-mono font-medium text-[#3D342F]">
                    {ticket.gate_lane}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
                    Waktu Gate-In
                  </span>
                  <div className="mt-0.5 font-mono text-xs text-[#3D342F]">
                    {ticket.scanned_in_at
                      ? new Date(ticket.scanned_in_at).toLocaleString('id-ID')
                      : 'Belum Gate-In'}
                  </div>
                </div>
                <div className="col-span-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
                    Deskripsi Muatan
                  </span>
                  <div className="mt-0.5 text-[#3D342F]">{ticket.cargo_description || '-'}</div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1C1917]">
                  Log Integrasi Asinkron (Redis Queue)
                </h3>
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={async () => {
                    setDownloadingPdf(true);
                    try {
                      await downloadGatePassPdf(ticket.id, ticket.ticket_code);
                    } finally {
                      setDownloadingPdf(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B4235] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#573429] disabled:opacity-60"
                >
                  {downloadingPdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" />
                  )}
                  <span>{downloadingPdf ? 'Mengunduh...' : 'Unduh PDF Gate Pass'}</span>
                </button>
              </div>

              {!ticket.integration_logs || ticket.integration_logs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E2D9CE] py-8 text-center text-sm text-[#786D66]">
                  Belum ada log integrasi. Log Coarri &amp; Barrier Gate dibuat setelah tiket di-scan di gerbang.
                </div>
              ) : (
                <div className="space-y-3">
                  {ticket.integration_logs.map((log) => (
                    <div key={log.id} className="rounded-xl border border-[#EAE2D9] p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-semibold text-[#1C1917]">
                            {log.service_type}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 font-medium ${
                              log.status === 'SUCCESS'
                                ? 'text-[#1B7A58]'
                                : log.status === 'RETRYING'
                                ? 'text-[#B46927]'
                                : 'text-[#B91C1C]'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                log.status === 'SUCCESS'
                                  ? 'bg-[#1B7A58]'
                                  : log.status === 'RETRYING'
                                  ? 'bg-[#B46927]'
                                  : 'bg-[#B91C1C]'
                              }`}
                            />
                            <span>{log.status}</span>
                          </span>
                        </div>
                        <div className="font-mono text-[#786D66]">
                          HTTP {log.http_status ?? '-'} &bull; Retry: {log.retry_count} &bull;{' '}
                          {log.duration_ms ?? 0} ms
                        </div>
                      </div>
                      {log.error_message && (
                        <div className="mt-2 rounded-lg border border-[#E5B8B8] bg-[#FDF2F2] px-2.5 py-1.5 text-[#991B1B]">
                          {log.error_message}
                        </div>
                      )}
                      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <pre className="max-h-32 overflow-auto rounded-lg border border-[#EAE2D9] bg-[#FAF8F5] p-2.5 font-mono text-[11px] text-[#1C1917]">
                          {JSON.stringify(log.request_payload, null, 2)}
                        </pre>
                        <pre className="max-h-32 overflow-auto rounded-lg border border-[#EAE2D9] bg-[#FAF8F5] p-2.5 font-mono text-[11px] text-[#1C1917]">
                          {JSON.stringify(log.response_payload, null, 2)}
                        </pre>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
