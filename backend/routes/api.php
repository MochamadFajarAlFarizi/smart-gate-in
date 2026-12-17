<?php

use App\Http\Controllers\Api\GateScanController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\IntegrationLogController;
use App\Http\Controllers\Api\MockExternalController;
use App\Http\Controllers\Api\TicketController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);

Route::prefix('tickets')->group(function () {
    Route::get('/', [TicketController::class, 'index']);
    Route::post('/', [TicketController::class, 'store']);
    Route::get('/{id}', [TicketController::class, 'show']);
    Route::get('/{id}/gate-pass', [TicketController::class, 'gatePass']);
});

Route::post('/gate/scan', [GateScanController::class, 'scan']);

Route::get('/integration-logs', [IntegrationLogController::class, 'index']);

Route::prefix('mock')->group(function () {
    Route::post('/coarri', [MockExternalController::class, 'receiveCoarri']);
    Route::post('/barrier-gate', [MockExternalController::class, 'triggerBarrierGate']);
});
