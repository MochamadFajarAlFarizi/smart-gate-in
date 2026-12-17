'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { fetchIntegrationLogs } from '@/lib/api';
import type { IntegrationLog } from '@/lib/types';

export default function IntegrationLogsPage() {
  const [logs, setLogs] = useState<IntegrationLog[]>([]);
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchIntegrationLogs({
        service_type: serviceFilter,
        status: statusFilter,
        per_page: 25,
      });
      setLogs(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat log integrasi.');
    } finally {
      setLoading(false);
    }
  }, [serviceFilter, statusFilter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(loadLogs, 3000);
    return () => clearInterval(interval);
  }, [autoRefresh, loadLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Integration Logs (Redis Queue)
          </h1>
          <p className="text-sm text-slate-600">
            Riwayat pengiriman asinkron webhook laporan Coarri &amp; pemicu Automatic Barrier Gate beserta retry count.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAutoRefresh((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              autoRefresh
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Activity className={`h-3.5 w-3.5 ${autoRefresh ? 'animate-pulse' : ''}`} />
            <span>{autoRefresh ? 'Auto-Refresh: ON (3s)' : 'Auto-Refresh: OFF'}</span>
          </button>

          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-slate-500">Service:</span>
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-800"
          >
            <option value="ALL">Semua Service</option>
            <option value="COARRI_WEBHOOK">COARRI_WEBHOOK</option>
            <option value="BARRIER_GATE">BARRIER_GATE</option>
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-slate-500">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-800"
          >
            <option value="ALL">Semua Status</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="RETRYING">RETRYING</option>
            <option value="FAILED">FAILED</option>
            <option value="PENDING">PENDING</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {loading && logs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
            Memuat log integrasi...
          </div>
        ) : logs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
            Belum ada log integrasi untuk filter ini.
          </div>
        ) : (
          logs.map((log) => {
            const expanded = expandedId === log.id;
            return (
              <div
                key={log.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : log.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50/70"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        log.status === 'SUCCESS'
                          ? 'bg-emerald-100 text-emerald-800'
                          : log.status === 'RETRYING'
                          ? 'bg-amber-100 text-amber-800'
                          : log.status === 'FAILED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {log.status}
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {log.service_type}
                    </span>
                    {log.ticket_code && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
                        {log.ticket_code}
                      </span>
                    )}
                    {log.container_number && (
                      <span className="font-mono text-xs text-sky-700">{log.container_number}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span>HTTP {log.http_status ?? '-'}</span>
                    <span
                      className={`rounded px-2 py-0.5 font-semibold ${
                        log.retry_count > 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      Retry: {log.retry_count}
                    </span>
                    <span>{log.duration_ms ?? 0} ms</span>
                    <span>{new Date(log.updated_at).toLocaleTimeString('id-ID')}</span>
                    {expanded ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-slate-100 bg-slate-50/70 p-5 text-xs">
                    <div className="mb-3 text-slate-600">
                      <strong>Endpoint:</strong> <code className="font-mono">{log.endpoint}</code>
                    </div>
                    {log.error_message && (
                      <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
                        {log.error_message}
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      <div>
                        <div className="mb-1 font-semibold uppercase tracking-wide text-slate-500">
                          Request Payload
                        </div>
                        <pre className="max-h-56 overflow-auto rounded-xl bg-slate-900 p-3 text-[11px] text-slate-100">
                          {JSON.stringify(log.request_payload, null, 2)}
                        </pre>
                      </div>
                      <div>
                        <div className="mb-1 font-semibold uppercase tracking-wide text-slate-500">
                          Response Payload
                        </div>
                        <pre className="max-h-56 overflow-auto rounded-xl border border-slate-200 bg-white p-3 text-[11px] text-slate-800">
                          {JSON.stringify(log.response_payload, null, 2)}
                        </pre>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
