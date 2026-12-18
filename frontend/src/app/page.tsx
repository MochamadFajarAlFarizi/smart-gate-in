'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, FileText, Loader2, Plus, QrCode, RefreshCw, Search } from 'lucide-react';
import { CreateTicketModal } from '@/components/CreateTicketModal';
import { TicketDetailModal } from '@/components/TicketDetailModal';
import { downloadGatePassPdf, fetchTickets } from '@/lib/api';
import type { Ticket, TicketSummary } from '@/lib/types';

export default function DashboardPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [summary, setSummary] = useState<TicketSummary>({ total: 0, pending: 0, scanned_in: 0 });
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'SCANNED_IN'>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [detailTicketId, setDetailTicketId] = useState<number | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchTickets({
        status: statusFilter,
        search: debouncedSearch,
        page,
        per_page: 10,
      });
      setTickets(res.data);
      if (res.meta?.summary) {
        setSummary(res.meta.summary);
      }
      setLastPage(res.meta?.last_page ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar tiket.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, page]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleDownloadPdf = async (ticket: Ticket) => {
    setDownloadingId(ticket.id);
    setError(null);
    try {
      await downloadGatePassPdf(ticket.id, ticket.ticket_code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunduh PDF Gate Pass.');
    } finally {
      setDownloadingId(null);
    }
  };

  const completionRate =
    summary.total > 0 ? Math.round((summary.scanned_in / summary.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#1C1917]">
            Dashboard Monitoring Tiket
          </h1>
          <p className="mt-0.5 text-[13px] text-[#6F655F]">
            Pantau antrean muatan kontainer, buat tiket baru, dan unduh dokumen Gate Pass PDF ber-QR Code.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/scanner"
            className="inline-flex items-center gap-2 rounded-lg border border-[#E2D9CE] bg-white px-4 py-2 text-[13px] font-medium text-[#3D342F] transition hover:bg-[#F7F3EE]"
          >
            <QrCode className="h-4 w-4 text-[#6B4235]" />
            <span>Buka Scanner</span>
          </Link>
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#6B4235] px-4 py-2 text-[13px] font-medium text-white transition hover:bg-[#573429]"
          >
            <Plus className="h-4 w-4" />
            <span>Buat Tiket Baru</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#EAE2D9] bg-white px-5 py-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
            TOTAL TIKET
          </div>
          <div className="mt-1.5 text-[28px] font-bold leading-none text-[#1C1917]">
            {summary.total}
          </div>
          <div className="mt-2 text-xs text-[#786D66]">Seluruh dokumen muatan</div>
        </div>

        <div className="rounded-xl border border-[#EAE2D9] bg-white px-5 py-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#B46927]">
            PENDING
          </div>
          <div className="mt-1.5 text-[28px] font-bold leading-none text-[#1C1917]">
            {summary.pending}
          </div>
          <div className="mt-2 text-xs text-[#786D66]">Menunggu scan gerbang</div>
        </div>

        <div className="rounded-xl border border-[#EAE2D9] bg-white px-5 py-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1B7A58]">
            SCANNED IN
          </div>
          <div className="mt-1.5 text-[28px] font-bold leading-none text-[#1C1917]">
            {summary.scanned_in}
          </div>
          <div className="mt-2 text-xs text-[#786D66]">Sudah masuk TPS</div>
        </div>

        <div className="rounded-xl border border-[#EAE2D9] bg-white px-5 py-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
            GATE-IN RATE
          </div>
          <div className="mt-1.5 text-[28px] font-bold leading-none text-[#1C1917]">
            {completionRate}%
          </div>
          <div className="mt-2 text-xs text-[#786D66]">Rasio realisasi masuk</div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#E5B8B8] bg-[#FDF2F2] px-4 py-3 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Main Table Panel */}
      <div className="overflow-hidden rounded-xl border border-[#EAE2D9] bg-white">
        {/* Tabs + Search Bar */}
        <div className="flex flex-col gap-3 border-b border-[#EFE8E0] px-5 pt-3.5 pb-3 sm:flex-row sm:items-center sm:justify-between sm:pb-0">
          <div className="flex items-center gap-6">
            {(
              [
                { key: 'ALL', label: `Semua (${summary.total})` },
                { key: 'PENDING', label: `Pending (${summary.pending})` },
                { key: 'SCANNED_IN', label: `Scanned In (${summary.scanned_in})` },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setPage(1);
                  }}
                  className={`border-b-2 pb-3 text-[13px] transition ${
                    active
                      ? 'border-[#6B4235] font-semibold text-[#1C1917]'
                      : 'border-transparent font-medium text-[#786D66] hover:text-[#1C1917]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 sm:pb-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A7E77]" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari kode tiket, kontainer, plat truk, sopir..."
                className="w-full rounded-lg border border-[#E7DFD6] bg-[#FAF8F5] py-1.5 pl-8 pr-3 text-xs text-[#1C1917] placeholder:text-[#9A8F87] focus:border-[#6B4235] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={loadTickets}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7DFD6] bg-white text-[#574D47] transition hover:bg-[#FAF8F5]"
              title="Segarkan data"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead className="border-b border-[#EFE8E0] text-[11px] font-semibold uppercase tracking-wider text-[#8A7E77]">
              <tr>
                <th className="px-5 py-3">Kode Tiket</th>
                <th className="px-4 py-3">Kontainer</th>
                <th className="px-4 py-3">Truk &amp; Sopir</th>
                <th className="px-4 py-3">Jalur</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Waktu Masuk</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EDE6] text-[13px]">
              {loading && tickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-[#786D66]">
                    Memuat data tiket...
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-[#786D66]">
                    Tidak ada tiket yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                tickets.map((ticket) => (
                  <tr key={ticket.id} className="transition hover:bg-[#FCFBF9]">
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-medium text-[#1C1917]">
                      {ticket.ticket_code}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-xs font-medium text-[#1C1917]">
                        {ticket.container_number}
                      </div>
                      <div className="mt-0.5 max-w-[180px] text-xs leading-snug text-[#786D66]">
                        {ticket.cargo_description || '-'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-xs font-semibold text-[#1C1917]">
                        {ticket.truck_plate}
                      </div>
                      <div className="mt-0.5 text-xs text-[#786D66]">{ticket.driver_name}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-[#574D47]">
                      {ticket.gate_lane}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs font-medium">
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
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-[#574D47]">
                      {ticket.scanned_in_at
                        ? new Date(ticket.scanned_in_at).toLocaleString('id-ID')
                        : '-'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <div className="flex items-center justify-end gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(ticket)}
                          disabled={downloadingId === ticket.id}
                          className="inline-flex items-center gap-1 font-medium text-[#4A403A] hover:text-[#6B4235] disabled:opacity-50"
                          title="Unduh PDF Gate Pass"
                        >
                          {downloadingId === ticket.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6B4235]" />
                          ) : (
                            <FileText className="h-3.5 w-3.5 text-[#786D66]" />
                          )}
                          <span>PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailTicketId(ticket.id)}
                          className="inline-flex items-center gap-1 font-medium text-[#4A403A] hover:text-[#6B4235]"
                          title="Lihat detail & integration logs"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#786D66]" />
                          <span>Detail</span>
                        </button>
                        {ticket.status === 'PENDING' && (
                          <Link
                            href={`/scanner?code=${encodeURIComponent(ticket.ticket_code)}`}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#6B4235] px-2.5 py-1 font-medium text-white transition hover:bg-[#573429]"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            <span>Scan</span>
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="divide-y divide-[#F3EDE6] md:hidden">
          {tickets.map((ticket) => (
            <div key={ticket.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-xs font-semibold text-[#1C1917]">
                    {ticket.ticket_code}
                  </div>
                  <div className="mt-0.5 font-mono text-xs font-medium text-[#6B4235]">
                    {ticket.container_number}
                  </div>
                </div>
                {ticket.status === 'SCANNED_IN' ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B7A58]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#1B7A58]" />
                    <span>Scanned In</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B46927]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B46927]" />
                    <span>Pending</span>
                  </span>
                )}
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-xs text-[#6F655F]">
                <div>
                  Truk: <strong className="font-mono text-[#1C1917]">{ticket.truck_plate}</strong>
                </div>
                <div>
                  Jalur: <strong className="font-mono text-[#1C1917]">{ticket.gate_lane}</strong>
                </div>
                <div className="col-span-2">
                  Sopir: <strong className="text-[#1C1917]">{ticket.driver_name}</strong>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(ticket)}
                  disabled={downloadingId === ticket.id}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E2D9CE] px-3 py-1.5 text-xs font-medium text-[#3D342F] disabled:opacity-50"
                >
                  {downloadingId === ticket.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" />
                  )}
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTicketId(ticket.id)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E2D9CE] px-3 py-1.5 text-xs font-medium text-[#3D342F]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Detail</span>
                </button>
                {ticket.status === 'PENDING' && (
                  <Link
                    href={`/scanner?code=${encodeURIComponent(ticket.ticket_code)}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#6B4235] px-3 py-1.5 text-xs font-medium text-white"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    <span>Scan</span>
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pagination */}
      {lastPage > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-[#EAE2D9] bg-white px-5 py-3 text-xs text-[#6F655F]">
          <span>
            Halaman <strong className="text-[#1C1917]">{page}</strong> dari{' '}
            <strong className="text-[#1C1917]">{lastPage}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[#E2D9CE] px-3 py-1.5 font-medium text-[#3D342F] disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= lastPage}
              onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
              className="rounded-lg border border-[#E2D9CE] px-3 py-1.5 font-medium text-[#3D342F] disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}

      <CreateTicketModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={() => {
          setPage(1);
          loadTickets();
        }}
      />

      <TicketDetailModal
        ticketId={detailTicketId}
        onClose={() => setDetailTicketId(null)}
      />
    </div>
  );
}
