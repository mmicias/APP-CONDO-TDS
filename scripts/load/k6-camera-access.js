import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: Number(__ENV.VUS || 300),
  duration: __ENV.DURATION || '10m',
  thresholds: {
    http_req_duration: ['p(95)<500'],
    checks: ['rate>0.99'],
  },
};

const API_BASE = (__ENV.API_BASE || 'http://localhost:3001').replace(/\/$/, '');
const TOKEN = __ENV.TOKEN || '';
const CAMERA_GROUP = __ENV.CAMERA_GROUP || 'PRINCIPAL';

if (!TOKEN) {
  throw new Error('Defina TOKEN para executar o teste de carga de catalogo de cameras.');
}

export default function () {
  const response = http.get(
    `${API_BASE}/cameras?grupoAcesso=${encodeURIComponent(CAMERA_GROUP)}&limit=20`,
    {
      headers: {
        Authorization: `Bearer ${TOKEN}`,
      },
    },
  );

  check(response, {
    'lista cameras respondeu 200': (r) => r.status === 200,
    'lista cameras retornou json': (r) => (r.headers['Content-Type'] || '').includes('application/json'),
  });

  sleep(1);
}
