'use client';

import { useEffect, useState } from 'react';
import { FileDown, Loader2, RefreshCw, X } from 'lucide-react';
import { fetchTicketDetail, getGatePassDownloadUrl } from '@/lib/api';
import type { Ticket } from '@/lib/types';

interface TicketDetailModalProps {
  ticketId: number | null;
  onClose: () => void;
}

export function TicketDetailModal({ ticketId, onClose }: TicketDetailModalProps) {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(false);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Detail Tiket &amp; Integrasi</h2>
            <p className="font-mono text-xs text-slate-500">
              {ticket?.ticket_code ?? 'Memuat...'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {ticket && (
              <button
                type="button"
                onClick={() => loadDetail(ticket.id)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                title="Segarkan detail"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {loading && !ticket ? (
            <div className="flex items-center justify-center py-12 text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              <span>Memuat detail tiket...</span>
            </div>
          ) : ticket ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <div>
                  <span className="text-xs font-medium text-slate-500">Nomor Kontainer</span>
                  <div className="font-mono font-bold text-slate-900">{ticket.container_number}</div>
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500">Status</span>
                  <div>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        ticket.status === 'SCANNED_IN'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ticket.status}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500">No. Polisi Truk</span>
                  <div className="font-mono font-semibold text-slate-900">{ticket.truck_plate}</div>
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500">Nama Sopir</span>
                  <div className="font-semibold text-slate-900">{ticket.driver_name}</div>
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500">Jalur Gerbang</span>
                  <div className="font-medium text-slate-800">{ticket.gate_lane}</div>
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500">Waktu Gate-In</span>
                  <div className="text-slate-800">
                    {ticket.scanned_in_at
                      ? new Date(ticket.scanned_in_at).toLocaleString('id-ID')
                      : 'Belum Gate-In'}
                  </div>
                </div>
                <div className="col-span-2">
                  <span className="text-xs font-medium text-slate-500">Deskripsi Muatan</span>
                  <div className="text-slate-800">{ticket.cargo_description || '-'}</div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Log Integrasi Asinkron (Redis Queue)</h3>
                <a
                  href={getGatePassDownloadUrl(ticket.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>Unduh PDF Gate Pass</span>
                </a>
              </div>

              {!ticket.integration_logs || ticket.integration_logs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
                  Belum ada log integrasi. Log Coarri &amp; Barrier Gate dibuat setelah tiket di-scan di gerbang.
                </div>
              ) : (
                <div className="space-y-3">
                  {ticket.integration_logs.map((log) => (
                    <div key={log.id} className="rounded-xl border border-slate-200 p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{log.service_type}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-semibold ${
                              log.status === 'SUCCESS'
                                ? 'bg-emerald-100 text-emerald-800'
                                : log.status === 'RETRYING'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {log.status}
                          </span>
                        </div>
                        <div className="text-slate-500">
                          HTTP {log.http_status ?? '-'} &bull; Retry: {log.retry_count} &bull;{' '}
                          {log.duration_ms ?? 0} ms
                        </div>
                      </div>
                      {log.error_message && (
                        <div className="mt-2 rounded bg-rose-50 px-2.5 py-1.5 text-rose-700">
                          {log.error_message}
                        </div>
                      )}
                      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <pre className="max-h-32 overflow-auto rounded bg-slate-900 p-2 text-[11px] text-slate-100">
                          {JSON.stringify(log.request_payload, null, 2)}
                        </pre>
                        <pre className="max-h-32 overflow-auto rounded bg-slate-100 p-2 text-[11px] text-slate-800">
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
