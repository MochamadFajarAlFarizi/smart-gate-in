<?php

namespace App\Enums;

enum IntegrationLogStatus: string
{
    case PENDING = 'PENDING';
    case RETRYING = 'RETRYING';
    case SUCCESS = 'SUCCESS';
    case FAILED = 'FAILED';
}
