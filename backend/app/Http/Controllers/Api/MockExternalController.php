<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class MockExternalController extends Controller
{
    public function receiveCoarri(Request $request): JsonResponse
    {
        $ticketCode = strtoupper((string) $request->input('ticket_code', 'UNKNOWN'));
        $containerNumber = strtoupper((string) $request->input('container_number', ''));

        $failFirstN = str_starts_with($containerNumber, 'RETRY')
            ? 2
            : (int) config('services.mock.coarri_fail_first_n', 0);

        $cacheKey = "mock_coarri_attempts:{$ticketCode}";
        $attempt = ((int) Cache::get($cacheKey, 0)) + 1;
        Cache::put($cacheKey, $attempt, now()->addMinutes(10));

        if ($attempt <= $failFirstN) {
            return response()->json([
                'status' => 'TEMPORARY_UNAVAILABLE',
                'attempt' => $attempt,
                'fail_threshold' => $failFirstN,
                'ticket_code' => $ticketCode,
                'message' => 'Simulated upstream Coarri timeout/503 for retry test.',
            ], 503);
        }

        return response()->json([
            'status' => 'ACCEPTED',
            'coarri_ref' => 'CR-'.now()->format('Ymd').'-'.strtoupper(Str::random(6)),
            'ticket_code' => $ticketCode,
            'container_number' => $containerNumber,
            'attempt' => $attempt,
            'received_at' => now()->toIso8601String(),
        ], 200);
    }

    public function triggerBarrierGate(Request $request): JsonResponse
    {
        $gateLane = strtoupper((string) $request->input('gate_lane', 'GATE-01'));
        $ticketCode = strtoupper((string) $request->input('ticket_code', 'UNKNOWN'));

        return response()->json([
            'gate_status' => 'OPENED',
            'barrier_id' => 'BG-'.$gateLane,
            'ticket_code' => $ticketCode,
            'open_duration_seconds' => (int) $request->input('open_duration_seconds', 15),
            'opened_at' => now()->toIso8601String(),
        ], 200);
    }
}
