import { createHmac, timingSafeEqual } from 'node:crypto';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_SECONDS = 8 * 60 * 60;
function config() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error('Invalid configuration');
  return { url: parsed.origin, key, secret: process.env.ANALYTICS_SIGNING_SECRET || key };
}
function mac(secret, value) { return createHmac('sha256', secret).update(value).digest('hex'); }
function sign(secret, session, started) {
  const data = `${session}.${started}`;
  return `${data}.${mac(secret, data)}`;
}
function verify(secret, token) {
  if (typeof token !== 'string' || token.length > 160) return null;
  const [session, issued, signature, extra] = token.split('.');
  if (extra || !UUID.test(session || '') || !/^\d{13}$/.test(issued || '') || !/^[a-f0-9]{64}$/.test(signature || '')) return null;
  const expected = Buffer.from(mac(secret, `${session}.${issued}`), 'hex');
  if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) return null;
  const age = (Date.now() - Number(issued)) / 1000;
  if (age < -5 || age > MAX_SECONDS + 60) return null;
  return { session, age };
}
async function rpc(cfg, name, args = {}) {
  const headers = { apikey: cfg.key, 'Content-Type': 'application/json' };
  // New sb_secret keys are API keys, not JWTs. Legacy service_role keys are JWTs.
  if (!cfg.key.startsWith('sb_secret_')) headers.Authorization = `Bearer ${cfg.key}`;
  const response = await fetch(`${cfg.url}/rest/v1/rpc/${name}`, {
    method: 'POST', headers, body: JSON.stringify(args), signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error('Database operation failed');
  return response.json();
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!['GET', 'POST'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ code: 'METHOD_NOT_ALLOWED' });
  }
  try {
    const cfg = config();
    if (!cfg) return res.status(503).json({ code: 'NOT_CONFIGURED' });
    if (req.method === 'GET') return res.status(200).json(await rpc(cfg, 'ce_visit_stats'));
    const origin = req.headers.origin;
    const host = req.headers.host;
    if ((origin && new URL(origin).host !== host) || req.headers['sec-fetch-site'] === 'cross-site') {
      return res.status(403).json({ code: 'ORIGIN_REJECTED' });
    }
    if (!String(req.headers['content-type'] || '').startsWith('application/json')) return res.status(415).json({ code: 'JSON_REQUIRED' });
    const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    if (Buffer.byteLength(raw) > 2048) return res.status(413).json({ code: 'BODY_TOO_LARGE' });
    let body;
    try { body = JSON.parse(raw); } catch { return res.status(400).json({ code: 'INVALID_JSON' }); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ code: 'INVALID_BODY' });
    if (body.action === 'start') {
      if (!UUID.test(body.visitor || '') || !UUID.test(body.session || '')) return res.status(400).json({ code: 'INVALID_ID' });
      // No raw IP, UA, name or email is persisted. A keyed hash protects the random browser ID.
      const visitor = mac(cfg.secret, `visitor:${body.visitor}`);
      const accepted = await rpc(cfg, 'ce_record_visit', { p_session: body.session, p_visitor: visitor });
      if (!accepted) return res.status(429).json({ code: 'RATE_LIMITED' });
      return res.status(200).json({ token: sign(cfg.secret, body.session, Date.now()) });
    }
    if (body.action === 'heartbeat') {
      const signed = verify(cfg.secret, body.token);
      if (!signed) return res.status(401).json({ code: 'INVALID_SESSION' });
      if (!Number.isSafeInteger(body.seconds) || body.seconds < 0) return res.status(400).json({ code: 'INVALID_DURATION' });
      const seconds = Math.max(0, Math.min(body.seconds, Math.ceil(signed.age), MAX_SECONDS));
      await rpc(cfg, 'ce_update_visit', { p_session: signed.session, p_seconds: seconds });
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ code: 'INVALID_ACTION' });
  } catch {
    // Never expose backend credentials, upstream response bodies or URLs to clients.
    return res.status(503).json({ code: 'STATISTICS_UNAVAILABLE' });
  }
}
