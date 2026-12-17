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

class TriggerBarrierGateJob implements ShouldQueue
{
    use Dispatchable;
    use DispatchesIntegrationRequest;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;

    public int $tries = 3;

    /** @var array<int, int> */
    public array $backoff = [1, 3, 5];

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

        $endpoint = (string) config('services.barrier_gate.url');
        $payload = [
            'action' => 'OPEN_BARRIER',
            'gate_lane' => $ticket->gate_lane,
            'ticket_code' => $ticket->ticket_code,
            'container_number' => $ticket->container_number,
            'truck_plate' => $ticket->truck_plate,
            'open_duration_seconds' => 15,
        ];

        $this->executeIntegrationCall(
            ticket: $ticket,
            serviceType: IntegrationServiceType::BARRIER_GATE,
            endpoint: $endpoint,
            payload: $payload,
            attempt: $this->attempts(),
            maxTries: $this->tries,
        );
    }
}
