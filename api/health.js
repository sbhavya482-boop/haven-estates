import { defaultStore, getHealthPayload } from '../server/app.js';

export default async function handler(_req, res) {
  try {
    const payload = await getHealthPayload(defaultStore);
    const statusCode = payload.connected ? 200 : 503;
    if (typeof res.status === 'function' && typeof res.json === 'function') {
      return res.status(statusCode).json(payload);
    }
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(payload));
  } catch (err) {
    const fallback = {
      status: 'degraded',
      database: 'neon-postgresql',
      connected: false,
      configured: Boolean(process.env.DATABASE_URL),
      error: err instanceof Error ? err.message : 'Health check failed.',
    };
    if (typeof res.status === 'function' && typeof res.json === 'function') {
      return res.status(503).json(fallback);
    }
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(fallback));
  }
}
