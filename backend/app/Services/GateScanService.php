<?php

namespace App\Services;

use App\Enums\TicketStatus;
use App\Exceptions\TicketAlreadyScannedException;
use App\Exceptions\TicketNotFoundException;
use App\Jobs\SendCoarriWebhookJob;
use App\Jobs\TriggerBarrierGateJob;
use App\Models\Ticket;
use Illuminate\Support\Facades\DB;

class GateScanService
{
    /**
     * Atomically validate and mark a ticket as SCANNED_IN using row-level pessimistic locking.
     *
     * Concurrent requests targeting the same ticket_code serialize at SELECT ... FOR UPDATE,
     * ensuring only the first request succeeds and subsequent requests throw 409 Conflict.
     */
    public function scan(string $ticketCode, ?string $gateLane = null, ?string $scannedBy = null): Ticket
    {
        $normalizedCode = strtoupper(trim($ticketCode));

        return DB::transaction(function () use ($normalizedCode, $gateLane, $scannedBy): Ticket {
            $ticket = Ticket::where('ticket_code', $normalizedCode)
                ->lockForUpdate()
                ->first();

            if (! $ticket) {
                throw new TicketNotFoundException($normalizedCode);
            }

            if ($ticket->status === TicketStatus::SCANNED_IN->value) {
                throw new TicketAlreadyScannedException($ticket);
            }

            $ticket->status = TicketStatus::SCANNED_IN->value;
            $ticket->scanned_in_at = now();
            $ticket->gate_lane = $gateLane ?: $ticket->gate_lane;
            $ticket->scanned_by = $scannedBy ?: 'Gate Operator';
            $ticket->save();

            // Dispatch asynchronous Redis Queue jobs only after the transaction commits.
            DB::afterCommit(function () use ($ticket): void {
                SendCoarriWebhookJob::dispatch($ticket->id)->onQueue('integrations');
                TriggerBarrierGateJob::dispatch($ticket->id)->onQueue('integrations');
            });

            return $ticket->fresh();
        });
    }
}
