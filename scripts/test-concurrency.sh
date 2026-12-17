#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://localhost:8000}"
CONCURRENCY="${2:-10}"

echo "=== Smart Gate-In Concurrency (Anti Double-Scan) Test ==="
echo "Target API   : ${BASE_URL}"
echo "Parallelism  : ${CONCURRENCY} simultaneous requests"
echo ""

CREATE_RESP=$(curl -sS -X POST "${BASE_URL}/api/tickets" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "container_number": "CONC9900112",
    "truck_plate": "B 9999 CNC",
    "driver_name": "Concurrency Tester",
    "cargo_description": "40ft HC - Parallel Lock Test",
    "gate_lane": "GATE-01"
  }')

TICKET_CODE=$(echo "${CREATE_RESP}" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['ticket_code'])" 2>/dev/null || \
  echo "${CREATE_RESP}" | sed -n 's/.*"ticket_code":"\([^"]*\)".*/\1/p')

if [ -z "${TICKET_CODE}" ]; then
  echo "Failed to create test ticket. Response: ${CREATE_RESP}"
  exit 1
fi

echo "Created Ticket Code: ${TICKET_CODE}"
echo "Firing ${CONCURRENCY} simultaneous POST /api/gate/scan requests..."

TMP_DIR=$(mktemp -d)
trap 'rm -rf "${TMP_DIR}"' EXIT

for i in $(seq 1 "${CONCURRENCY}"); do
  (
    HTTP_CODE=$(curl -sS -o "${TMP_DIR}/body_${i}.json" -w "%{http_code}" \
      -X POST "${BASE_URL}/api/gate/scan" \
      -H "Content-Type: application/json" \
      -H "Accept: application/json" \
      -d "{\"ticket_code\":\"${TICKET_CODE}\",\"gate_lane\":\"GATE-01\",\"scanned_by\":\"Worker-${i}\"}")
    echo "${HTTP_CODE}" > "${TMP_DIR}/code_${i}.txt"
  ) &
done

wait

OK_COUNT=0
CONFLICT_COUNT=0
OTHER_COUNT=0

for i in $(seq 1 "${CONCURRENCY}"); do
  CODE=$(cat "${TMP_DIR}/code_${i}.txt")
  BODY=$(cat "${TMP_DIR}/body_${i}.json")
  echo "  Request #${i}: HTTP ${CODE} -> ${BODY}"
  if [ "${CODE}" = "200" ]; then
    OK_COUNT=$((OK_COUNT + 1))
  elif [ "${CODE}" = "409" ]; then
    CONFLICT_COUNT=$((CONFLICT_COUNT + 1))
  else
    OTHER_COUNT=$((OTHER_COUNT + 1))
  fi
done

echo ""
echo "Summary: 200 OK = ${OK_COUNT}, 409 Conflict = ${CONFLICT_COUNT}, Other = ${OTHER_COUNT}"

if [ "${OK_COUNT}" -ne 1 ] || [ "${CONFLICT_COUNT}" -ne $((CONCURRENCY - 1)) ]; then
  echo "FAIL: Expected exactly 1x 200 OK and $((CONCURRENCY - 1))x 409 Conflict!"
  exit 1
fi

echo "PASS: Pessimistic locking prevented all $((CONCURRENCY - 1)) duplicate scans!"
echo ""
echo "Waiting 2s for Redis queue worker, then fetching integration logs..."
sleep 2
curl -sS "${BASE_URL}/api/tickets/${TICKET_CODE}" -H "Accept: application/json"
echo ""
