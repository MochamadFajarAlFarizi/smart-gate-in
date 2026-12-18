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

  const statusTextColor = (status: IntegrationLog['status']) => {
    switch (status) {
      case 'SUCCESS':
        return 'text-[#1B7A58]';
      case 'RETRYING':
        return 'text-[#B46927]';
      case 'FAILED':
        return 'text-[#B91C1C]';
      default:
        return 'text-[#786D66]';
    }
  };

  const statusDotColor = (status: IntegrationLog['status']) => {
    switch (status) {
      case 'SUCCESS':
        return 'bg-[#1B7A58]';
      case 'RETRYING':
        return 'bg-[#B46927]';
      case 'FAILED':
        return 'bg-[#B91C1C]';
      default:
        return 'bg-[#8A7E77]';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#1C1917]">
            Integration Logs (Redis Queue)
          </h1>
          <p className="mt-0.5 text-[13px] text-[#6F655F]">
            Riwayat pengiriman asinkron webhook laporan Coarri &amp; pemicu Automatic Barrier Gate beserta retry count.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAutoRefresh((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[13px] font-medium transition ${
              autoRefresh
                ? 'border-[#1B7A58] bg-[#F1F8F5] text-[#145C42]'
                : 'border-[#E2D9CE] bg-white text-[#3D342F] hover:bg-[#F7F3EE]'
            }`}
          >
            <Activity className={`h-3.5 w-3.5 ${autoRefresh ? 'animate-pulse' : ''}`} />
            <span>{autoRefresh ? 'Auto-Refresh: ON (3s)' : 'Auto-Refresh: OFF'}</span>
          </button>

          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B4235] px-4 py-2 text-[13px] font-medium text-white transition hover:bg-[#573429]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#E5B8B8] bg-[#FDF2F2] px-4 py-3 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[#EAE2D9] bg-white">
        {/* Filter Header */}
        <div className="flex flex-col gap-3 border-b border-[#EFE8E0] px-5 pt-3.5 pb-3 sm:flex-row sm:items-center sm:justify-between sm:pb-0">
          <div className="flex items-center gap-6">
            {(
              [
                { key: 'ALL', label: 'Semua Service' },
                { key: 'COARRI_WEBHOOK', label: 'Coarri Webhook' },
                { key: 'BARRIER_GATE', label: 'Barrier Gate' },
              ] as const
            ).map((tab) => {
              const active = serviceFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setServiceFilter(tab.key)}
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

          <div className="flex items-center gap-2 text-xs sm:pb-3">
            <span className="font-medium text-[#786D66]">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[#E7DFD6] bg-[#FAF8F5] px-2.5 py-1.5 font-medium text-[#1C1917] focus:border-[#6B4235] focus:outline-none"
            >
              <option value="ALL">Semua Status</option>
              <option value="SUCCESS">Success</option>
              <option value="RETRYING">Retrying</option>
              <option value="FAILED">Failed</option>
              <option value="PENDING">Pending</option>
            </select>
          </div>
        </div>

        {/* Logs List */}
        {loading && logs.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#786D66]">
            Memuat log integrasi...
          </div>
        ) : logs.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#786D66]">
            Belum ada log integrasi untuk filter ini.
          </div>
        ) : (
          <div className="divide-y divide-[#F3EDE6]">
            {logs.map((log) => {
              const expanded = expandedId === log.id;
              return (
                <div key={log.id}>
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : log.id)}
                    className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-left transition hover:bg-[#FCFBF9]"
                  >
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <span
                        className={`inline-flex w-20 items-center gap-1.5 font-medium ${statusTextColor(
                          log.status
                        )}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${statusDotColor(log.status)}`} />
                        <span>{log.status}</span>
                      </span>

                      <span className="font-mono font-semibold text-[#1C1917]">
                        {log.service_type}
                      </span>

                      {log.ticket_code && (
                        <span className="font-mono text-[#574D47]">{log.ticket_code}</span>
                      )}

                      {log.container_number && (
                        <span className="font-mono text-[#6B4235]">{log.container_number}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-5 font-mono text-xs text-[#6F655F]">
                      <span>HTTP {log.http_status ?? '-'}</span>
                      <span className={log.retry_count > 0 ? 'font-semibold text-[#B46927]' : ''}>
                        Retry: {log.retry_count}
                      </span>
                      <span>{log.duration_ms ?? 0} ms</span>
                      <span>{new Date(log.updated_at).toLocaleTimeString('id-ID')}</span>
                      {expanded ? (
                        <ChevronUp className="h-4 w-4 text-[#8A7E77]" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#8A7E77]" />
                      )}
                    </div>
                  </button>

                  {expanded && (
                    <div className="border-t border-[#EFE8E0] bg-[#FAF8F5] px-5 py-4 text-xs">
                      <div className="mb-3 text-[#574D47]">
                        <strong className="text-[#1C1917]">Endpoint:</strong>{' '}
                        <code className="font-mono">{log.endpoint}</code>
                      </div>
                      {log.error_message && (
                        <div className="mb-3 rounded-lg border border-[#E5B8B8] bg-[#FDF2F2] px-3 py-2 text-[#991B1B]">
                          {log.error_message}
                        </div>
                      )}
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <div>
                          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
                            Request Payload
                          </div>
                          <pre className="max-h-56 overflow-auto rounded-lg border border-[#EAE2D9] bg-white p-3 font-mono text-[11px] text-[#1C1917]">
                            {JSON.stringify(log.request_payload, null, 2)}
                          </pre>
                        </div>
                        <div>
                          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#786D66]">
                            Response Payload
                          </div>
                          <pre className="max-h-56 overflow-auto rounded-lg border border-[#EAE2D9] bg-white p-3 font-mono text-[11px] text-[#1C1917]">
                            {JSON.stringify(log.response_payload, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
