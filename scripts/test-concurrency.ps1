param(
    [string]$BaseUrl = "http://localhost:8000",
    [int]$Concurrency = 10
)

$ErrorActionPreference = "Stop"

Write-Host "=== Smart Gate-In Concurrency (Anti Double-Scan) Test ===" -ForegroundColor Cyan
Write-Host "Target API  : $BaseUrl"
Write-Host "Parallelism : $Concurrency simultaneous requests`n"

$createPayload = @{
    container_number  = "CONC9900112"
    truck_plate       = "B 9999 CNC"
    driver_name       = "Concurrency Tester"
    cargo_description = "40ft HC - Parallel Lock Test"
    gate_lane         = "GATE-01"
} | ConvertTo-Json

$created = Invoke-RestMethod -Method Post -Uri "$BaseUrl/api/tickets" -ContentType "application/json" -Body $createPayload
$ticketCode = $created.data.ticket_code
Write-Host "Created Ticket Code: $ticketCode" -ForegroundColor Green
Write-Host "Firing $Concurrency simultaneous POST /api/gate/scan requests...`n"

Add-Type -AssemblyName System.Net.Http
$client = [System.Net.Http.HttpClient]::new()
$tasks = @()

for ($i = 1; $i -le $Concurrency; $i++) {
    $bodyJson = (@{
        ticket_code = $ticketCode
        gate_lane   = "GATE-01"
        scanned_by  = "Worker-$i"
    } | ConvertTo-Json)

    $content = [System.Net.Http.StringContent]::new($bodyJson, [System.Text.Encoding]::UTF8, "application/json")
    $tasks += $client.PostAsync("$BaseUrl/api/gate/scan", $content)
}

[System.Threading.Tasks.Task]::WaitAll($tasks)

$okCount = 0
$conflictCount = 0
$otherCount = 0

for ($i = 0; $i -lt $tasks.Count; $i++) {
    $resp = $tasks[$i].Result
    $status = [int]$resp.StatusCode
    $respBody = $resp.Content.ReadAsStringAsync().Result
    Write-Host ("  Request #{0}: HTTP {1} -> {2}" -f ($i + 1), $status, $respBody)
    if ($status -eq 200) {
        $okCount++
    } elseif ($status -eq 409) {
        $conflictCount++
    } else {
        $otherCount++
    }
}

$client.Dispose()

Write-Host ""
Write-Host "Summary: 200 OK = $okCount, 409 Conflict = $conflictCount, Other = $otherCount" -ForegroundColor Yellow

if ($okCount -ne 1 -or $conflictCount -ne ($Concurrency - 1)) {
    Write-Error "FAIL: Expected strictly 1x 200 OK and $($Concurrency - 1)x 409 Conflict."
    exit 1
}

Write-Host "PASS: Pessimistic locking prevented all $($Concurrency - 1) duplicate scans!" -ForegroundColor Green
Start-Sleep -Seconds 2
$detail = Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/tickets/$ticketCode"
Write-Host "`nIntegration logs recorded for ${ticketCode}:"
$detail.data.integration_logs | Select-Object service_type, status, http_status, retry_count, duration_ms | Format-Table -AutoSize
