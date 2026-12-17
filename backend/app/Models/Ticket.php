<?php

namespace App\Models;

use App\Enums\TicketStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Ticket extends Model
{
    use HasFactory;

    protected $fillable = [
        'ticket_code',
        'container_number',
        'truck_plate',
        'driver_name',
        'cargo_description',
        'gate_lane',
        'status',
        'scanned_in_at',
        'scanned_by',
    ];

    protected function casts(): array
    {
        return [
            'scanned_in_at' => 'datetime',
        ];
    }

    public function integrationLogs(): HasMany
    {
        return $this->hasMany(IntegrationLog::class)->orderByDesc('id');
    }

    public function isScannedIn(): bool
    {
        return $this->status === TicketStatus::SCANNED_IN->value;
    }
}
