<?php

namespace App\Exceptions;

use RuntimeException;

class TicketNotFoundException extends RuntimeException
{
    public function __construct(string $ticketCode)
    {
        parent::__construct("Tiket dengan kode '{$ticketCode}' tidak ditemukan.");
    }
}
