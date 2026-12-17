import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const successScans = new Counter('gate_scan_success_200');
const conflictScans = new Counter('gate_scan_conflict_409');

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8000';

export const options = {
  scenarios: {
    parallel_double_scan: {
      executor: 'per-vu-iterations',
      vus: 10,
      iterations: 1,
      maxDuration: '30s',
    },
  },
  thresholds: {
    gate_scan_success_200: ['count==1'],
    gate_scan_conflict_409: ['count==9'],
  },
};

export function setup() {
  const res = http.post(
    `${BASE_URL}/api/tickets`,
    JSON.stringify({
      container_number: 'K6CN9900111',
      truck_plate: 'B 9990 K6T',
      driver_name: 'k6 Load Tester',
      cargo_description: 'k6 Concurrent Gate-In Test',
      gate_lane: 'GATE-01',
    }),
    { headers: { 'Content-Type': 'application/json', Accept: 'application/json' } }
  );

  check(res, { 'ticket created (201)': (r) => r.status === 201 });
  return { ticketCode: res.json('data.ticket_code') };
}

export default function (data) {
  const res = http.post(
    `${BASE_URL}/api/gate/scan`,
    JSON.stringify({
      ticket_code: data.ticketCode,
      gate_lane: 'GATE-01',
      scanned_by: `k6-vu-${__VU}`,
    }),
    { headers: { 'Content-Type': 'application/json', Accept: 'application/json' } }
  );

  if (res.status === 200) successScans.add(1);
  if (res.status === 409) conflictScans.add(1);

  check(res, {
    'status is 200 or 409': (r) => r.status === 200 || r.status === 409,
  });

  sleep(0.2);
}
