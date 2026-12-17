<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Ticket */
class TicketResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'ticket_code' => $this->ticket_code,
            'container_number' => $this->container_number,
            'truck_plate' => $this->truck_plate,
            'driver_name' => $this->driver_name,
            'cargo_description' => $this->cargo_description,
            'gate_lane' => $this->gate_lane,
            'status' => $this->status,
            'scanned_in_at' => $this->scanned_in_at?->toIso8601String(),
            'scanned_by' => $this->scanned_by,
            'gate_pass_url' => url("/api/tickets/{$this->id}/gate-pass"),
            'integration_logs' => IntegrationLogResource::collection($this->whenLoaded('integrationLogs')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
