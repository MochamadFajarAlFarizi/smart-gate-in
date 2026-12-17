<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tickets', function (Blueprint $table) {
            $table->id();
            $table->string('ticket_code', 40)->unique();
            $table->string('container_number', 20)->index();
            $table->string('truck_plate', 20)->index();
            $table->string('driver_name', 100);
            $table->string('cargo_description', 255)->nullable();
            $table->string('gate_lane', 30)->default('GATE-01');
            $table->string('status', 20)->default('PENDING')->index();
            $table->timestamp('scanned_in_at')->nullable();
            $table->string('scanned_by', 100)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tickets');
    }
};
