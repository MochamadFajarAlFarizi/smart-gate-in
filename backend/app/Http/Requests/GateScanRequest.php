<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class GateScanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'ticket_code' => strtoupper(trim((string) $this->input('ticket_code', ''))),
            'gate_lane' => $this->filled('gate_lane')
                ? strtoupper(trim((string) $this->input('gate_lane')))
                : null,
            'scanned_by' => $this->filled('scanned_by')
                ? trim((string) $this->input('scanned_by'))
                : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'ticket_code' => ['required', 'string', 'min:4', 'max:40'],
            'gate_lane' => ['nullable', 'string', 'max:30'],
            'scanned_by' => ['nullable', 'string', 'max:100'],
        ];
    }
}
