<?php

return [
    'coarri' => [
        'webhook_url' => env('COARRI_WEBHOOK_URL', 'http://backend:8000/api/mock/coarri'),
    ],
    'barrier_gate' => [
        'url' => env('BARRIER_GATE_URL', 'http://backend:8000/api/mock/barrier-gate'),
    ],
    'mock' => [
        'coarri_fail_first_n' => (int) env('MOCK_COARRI_FAIL_FIRST_N', 0),
    ],
];
