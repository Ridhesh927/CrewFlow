import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 5,
  duration: '15s',
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<2000'],
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:3001/api/v1';

export function setup() {
  const res = http.post(
    `${BASE_URL}/auth/demo-login`,
    JSON.stringify({ role: 'ADMIN' }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(res, { 'demo-login status 200': (r) => r.status === 200 });
  const body = res.json();
  return { token: body?.token || '' };
}

export default function (data) {
  const headers = {
    Authorization: `Bearer ${data.token}`,
    'Content-Type': 'application/json',
  };

  const endpoints = [
    '/users?scope=admin-management',
    '/attendances',
    '/tasks/proofs/pending',
    '/leaves',
    '/ratings',
    '/analytics/team',
    '/announcements/all',
  ];

  for (const path of endpoints) {
    const res = http.get(`${BASE_URL}${path}`, { headers });
    check(res, { [`GET ${path} is 200`]: (r) => r.status === 200 });
  }

  sleep(1);
}
