<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\IntegrationLog */
class IntegrationLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'ticket_id' => $this->ticket_id,
            'ticket_code' => $this->whenLoaded('ticket', fn () => $this->ticket?->ticket_code),
            'container_number' => $this->whenLoaded('ticket', fn () => $this->ticket?->container_number),
            'service_type' => $this->service_type,
            'endpoint' => $this->endpoint,
            'request_payload' => $this->request_payload,
            'response_payload' => $this->response_payload,
            'http_status' => $this->http_status,
            'status' => $this->status,
            'retry_count' => $this->retry_count,
            'error_message' => $this->error_message,
            'duration_ms' => $this->duration_ms,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
