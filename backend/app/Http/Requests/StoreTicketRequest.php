<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreTicketRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'container_number' => strtoupper(trim((string) $this->input('container_number', ''))),
            'truck_plate' => strtoupper(trim((string) $this->input('truck_plate', ''))),
            'driver_name' => trim((string) $this->input('driver_name', '')),
            'cargo_description' => $this->filled('cargo_description')
                ? trim((string) $this->input('cargo_description'))
                : null,
            'gate_lane' => $this->filled('gate_lane')
                ? strtoupper(trim((string) $this->input('gate_lane')))
                : 'GATE-01',
        ]);
    }

    public function rules(): array
    {
        return [
            'container_number' => ['required', 'string', 'min:4', 'max:20', 'regex:/^[A-Z0-9\-]+$/'],
            'truck_plate' => ['required', 'string', 'min:4', 'max:20'],
            'driver_name' => ['required', 'string', 'min:2', 'max:100'],
            'cargo_description' => ['nullable', 'string', 'max:255'],
            'gate_lane' => ['nullable', 'string', 'in:GATE-01,GATE-02,GATE-03,GATE-04'],
        ];
    }

    public function messages(): array
    {
        return [
            'container_number.regex' => 'Nomor kontainer hanya boleh berisi huruf kapital, angka, dan tanda hubung.',
            'gate_lane.in' => 'Jalur gerbang harus salah satu dari GATE-01, GATE-02, GATE-03, atau GATE-04.',
        ];
    }
}
