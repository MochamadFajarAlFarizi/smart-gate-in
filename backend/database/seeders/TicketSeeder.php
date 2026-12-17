<?php

namespace Database\Seeders;

use App\Enums\IntegrationLogStatus;
use App\Enums\IntegrationServiceType;
use App\Enums\TicketStatus;
use App\Models\IntegrationLog;
use App\Models\Ticket;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class TicketSeeder extends Seeder
{
    public function run(): void
    {
        $now = Carbon::now();

        $pendingTickets = [
            [
                'ticket_code' => 'GTI-20260101-A10001',
                'container_number' => 'MSCU4829103',
                'truck_plate' => 'B 9124 UYZ',
                'driver_name' => 'Budi Santoso',
                'cargo_description' => '40ft HC - Suku Cadang Otomotif',
                'gate_lane' => 'GATE-01',
                'status' => TicketStatus::PENDING->value,
            ],
            [
                'ticket_code' => 'GTI-20260101-A10002',
                'container_number' => 'TEMU7731094',
                'truck_plate' => 'B 9451 TXA',
                'driver_name' => 'Agus Setiawan',
                'cargo_description' => '20ft GP - Bahan Baku Tekstil',
                'gate_lane' => 'GATE-02',
                'status' => TicketStatus::PENDING->value,
            ],
            [
                'ticket_code' => 'GTI-20260101-A10003',
                'container_number' => 'MAEU9021847',
                'truck_plate' => 'L 8812 UJ',
                'driver_name' => 'Hendra Wijaya',
                'cargo_description' => '40ft Reefer - Produk Pangan Beku',
                'gate_lane' => 'GATE-01',
                'status' => TicketStatus::PENDING->value,
            ],
            [
                'ticket_code' => 'GTI-20260101-A10004',
                'container_number' => 'OOLU5582910',
                'truck_plate' => 'B 9732 KQA',
                'driver_name' => 'Slamet Riyadi',
                'cargo_description' => '20ft GP - Peralatan Elektronik',
                'gate_lane' => 'GATE-03',
                'status' => TicketStatus::PENDING->value,
            ],
            [
                'ticket_code' => 'GTI-20260101-RETRY1',
                'container_number' => 'RETRY901234',
                'truck_plate' => 'B 9009 RTY',
                'driver_name' => 'Dedi Kurniawan',
                'cargo_description' => '40ft GP - Demo Simulasi Queue Retry (Coarri)',
                'gate_lane' => 'GATE-04',
                'status' => TicketStatus::PENDING->value,
            ],
        ];

        foreach ($pendingTickets as $data) {
            Ticket::firstOrCreate(
                ['ticket_code' => $data['ticket_code']],
                $data
            );
        }

        $scannedTickets = [
            [
                'ticket_code' => 'GTI-20260101-S20001',
                'container_number' => 'CMAU3104829',
                'truck_plate' => 'B 9201 SYK',
                'driver_name' => 'Rudi Hartono',
                'cargo_description' => '40ft HC - Mesin Industri & Kompresor',
                'gate_lane' => 'GATE-01',
                'status' => TicketStatus::SCANNED_IN->value,
                'scanned_in_at' => $now->copy()->subHours(3),
                'scanned_by' => 'Petugas Gate 01',
            ],
            [
                'ticket_code' => 'GTI-20260101-S20002',
                'container_number' => 'HLXU6492015',
                'truck_plate' => 'B 9618 JKT',
                'driver_name' => 'Wahyu Pratama',
                'cargo_description' => '20ft GP - Kemasan Kertas & Karton',
                'gate_lane' => 'GATE-02',
                'status' => TicketStatus::SCANNED_IN->value,
                'scanned_in_at' => $now->copy()->subHours(2),
                'scanned_by' => 'Petugas Gate 02',
            ],
            [
                'ticket_code' => 'GTI-20260101-S20003',
                'container_number' => 'EITU2094811',
                'truck_plate' => 'B 9380 TPK',
                'driver_name' => 'Eko Prasetyo',
                'cargo_description' => '40ft GP - Material Konstruksi Baja',
                'gate_lane' => 'GATE-01',
                'status' => TicketStatus::SCANNED_IN->value,
                'scanned_in_at' => $now->copy()->subMinutes(45),
                'scanned_by' => 'Petugas Gate 01',
            ],
        ];

        foreach ($scannedTickets as $index => $data) {
            $ticket = Ticket::firstOrCreate(
                ['ticket_code' => $data['ticket_code']],
                $data
            );

            IntegrationLog::firstOrCreate(
                [
                    'ticket_id' => $ticket->id,
                    'service_type' => IntegrationServiceType::COARRI_WEBHOOK->value,
                ],
                [
                    'endpoint' => config('services.coarri.webhook_url'),
                    'request_payload' => [
                        'message_type' => 'COARRI',
                        'terminal_code' => 'TPS-PLK-01',
                        'ticket_code' => $ticket->ticket_code,
                        'container_number' => $ticket->container_number,
                        'truck_plate' => $ticket->truck_plate,
                        'driver_name' => $ticket->driver_name,
                        'gate_lane' => $ticket->gate_lane,
                        'gate_in_at' => $ticket->scanned_in_at?->toIso8601String(),
                    ],
                    'response_payload' => [
                        'status' => 'ACCEPTED',
                        'coarri_ref' => 'CR-SEED-00'.($index + 1),
                        'received_at' => $ticket->scanned_in_at?->toIso8601String(),
                        'attempt' => 1,
                    ],
                    'http_status' => 200,
                    'status' => IntegrationLogStatus::SUCCESS->value,
                    'retry_count' => 0,
                    'duration_ms' => 42 + ($index * 9),
                ]
            );

            IntegrationLog::firstOrCreate(
                [
                    'ticket_id' => $ticket->id,
                    'service_type' => IntegrationServiceType::BARRIER_GATE->value,
                ],
                [
                    'endpoint' => config('services.barrier_gate.url'),
                    'request_payload' => [
                        'action' => 'OPEN_BARRIER',
                        'gate_lane' => $ticket->gate_lane,
                        'ticket_code' => $ticket->ticket_code,
                        'container_number' => $ticket->container_number,
                        'truck_plate' => $ticket->truck_plate,
                        'open_duration_seconds' => 15,
                    ],
                    'response_payload' => [
                        'gate_status' => 'OPENED',
                        'barrier_id' => 'BG-'.$ticket->gate_lane,
                        'ticket_code' => $ticket->ticket_code,
                        'opened_at' => $ticket->scanned_in_at?->toIso8601String(),
                    ],
                    'http_status' => 200,
                    'status' => IntegrationLogStatus::SUCCESS->value,
                    'retry_count' => 0,
                    'duration_ms' => 28 + ($index * 5),
                ]
            );
        }
    }
}
