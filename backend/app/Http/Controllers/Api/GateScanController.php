<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\GateScanRequest;
use App\Http\Resources\TicketResource;
use App\Http\Traits\ApiResponse;
use App\Services\GateScanService;
use Illuminate\Http\JsonResponse;

class GateScanController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly GateScanService $gateScanService,
    ) {}

    public function scan(GateScanRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $ticket = $this->gateScanService->scan(
            ticketCode: $validated['ticket_code'],
            gateLane: $validated['gate_lane'] ?? null,
            scannedBy: $validated['scanned_by'] ?? null,
        );

        return $this->successResponse(
            data: new TicketResource($ticket),
            message: 'Gate-In berhasil diverifikasi. Laporan Coarri & perintah Barrier Gate telah dikirim ke antrean.',
        );
    }
}
