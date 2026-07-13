import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

const errorRate = new Rate('error_rate');
const cartAddLatency = new Trend('cart_add_latency', true);
const checkoutLatency = new Trend('checkout_latency', true);
const totalRequests = new Counter('total_requests');

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m',  target: 50 },
    { duration: '1m',  target: 100 },
    { duration: '30s', target: 100 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration:  ['p(95)<500', 'p(99)<1000'],
    http_req_failed:    ['rate<0.05'],
    error_rate:         ['rate<0.05'],
    cart_add_latency:   ['p(95)<300'],
    checkout_latency:   ['p(95)<800'],
  },
};

const BASE_URL = 'https://jsonplaceholder.typicode.com';

export default function () {
  group('Browse Products', function () {
    const res = http.get(`${BASE_URL}/posts`);
    totalRequests.add(1);
    const ok = check(res, {
      'status is 200':              (r) => r.status === 200,
      'response time < 500ms':      (r) => r.timings.duration < 500,
      'body contains data':         (r) => r.body.length > 0,
    });
    errorRate.add(!ok);
    sleep(1);
  });

  group('View Product Detail', function () {
    const productId = Math.floor(Math.random() * 100) + 1;
    const startTime = Date.now();
    const res = http.get(`${BASE_URL}/posts/${productId}`);
    totalRequests.add(1);
    const duration = Date.now() - startTime;
    check(res, {
      'product detail status 200': (r) => r.status === 200,
      'product has title':         (r) => JSON.parse(r.body).title !== undefined,
    });
    cartAddLatency.add(duration);
    errorRate.add(res.status !== 200);
    sleep(0.5);
  });

  group('Add to Cart (Simulated POST)', function () {
    const startTime = Date.now();
    const payload = JSON.stringify({
      userId: Math.floor(Math.random() * 10) + 1,
      title: 'Test Product',
      body: 'Adding item to cart simulation',
    });
    const params = { headers: { 'Content-Type': 'application/json' } };
    const res = http.post(`${BASE_URL}/posts`, payload, params);
    totalRequests.add(1);
    const duration = Date.now() - startTime;
    const ok = check(res, {
      'cart add status 201':        (r) => r.status === 201,
      'cart returns new item':      (r) => JSON.parse(r.body).id !== undefined,
      'cart add < 300ms':           (r) => r.timings.duration < 300,
    });
    cartAddLatency.add(duration);
    errorRate.add(!ok);
    sleep(0.5);
  });

  group('Checkout (Simulated PUT)', function () {
    const startTime = Date.now();
    const payload = JSON.stringify({
      id: 1,
      userId: 1,
      title: 'Checkout Order',
      body: 'Order processing simulation',
    });
    const params = { headers: { 'Content-Type': 'application/json' } };
    const res = http.put(`${BASE_URL}/posts/1`, payload, params);
    totalRequests.add(1);
    const duration = Date.now() - startTime;
    const ok = check(res, {
      'checkout status 200':        (r) => r.status === 200,
      'checkout < 800ms':           (r) => r.timings.duration < 800,
    });
    checkoutLatency.add(duration);
    errorRate.add(!ok);
    sleep(1);
  });
}

export function handleSummary(data) {
  const p95 = data.metrics['http_req_duration'].values['p(95)'];
  const p99 = data.metrics['http_req_duration'].values['p(99)'];
  const errorRateVal = data.metrics['http_req_failed'].values.rate;
  const totalReqs = data.metrics['total_requests'] ? data.metrics['total_requests'].values.count : 0;

  const status = (p95 < 500 && errorRateVal < 0.05) ? 'GREEN' : p95 < 1000 ? 'YELLOW' : 'RED';

  const summary = {
    timestamp: new Date().toISOString(),
    test: 'Shopping Cart Load Test',
    target: '100 concurrent users',
    results: {
      p95_response_ms: Math.round(p95),
      p99_response_ms: Math.round(p99),
      error_rate_pct: (errorRateVal * 100).toFixed(2),
      total_requests: totalReqs,
    },
    thresholds: {
      'p95 < 500ms': p95 < 500 ? 'PASS' : 'FAIL',
      'p99 < 1000ms': p99 < 1000 ? 'PASS' : 'FAIL',
      'error rate < 5%': errorRateVal < 0.05 ? 'PASS' : 'FAIL',
    },
    overall_status: status,
  };

  return {
    'reports/load-test-summary.json': JSON.stringify(summary, null, 2),
    stdout: `\n=== Load Test Complete ===\nStatus: ${status}\np95: ${Math.round(p95)}ms | p99: ${Math.round(p99)}ms | Errors: ${(errorRateVal * 100).toFixed(2)}%\n`,
  };
}
