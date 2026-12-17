<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTicketRequest;
use App\Http\Resources\TicketResource;
use App\Http\Traits\ApiResponse;
use App\Services\GatePassPdfService;
use App\Services\TicketService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class TicketController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly TicketService $ticketService,
        private readonly GatePassPdfService $gatePassPdfService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $result = $this->ticketService->list([
            'status' => $request->query('status'),
            'search' => $request->query('search'),
            'per_page' => $request->query('per_page', 10),
        ]);

        $paginator = $result['paginator'];

        return $this->successResponse(
            data: TicketResource::collection($paginator->items()),
            message: 'Daftar tiket berhasil diambil.',
            meta: [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'summary' => $result['summary'],
            ],
        );
    }

    public function store(StoreTicketRequest $request): JsonResponse
    {
        $ticket = $this->ticketService->create($request->validated());

        return $this->successResponse(
            data: new TicketResource($ticket),
            message: 'Tiket Gate-In berhasil dibuat.',
            status: 201,
        );
    }

    public function show(string $id): JsonResponse
    {
        $ticket = $this->ticketService->findByIdOrCode($id);

        return $this->successResponse(
            data: new TicketResource($ticket),
            message: 'Detail tiket berhasil diambil.',
        );
    }

    public function gatePass(string $id): Response
    {
        $ticket = $this->ticketService->findByIdOrCode($id);
        $pdf = $this->gatePassPdfService->generate($ticket);
        $filename = "gate-pass-{$ticket->ticket_code}.pdf";

        return response($pdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            'Cache-Control' => 'no-store, no-cache, must-revalidate',
        ]);
    }
}
