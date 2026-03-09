import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '2m', target: Number(__ENV.RAMP_TARGET || 300) },
    { duration: '10m', target: Number(__ENV.RAMP_TARGET || 300) },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    checks: ['rate>0.99'],
  },
};

const API_BASE = (__ENV.API_BASE || 'http://localhost:3001').replace(/\/$/, '');
const TOKEN = __ENV.TOKEN || '';
const CAMERA_ID = __ENV.CAMERA_ID || '';
const PREFERRED_PROTOCOL = __ENV.PREFERRED_PROTOCOL || 'HLS';

if (!TOKEN) {
  throw new Error('Defina TOKEN para executar o teste de emissao de token de stream.');
}

if (!CAMERA_ID) {
  throw new Error('Defina CAMERA_ID para executar o teste de emissao de token de stream.');
}

export default function () {
  const response = http.post(
    `${API_BASE}/cameras/${CAMERA_ID}/stream-access`,
    JSON.stringify({ preferredProtocol: PREFERRED_PROTOCOL }),
    {
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        'Content-Type': 'application/json',
      },
    },
  );

  check(response, {
    'stream-access respondeu 201 ou 200': (r) => r.status === 200 || r.status === 201,
    'retornou token de stream': (r) => {
      try {
        const payload = JSON.parse(r.body || '{}');
        return Boolean(payload?.access?.token);
      } catch {
        return false;
      }
    },
  });

  sleep(1);
}
