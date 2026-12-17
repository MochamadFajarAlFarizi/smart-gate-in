<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\IntegrationLogResource;
use App\Http\Traits\ApiResponse;
use App\Models\IntegrationLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class IntegrationLogController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $query = IntegrationLog::with('ticket')->orderByDesc('id');

        if ($request->filled('service_type')) {
            $query->where('service_type', strtoupper(trim((string) $request->query('service_type'))));
        }

        if ($request->filled('status')) {
            $query->where('status', strtoupper(trim((string) $request->query('status'))));
        }

        if ($request->filled('ticket_id')) {
            $query->where('ticket_id', (int) $request->query('ticket_id'));
        }

        $perPage = max(1, min(100, (int) $request->query('per_page', 15)));
        $paginator = $query->paginate($perPage);

        return $this->successResponse(
            data: IntegrationLogResource::collection($paginator->items()),
            message: 'Riwayat log integrasi berhasil diambil.',
            meta: [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        );
    }
}
