import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const errorRate = new Rate('error_rate');

export const options = {
  stages: [
    { duration: '1m',  target: 100 },
    { duration: '2m',  target: 200 },
    { duration: '2m',  target: 300 },
    { duration: '1m',  target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'],
    http_req_failed:   ['rate<0.10'],
    error_rate:        ['rate<0.10'],
  },
};

const BASE_URL = 'https://jsonplaceholder.typicode.com';

export default function () {
  const res = http.get(`${BASE_URL}/posts`);
  const ok = check(res, {
    'status 200':        (r) => r.status === 200,
    'duration < 1000ms': (r) => r.timings.duration < 1000,
  });
  errorRate.add(!ok);
  sleep(Math.random() * 2);
}

export function handleSummary(data) {
  const p95 = data.metrics['http_req_duration'].values['p(95)'];
  const errorRateVal = data.metrics['http_req_failed'].values.rate;

  return {
    'reports/stress-test-summary.json': JSON.stringify({
      test: 'Stress Test — 300 concurrent users',
      p95_ms: Math.round(p95),
      error_rate_pct: (errorRateVal * 100).toFixed(2),
      status: p95 < 1000 && errorRateVal < 0.10 ? 'GREEN' : 'RED',
    }, null, 2),
    stdout: `Stress test complete — p95: ${Math.round(p95)}ms | Errors: ${(errorRateVal * 100).toFixed(2)}%\n`,
  };
}
