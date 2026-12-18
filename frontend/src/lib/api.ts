import type {
  ApiEnvelope,
  CreateTicketPayload,
  GateScanPayload,
  IntegrationLog,
  Ticket,
} from './types';

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly errorCode?: string,
    public readonly errors?: Record<string, string[]>,
    public readonly data?: unknown
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<ApiEnvelope<T>> {
  const response = await fetch(url, {
    ...init,
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await response.json()) as ApiEnvelope<T>;

  if (!response.ok || !payload.success) {
    throw new ApiClientError(
      payload.message || `Request failed with status ${response.status}`,
      response.status,
      payload.error_code,
      payload.errors,
      payload.data
    );
  }

  return payload;
}

export async function fetchTickets(params?: {
  status?: string;
  search?: string;
  page?: number;
  per_page?: number;
}): Promise<ApiEnvelope<Ticket[]>> {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params?.search) qs.set('search', params.search);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.per_page) qs.set('per_page', String(params.per_page));

  const query = qs.toString();
  return requestJson<Ticket[]>(`/api/tickets${query ? `?${query}` : ''}`);
}

export async function fetchTicketDetail(idOrCode: number | string): Promise<ApiEnvelope<Ticket>> {
  return requestJson<Ticket>(`/api/tickets/${encodeURIComponent(String(idOrCode))}`);
}

export async function createTicket(payload: CreateTicketPayload): Promise<ApiEnvelope<Ticket>> {
  return requestJson<Ticket>('/api/tickets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function scanGateTicket(payload: GateScanPayload): Promise<{
  httpStatus: number;
  envelope: ApiEnvelope<Ticket>;
}> {
  const response = await fetch('/api/gate/scan', {
    method: 'POST',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const envelope = (await response.json()) as ApiEnvelope<Ticket>;
  return {
    httpStatus: response.status,
    envelope,
  };
}

export async function fetchIntegrationLogs(params?: {
  service_type?: string;
  status?: string;
  page?: number;
  per_page?: number;
}): Promise<ApiEnvelope<IntegrationLog[]>> {
  const qs = new URLSearchParams();
  if (params?.service_type && params.service_type !== 'ALL') qs.set('service_type', params.service_type);
  if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.per_page) qs.set('per_page', String(params.per_page));

  const query = qs.toString();
  return requestJson<IntegrationLog[]>(`/api/integration-logs${query ? `?${query}` : ''}`);
}

export function getGatePassDownloadUrl(ticketId: number): string {
  return `/api/tickets/${ticketId}/gate-pass`;
}

export async function downloadGatePassPdf(ticketId: number, ticketCode?: string): Promise<void> {
  const response = await fetch(getGatePassDownloadUrl(ticketId), {
    method: 'GET',
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Gagal mengunduh PDF Gate Pass (HTTP ${response.status}).`);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') ?? '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || `gate-pass-${ticketCode || ticketId}.pdf`;

  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
}
