<?php

use Illuminate\Support\Str;

return [
    'default' => env('DB_CONNECTION', 'pgsql'),

    'connections' => [
        'sqlite' => [
            'driver' => 'sqlite',
            'url' => env('DB_URL'),
            'database' => env('DB_DATABASE', database_path('database.sqlite')),
            'prefix' => '',
            'foreign_key_constraints' => env('DB_FOREIGN_KEYS', true),
        ],

        'pgsql' => [
            'driver' => 'pgsql',
            'url' => env('DB_URL', env('DATABASE_URL')),
            'host' => env('DB_HOST', env('PGHOST', '127.0.0.1')),
            'port' => env('DB_PORT', env('PGPORT', '5432')),
            'database' => env('DB_DATABASE', env('PGDATABASE', 'smart_gate_in')),
            'username' => env('DB_USERNAME', env('PGUSER', 'smartgate')),
            'password' => env('DB_PASSWORD', env('PGPASSWORD', 'smartgate_secret')),
            'charset' => env('DB_CHARSET', 'utf8'),
            'prefix' => '',
            'prefix_indexes' => true,
            'search_path' => 'public',
            'sslmode' => env('DB_SSLMODE', 'prefer'),
        ],
    ],

    'migrations' => [
        'table' => 'migrations',
        'update_date_path' => true,
    ],

    'redis' => [
        'client' => env('REDIS_CLIENT', 'predis'),

        'options' => [
            'cluster' => env('REDIS_CLUSTER', 'redis'),
            'prefix' => env('REDIS_PREFIX', Str::slug(env('APP_NAME', 'smartgate'), '_').'_database_'),
        ],

        'default' => [
            'url' => env('REDIS_URL'),
            'host' => env('REDIS_HOST', env('REDISHOST', '127.0.0.1')),
            'username' => env('REDIS_USERNAME', env('REDISUSER')),
            'password' => env('REDIS_PASSWORD', env('REDISPASSWORD')),
            'port' => env('REDIS_PORT', env('REDISPORT', '6379')),
            'database' => env('REDIS_DB', '0'),
        ],

        'cache' => [
            'url' => env('REDIS_URL'),
            'host' => env('REDIS_HOST', env('REDISHOST', '127.0.0.1')),
            'username' => env('REDIS_USERNAME', env('REDISUSER')),
            'password' => env('REDIS_PASSWORD', env('REDISPASSWORD')),
            'port' => env('REDIS_PORT', env('REDISPORT', '6379')),
            'database' => env('REDIS_CACHE_DB', '1'),
        ],
    ],
];
