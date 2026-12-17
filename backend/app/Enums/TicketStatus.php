<?php

namespace App\Enums;

enum TicketStatus: string
{
    case PENDING = 'PENDING';
    case SCANNED_IN = 'SCANNED_IN';
}
