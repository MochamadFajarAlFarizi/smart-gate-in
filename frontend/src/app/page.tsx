'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Eye,
  FileDown,
  Package,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  TrendingUp,
} from 'lucide-react';
import { CreateTicketModal } from '@/components/CreateTicketModal';
import { TicketDetailModal } from '@/components/TicketDetailModal';
import { fetchTickets, getGatePassDownloadUrl } from '@/lib/api';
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

  const completionRate =
    summary.total > 0 ? Math.round((summary.scanned_in / summary.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Monitoring Tiket
          </h1>
          <p className="text-sm text-slate-600">
            Pantau antrean muatan kontainer, buat tiket baru, dan unduh dokumen Gate Pass PDF ber-QR Code.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/scanner"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50"
          >
            <QrCode className="h-4 w-4 text-sky-600" />
            <span>Buka Scanner</span>
          </Link>
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            <span>Buat Tiket Baru</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Total Tiket</span>
            <Package className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{summary.total}</div>
          <div className="mt-1 text-xs text-slate-500">Seluruh dokumen muatan</div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-amber-700">
            <span>Pending</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-900">{summary.pending}</div>
          <div className="mt-1 text-xs text-amber-700">Menunggu scan gerbang</div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-emerald-700">
            <span>Scanned In</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-900">{summary.scanned_in}</div>
          <div className="mt-1 text-xs text-emerald-700">Sudah masuk TPS</div>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-sky-700">
            <span>Gate-In Rate</span>
            <TrendingUp className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-sky-900">{completionRate}%</div>
          <div className="mt-1 text-xs text-sky-700">Rasio realisasi masuk</div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1">
          {(['ALL', 'PENDING', 'SCANNED_IN'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setStatusFilter(tab);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'ALL' ? 'Semua' : tab}
            </button>
          ))}
        </div>

        <div className="flex flex-1 items-center gap-2 sm:max-w-md">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari kode tiket, kontainer, plat truk, sopir..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>
          <button
            type="button"
            onClick={loadTickets}
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            title="Segarkan data"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3.5">Kode Tiket</th>
                <th className="px-4 py-3.5">Kontainer</th>
                <th className="px-4 py-3.5">Truk &amp; Sopir</th>
                <th className="px-4 py-3.5">Jalur</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Waktu Masuk</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && tickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    Memuat data tiket...
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    Tidak ada tiket yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                tickets.map((ticket) => (
                  <tr key={ticket.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-slate-900">
                      {ticket.ticket_code}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-xs font-semibold text-slate-900">
                        {ticket.container_number}
                      </div>
                      <div className="max-w-[210px] truncate text-xs text-slate-500">
                        {ticket.cargo_description || '-'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-xs font-semibold text-slate-800">
                        {ticket.truck_plate}
                      </div>
                      <div className="text-xs text-slate-500">{ticket.driver_name}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                      {ticket.gate_lane}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          ticket.status === 'SCANNED_IN'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {ticket.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {ticket.scanned_in_at
                        ? new Date(ticket.scanned_in_at).toLocaleString('id-ID')
                        : '-'}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <a
                          href={getGatePassDownloadUrl(ticket.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          title="Unduh PDF Gate Pass"
                        >
                          <FileDown className="h-3.5 w-3.5 text-rose-600" />
                          <span>PDF</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => setDetailTicketId(ticket.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          title="Lihat detail & integration logs"
                        >
                          <Eye className="h-3.5 w-3.5 text-sky-600" />
                          <span>Detail</span>
                        </button>
                        {ticket.status === 'PENDING' && (
                          <Link
                            href={`/scanner?code=${encodeURIComponent(ticket.ticket_code)}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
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
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {tickets.map((ticket) => (
          <div key={ticket.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono text-xs font-bold text-slate-900">{ticket.ticket_code}</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-sky-700">
                  {ticket.container_number}
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  ticket.status === 'SCANNED_IN'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {ticket.status}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
              <div>
                <span className="text-slate-400">Truk:</span>{' '}
                <strong className="font-mono text-slate-800">{ticket.truck_plate}</strong>
              </div>
              <div>
                <span className="text-slate-400">Jalur:</span>{' '}
                <strong className="text-slate-800">{ticket.gate_lane}</strong>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400">Sopir:</span>{' '}
                <strong className="text-slate-800">{ticket.driver_name}</strong>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              <a
                href={getGatePassDownloadUrl(ticket.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <FileDown className="h-3.5 w-3.5 text-rose-600" />
                <span>PDF QR</span>
              </a>
              <button
                type="button"
                onClick={() => setDetailTicketId(ticket.id)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <Eye className="h-3.5 w-3.5 text-sky-600" />
                <span>Detail</span>
              </button>
              {ticket.status === 'PENDING' && (
                <Link
                  href={`/scanner?code=${encodeURIComponent(ticket.ticket_code)}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  <span>Scan</span>
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {lastPage > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <span>
            Halaman <strong>{page}</strong> dari <strong>{lastPage}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={page >= lastPage}
              onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
              className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40"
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
