<?php

namespace Tests\Feature;

use App\Enums\IntegrationLogStatus;
use App\Enums\IntegrationServiceType;
use App\Enums\TicketStatus;
use App\Jobs\SendCoarriWebhookJob;
use App\Jobs\TriggerBarrierGateJob;
use App\Models\IntegrationLog;
use App\Models\Ticket;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

class IntegrationJobTest extends TestCase
{
    use RefreshDatabase;

    public function test_coarri_and_barrier_gate_jobs_record_success_logs(): void
    {
        Http::fake([
            '*/api/mock/coarri' => Http::response(['status' => 'ACCEPTED', 'coarri_ref' => 'CR-123'], 200),
            '*/api/mock/barrier-gate' => Http::response(['gate_status' => 'OPENED'], 200),
        ]);

        $ticket = Ticket::create([
            'ticket_code' => 'GTI-20260101-JOB001',
            'container_number' => 'HLXU1234567',
            'truck_plate' => 'B 5555 JOB',
            'driver_name' => 'Rizky Ramadhan',
            'gate_lane' => 'GATE-01',
            'status' => TicketStatus::SCANNED_IN->value,
            'scanned_in_at' => now(),
        ]);

        SendCoarriWebhookJob::dispatchSync($ticket->id);
        TriggerBarrierGateJob::dispatchSync($ticket->id);

        $this->assertDatabaseHas('integration_logs', [
            'ticket_id' => $ticket->id,
            'service_type' => IntegrationServiceType::COARRI_WEBHOOK->value,
            'http_status' => 200,
            'status' => IntegrationLogStatus::SUCCESS->value,
            'retry_count' => 0,
        ]);

        $this->assertDatabaseHas('integration_logs', [
            'ticket_id' => $ticket->id,
            'service_type' => IntegrationServiceType::BARRIER_GATE->value,
            'http_status' => 200,
            'status' => IntegrationLogStatus::SUCCESS->value,
            'retry_count' => 0,
        ]);
    }

    public function test_coarri_job_logs_retrying_status_on_503_and_updates_to_success_on_retry(): void
    {
        Http::fake([
            '*/api/mock/coarri' => Http::sequence()
                ->push(['status' => 'TEMPORARY_UNAVAILABLE', 'message' => 'Upstream busy'], 503)
                ->push(['status' => 'ACCEPTED', 'coarri_ref' => 'CR-RETRY-OK'], 200),
        ]);

        $ticket = Ticket::create([
            'ticket_code' => 'GTI-20260101-RTY001',
            'container_number' => 'RETRY000001',
            'truck_plate' => 'B 8888 RTY',
            'driver_name' => 'Doni Saputra',
            'gate_lane' => 'GATE-03',
            'status' => TicketStatus::SCANNED_IN->value,
            'scanned_in_at' => now(),
        ]);

        $jobAttempt1 = new SendCoarriWebhookJob($ticket->id);
        try {
            $jobAttempt1->handle();
            $this->fail('Expected RuntimeException on HTTP 503.');
        } catch (RuntimeException $e) {
            $this->assertStringContainsString('503', $e->getMessage());
        }

        $logAfterFail = IntegrationLog::where('ticket_id', $ticket->id)
            ->where('service_type', IntegrationServiceType::COARRI_WEBHOOK->value)
            ->firstOrFail();

        $this->assertSame(IntegrationLogStatus::RETRYING->value, $logAfterFail->status);
        $this->assertSame(503, $logAfterFail->http_status);

        // Simulate retry attempt succeeding
        $jobAttempt2 = new SendCoarriWebhookJob($ticket->id);
        $jobAttempt2->handle();

        $logAfterSuccess = $logAfterFail->fresh();
        $this->assertSame(IntegrationLogStatus::SUCCESS->value, $logAfterSuccess->status);
        $this->assertSame(200, $logAfterSuccess->http_status);
        $this->assertNull($logAfterSuccess->error_message);
    }
}
