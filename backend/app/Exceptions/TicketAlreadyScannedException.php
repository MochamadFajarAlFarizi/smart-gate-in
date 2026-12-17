<?php

namespace App\Exceptions;

use App\Models\Ticket;
use RuntimeException;

class TicketAlreadyScannedException extends RuntimeException
{
    public function __construct(public readonly Ticket $ticket)
    {
        $scannedAt = $ticket->scanned_in_at?->toIso8601String() ?? 'unknown time';
        parent::__construct("Tiket '{$ticket->ticket_code}' sudah pernah di-scan pada {$scannedAt}.");
    }

    public function getTicketPayload(): array
    {
        return [
            'id' => $this->ticket->id,
            'ticket_code' => $this->ticket->ticket_code,
            'container_number' => $this->ticket->container_number,
            'truck_plate' => $this->ticket->truck_plate,
            'driver_name' => $this->ticket->driver_name,
            'gate_lane' => $this->ticket->gate_lane,
            'status' => $this->ticket->status,
            'scanned_in_at' => $this->ticket->scanned_in_at?->toIso8601String(),
            'scanned_by' => $this->ticket->scanned_by,
        ];
    }
}
