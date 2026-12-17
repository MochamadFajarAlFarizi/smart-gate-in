<?php

namespace App\Jobs;

use App\Enums\IntegrationServiceType;
use App\Jobs\Concerns\DispatchesIntegrationRequest;
use App\Models\Ticket;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class SendCoarriWebhookJob implements ShouldQueue
{
    use Dispatchable;
    use DispatchesIntegrationRequest;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;

    public int $tries = 4;

    /** @var array<int, int> */
    public array $backoff = [2, 5, 10];

    public function __construct(public readonly int $ticketId)
    {
        $this->onQueue('integrations');
    }

    public function handle(): void
    {
        $ticket = Ticket::find($this->ticketId);
        if (! $ticket) {
            return;
        }

        $endpoint = (string) config('services.coarri.webhook_url');
        $payload = [
            'message_type' => 'COARRI',
            'terminal_code' => 'TPS-PLK-01',
            'ticket_code' => $ticket->ticket_code,
            'container_number' => $ticket->container_number,
            'truck_plate' => $ticket->truck_plate,
            'driver_name' => $ticket->driver_name,
            'cargo_description' => $ticket->cargo_description,
            'gate_lane' => $ticket->gate_lane,
            'gate_in_at' => $ticket->scanned_in_at?->toIso8601String(),
        ];

        $this->executeIntegrationCall(
            ticket: $ticket,
            serviceType: IntegrationServiceType::COARRI_WEBHOOK,
            endpoint: $endpoint,
            payload: $payload,
            attempt: $this->attempts(),
            maxTries: $this->tries,
        );
    }
}
