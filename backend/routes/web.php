<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'service' => 'Smart Gate-In TPS API',
        'version' => '1.0.0',
        'docs' => '/api/health',
    ]);
});
