<?php

namespace App\Enums;

enum IntegrationServiceType: string
{
    case COARRI_WEBHOOK = 'COARRI_WEBHOOK';
    case BARRIER_GATE = 'BARRIER_GATE';
}
