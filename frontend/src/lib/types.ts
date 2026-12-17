export type TicketStatus = 'PENDING' | 'SCANNED_IN';

export type IntegrationServiceType = 'COARRI_WEBHOOK' | 'BARRIER_GATE';

export type IntegrationLogStatus = 'PENDING' | 'RETRYING' | 'SUCCESS' | 'FAILED';

export interface IntegrationLog {
  id: number;
  ticket_id: number;
  ticket_code?: string | null;
  container_number?: string | null;
  service_type: IntegrationServiceType;
  endpoint: string;
  request_payload: Record<string, unknown>;
  response_payload: Record<string, unknown> | null;
  http_status: number | null;
  status: IntegrationLogStatus;
  retry_count: number;
  error_message: string | null;
  duration_ms: number | null;
  created_at: string;
  updated_at: string;
}

export interface Ticket {
  id: number;
  ticket_code: string;
  container_number: string;
  truck_plate: string;
  driver_name: string;
  cargo_description: string | null;
  gate_lane: string;
  status: TicketStatus;
  scanned_in_at: string | null;
  scanned_by: string | null;
  gate_pass_url: string;
  integration_logs?: IntegrationLog[];
  created_at: string;
  updated_at: string;
}

export interface TicketSummary {
  total: number;
  pending: number;
  scanned_in: number;
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  summary?: TicketSummary;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
  error_code?: string;
  errors?: Record<string, string[]>;
}

export interface CreateTicketPayload {
  container_number: string;
  truck_plate: string;
  driver_name: string;
  cargo_description?: string;
  gate_lane?: string;
}

export interface GateScanPayload {
  ticket_code: string;
  gate_lane?: string;
  scanned_by?: string;
}
