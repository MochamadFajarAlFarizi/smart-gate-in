<?php

namespace App\Services;

use App\Enums\TicketStatus;
use App\Exceptions\TicketNotFoundException;
use App\Models\Ticket;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class TicketService
{
    /**
     * Create a new Gate-In ticket with a collision-checked unique ticket code.
     */
    public function create(array $data): Ticket
    {
        return Ticket::create([
            'ticket_code' => $this->generateUniqueTicketCode(),
            'container_number' => $data['container_number'],
            'truck_plate' => $data['truck_plate'],
            'driver_name' => $data['driver_name'],
            'cargo_description' => $data['cargo_description'] ?? null,
            'gate_lane' => $data['gate_lane'] ?? 'GATE-01',
            'status' => TicketStatus::PENDING->value,
        ]);
    }

    /**
     * Return paginated tickets with filters and aggregate summary metrics.
     */
    public function list(array $filters): array
    {
        $query = Ticket::query()->orderByDesc('id');

        if (! empty($filters['status']) && in_array($filters['status'], [TicketStatus::PENDING->value, TicketStatus::SCANNED_IN->value], true)) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $operator = DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $pattern = "%{$search}%";

            $query->where(function ($q) use ($operator, $pattern) {
                $q->where('ticket_code', $operator, $pattern)
                    ->orWhere('container_number', $operator, $pattern)
                    ->orWhere('truck_plate', $operator, $pattern)
                    ->orWhere('driver_name', $operator, $pattern);
            });
        }

        $perPage = (int) ($filters['per_page'] ?? 10);
        $perPage = max(1, min(100, $perPage));

        $paginator = $query->paginate($perPage);

        $total = Ticket::count();
        $pending = Ticket::where('status', TicketStatus::PENDING->value)->count();
        $scannedIn = Ticket::where('status', TicketStatus::SCANNED_IN->value)->count();

        return [
            'paginator' => $paginator,
            'summary' => [
                'total' => $total,
                'pending' => $pending,
                'scanned_in' => $scannedIn,
            ],
        ];
    }

    /**
     * Find a ticket by numeric primary key or string ticket_code.
     */
    public function findByIdOrCode(string|int $identifier): Ticket
    {
        $query = Ticket::with('integrationLogs');

        $ticket = is_numeric($identifier)
            ? $query->where('id', (int) $identifier)->first()
            : $query->where('ticket_code', strtoupper(trim((string) $identifier)))->first();

        if (! $ticket) {
            throw new TicketNotFoundException((string) $identifier);
        }

        return $ticket;
    }

    private function generateUniqueTicketCode(): string
    {
        $prefix = 'GTI-'.now()->format('Ymd').'-';

        do {
            $code = $prefix.strtoupper(Str::random(6));
        } while (Ticket::where('ticket_code', $code)->exists());

        return $code;
    }
}
