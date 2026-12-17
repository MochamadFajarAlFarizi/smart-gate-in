<?php

namespace Tests\Feature;

use App\Enums\TicketStatus;
use App\Jobs\SendCoarriWebhookJob;
use App\Jobs\TriggerBarrierGateJob;
use App\Models\Ticket;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class GateScanTest extends TestCase
{
    use RefreshDatabase;

    public function test_gate_scan_succeeds_once_and_rejects_double_scan_with_409(): void
    {
        Queue::fake();

        $ticket = Ticket::create([
            'ticket_code' => 'GTI-20260101-SCAN01',
            'container_number' => 'MSCU7777777',
            'truck_plate' => 'B 7777 SCN',
            'driver_name' => 'Andi Wijaya',
            'gate_lane' => 'GATE-01',
            'status' => TicketStatus::PENDING->value,
        ]);

        $first = $this->postJson('/api/gate/scan', [
            'ticket_code' => 'GTI-20260101-SCAN01',
            'gate_lane' => 'GATE-02',
            'scanned_by' => 'Operator A',
        ]);

        $first->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', TicketStatus::SCANNED_IN->value)
            ->assertJsonPath('data.gate_lane', 'GATE-02')
            ->assertJsonPath('data.scanned_by', 'Operator A');

        Queue::assertPushedOn('integrations', SendCoarriWebhookJob::class, function ($job) use ($ticket) {
            return $job->ticketId === $ticket->id;
        });

        Queue::assertPushedOn('integrations', TriggerBarrierGateJob::class, function ($job) use ($ticket) {
            return $job->ticketId === $ticket->id;
        });

        $second = $this->postJson('/api/gate/scan', [
            'ticket_code' => 'GTI-20260101-SCAN01',
            'gate_lane' => 'GATE-02',
            'scanned_by' => 'Operator B',
        ]);

        $second->assertStatus(409)
            ->assertJsonPath('success', false)
            ->assertJsonPath('error_code', 'ALREADY_SCANNED')
            ->assertJsonPath('data.ticket_code', 'GTI-20260101-SCAN01');
    }

    public function test_gate_scan_returns_404_for_unknown_ticket(): void
    {
        $response = $this->postJson('/api/gate/scan', [
            'ticket_code' => 'GTI-00000000-MISSING',
        ]);

        $response->assertNotFound()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error_code', 'TICKET_NOT_FOUND');
    }
}
