<?php

namespace Tests\Feature;

use App\Enums\TicketStatus;
use App\Models\Ticket;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TicketApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_can_create_ticket_and_generate_unique_code(): void
    {
        $response = $this->postJson('/api/tickets', [
            'container_number' => 'mscu1234567',
            'truck_plate' => 'b 9123 xyz',
            'driver_name' => 'Ahmad Yani',
            'cargo_description' => '40ft HC - Spareparts',
            'gate_lane' => 'GATE-02',
        ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.container_number', 'MSCU1234567')
            ->assertJsonPath('data.truck_plate', 'B 9123 XYZ')
            ->assertJsonPath('data.status', TicketStatus::PENDING->value)
            ->assertJsonPath('data.gate_lane', 'GATE-02');

        $ticketCode = $response->json('data.ticket_code');
        $this->assertMatchesRegularExpression('/^GTI-\d{8}-[A-Z0-9]{6}$/', $ticketCode);

        $this->assertDatabaseHas('tickets', [
            'ticket_code' => $ticketCode,
            'container_number' => 'MSCU1234567',
            'status' => TicketStatus::PENDING->value,
        ]);
    }

    public function test_create_ticket_validates_invalid_payload(): void
    {
        $response = $this->postJson('/api/tickets', [
            'container_number' => '@@',
            'truck_plate' => '',
            'driver_name' => 'A',
            'gate_lane' => 'INVALID-LANE',
        ]);

        $response->assertUnprocessable()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error_code', 'VALIDATION_ERROR')
            ->assertJsonStructure(['errors' => ['container_number', 'truck_plate', 'driver_name', 'gate_lane']]);
    }

    public function test_can_list_filter_and_paginate_tickets(): void
    {
        Ticket::create([
            'ticket_code' => 'GTI-20260101-TEST01',
            'container_number' => 'MSCU0000001',
            'truck_plate' => 'B 1111 AA',
            'driver_name' => 'Sopir Satu',
            'status' => TicketStatus::PENDING->value,
        ]);

        Ticket::create([
            'ticket_code' => 'GTI-20260101-TEST02',
            'container_number' => 'TEMU0000002',
            'truck_plate' => 'B 2222 BB',
            'driver_name' => 'Sopir Dua',
            'status' => TicketStatus::SCANNED_IN->value,
            'scanned_in_at' => now(),
        ]);

        $this->getJson('/api/tickets?status=PENDING')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.ticket_code', 'GTI-20260101-TEST01')
            ->assertJsonPath('meta.summary.total', 2)
            ->assertJsonPath('meta.summary.pending', 1)
            ->assertJsonPath('meta.summary.scanned_in', 1);

        $this->getJson('/api/tickets?search=TEMU0000002')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.ticket_code', 'GTI-20260101-TEST02');
    }

    public function test_can_download_gate_pass_pdf_with_qr_code(): void
    {
        $ticket = Ticket::create([
            'ticket_code' => 'GTI-20260101-PDF001',
            'container_number' => 'OOLU9876543',
            'truck_plate' => 'B 9001 PDF',
            'driver_name' => 'Joko Susilo',
            'cargo_description' => '20ft GP - Garment',
            'gate_lane' => 'GATE-01',
            'status' => TicketStatus::PENDING->value,
        ]);

        $response = $this->get("/api/tickets/{$ticket->id}/gate-pass");

        $response->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $response->headers->get('Content-Type'));
        $this->assertStringStartsWith('%PDF-', $response->getContent());
    }
}
