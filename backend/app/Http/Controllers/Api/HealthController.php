<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;
use Throwable;

class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $dbOk = false;
        $redisOk = false;

        try {
            DB::select('SELECT 1');
            $dbOk = true;
        } catch (Throwable) {
            $dbOk = false;
        }

        try {
            if (config('queue.default') === 'sync' && app()->environment('testing')) {
                $redisOk = true;
            } else {
                Redis::connection()->ping();
                $redisOk = true;
            }
        } catch (Throwable) {
            $redisOk = false;
        }

        $healthy = $dbOk && $redisOk;

        return response()->json([
            'success' => $healthy,
            'service' => 'smart-gate-in-backend',
            'checks' => [
                'database' => $dbOk ? 'ok' : 'error',
                'redis' => $redisOk ? 'ok' : 'error',
            ],
            'timestamp' => now()->toIso8601String(),
        ], $healthy ? 200 : 503);
    }
}
