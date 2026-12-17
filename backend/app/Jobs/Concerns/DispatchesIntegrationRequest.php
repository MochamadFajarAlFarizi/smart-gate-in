<?php

namespace App\Jobs\Concerns;

use App\Enums\IntegrationLogStatus;
use App\Enums\IntegrationServiceType;
use App\Models\IntegrationLog;
use App\Models\Ticket;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

trait DispatchesIntegrationRequest
{
    protected function executeIntegrationCall(
        Ticket $ticket,
        IntegrationServiceType $serviceType,
        string $endpoint,
        array $payload,
        int $attempt,
        int $maxTries
    ): void {
        $retryCount = max(0, $attempt - 1);

        $log = IntegrationLog::firstOrNew([
            'ticket_id' => $ticket->id,
            'service_type' => $serviceType->value,
        ]);

        $log->endpoint = $endpoint;
        $log->request_payload = $payload;
        $log->status = $retryCount > 0
            ? IntegrationLogStatus::RETRYING->value
            : IntegrationLogStatus::PENDING->value;
        $log->retry_count = $retryCount;
        $log->save();

        $startedAt = microtime(true);

        try {
            $response = Http::acceptJson()
                ->timeout(5)
                ->post($endpoint, $payload);

            $durationMs = (int) round((microtime(true) - $startedAt) * 1000);
            $decodedBody = $response->json();

            if (! is_array($decodedBody)) {
                $decodedBody = ['raw' => $response->body()];
            }

            if ($response->successful()) {
                $log->update([
                    'response_payload' => $decodedBody,
                    'http_status' => $response->status(),
                    'status' => IntegrationLogStatus::SUCCESS->value,
                    'retry_count' => $retryCount,
                    'error_message' => null,
                    'duration_ms' => $durationMs,
                ]);

                return;
            }

            $errorMessage = sprintf(
                'HTTP %d from %s: %s',
                $response->status(),
                $serviceType->value,
                $decodedBody['message'] ?? $response->body()
            );

            $log->update([
                'response_payload' => $decodedBody,
                'http_status' => $response->status(),
                'status' => $attempt >= $maxTries
                    ? IntegrationLogStatus::FAILED->value
                    : IntegrationLogStatus::RETRYING->value,
                'retry_count' => $retryCount,
                'error_message' => $errorMessage,
                'duration_ms' => $durationMs,
            ]);

            throw new RuntimeException($errorMessage);
        } catch (Throwable $e) {
            $durationMs = (int) round((microtime(true) - $startedAt) * 1000);

            if (! $e instanceof RuntimeException || $log->error_message === null) {
                $log->update([
                    'http_status' => $log->http_status,
                    'status' => $attempt >= $maxTries
                        ? IntegrationLogStatus::FAILED->value
                        : IntegrationLogStatus::RETRYING->value,
                    'retry_count' => $retryCount,
                    'error_message' => $e->getMessage(),
                    'duration_ms' => $durationMs,
                ]);
            }

            throw $e;
        }
    }
}
