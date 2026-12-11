import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { resolve, sep, extname, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateApplication as validateZh, partners as partnersZh } from '../../dm/assets/partners.mjs';
import { validateApplication as validateEn, partners as partnersEn } from '../../dm/en/assets/partners.mjs';
import { industries as industriesZh } from '../../dm/assets/industries.mjs';
import { industries as industriesEn } from '../../dm/en/assets/industries.mjs';
import { opportunities } from '../../dm/assets/opportunities.mjs';
import { openCrm, statuses, csvRows } from './crm.mjs';
import { adminAuthenticated, fault, json, rateLimiter, readJson } from './http.mjs';
import { assessRfq, providerMode } from './rfq.mjs';
import { alliancePortal } from './gga-portal.mjs';

const publicDirectory = fileURLToPath(new URL('../../dm', import.meta.url));
const adminDirectory = new URL('./admin/', import.meta.url);
const contentTypes = { '.html':'text/html; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.xml':'application/xml; charset=utf-8', '.png':'image/png', '.webp':'image/webp', '.woff2':'font/woff2' };

async function asset(res, filename) {
  const data = await readFile(filename);
  const path = filename instanceof URL ? filename.pathname : filename;
  const headers = { 'Content-Type': contentTypes[extname(path)] };
  if (typeof filename === 'string' && filename.startsWith(resolve(publicDirectory, 'assets', 'brand') + sep)) {
    headers['Cache-Control'] = 'public, max-age=86400';
  }
  res.writeHead(200, headers);
  res.end(data);
}

export function createDmServer({ crm, origin, password, trustProxy = false, env = process.env, serveStatic = false }) {
  const publicOrigin = () => typeof origin === 'function' ? origin() : origin;
  const applicationLimiter = rateLimiter(12, 60_000);
  const globalApplications = rateLimiter(120, 60_000);
  const adminLimiter = rateLimiter(20, 60_000);
  const allianceLimiter = rateLimiter(15, 60_000);
  const rfqLimiter = rateLimiter(8, 60_000);
  const globalRfq = rateLimiter(30, 60_000);
  const ip = req => trustProxy ? req.headers['x-dm-client-ip'] ?? req.socket.remoteAddress : req.socket.remoteAddress;
  const checkOrigin = req => {
    if (req.headers.origin !== publicOrigin()) throw fault(403, 'Origin rejected.');
  };

  const server = createServer({ requestTimeout: 20_000, headersTimeout: 10_000 }, async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    try {
      const url = new URL(req.url, publicOrigin());
      const { pathname } = url;
      const method = req.method;
      if (pathname.startsWith('/dm/api/') || pathname.startsWith('/dm/admin/')) res.setHeader('Cache-Control', 'no-store');

      if (method === 'GET' && pathname === '/dm/api/status') return json(res, 200, { applications: Boolean(password), rfq: providerMode(env), privacyVersion: 'dm-v2-1' });
      if (method === 'POST' && pathname === '/dm/api/applications') {
        if (!password) throw fault(503, 'Intake is unavailable.');
        checkOrigin(req);
        if (!applicationLimiter(ip(req)) || !globalApplications('all')) throw fault(429, 'Retry later.');
        const body = await readJson(req);
        const english = req.headers['x-dm-language'] === 'en';
        if (body.fax) throw fault(422, 'Invalid submission.');
        const result = (english ? validateEn : validateZh)(body);
        if (Object.keys(result.errors).length) return json(res, 422, { errors: result.errors, code: 'validation' });
        const industry = (english ? industriesEn : industriesZh).find(item => item.name === result.application.industry);
        result.application.industry = industry.id;
        const opportunity = body.opportunity || null;
        if (opportunity !== null && !opportunities.some(item => item.id === opportunity && item.partnerType === result.application.type)) {
          return json(res, 422, { code: 'opportunity' });
        }
        const applicationId = crm.submit(result.application, opportunity);
        if (!applicationId) return json(res, 409, { code: 'duplicate' });
        return json(res, 201, { applicationId });
      }
      if (method === 'POST' && pathname === '/dm/api/rfq') {
        checkOrigin(req);
        if (!rfqLimiter(ip(req)) || !globalRfq('all')) throw fault(429, 'Retry later.');
        return json(res, 200, await assessRfq(await readJson(req, 10_000), env));
      }
      if (pathname.startsWith('/dm/admin/')) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
        if (!adminAuthenticated(req, password)) {
          if (!adminLimiter(ip(req))) throw fault(429, 'Retry later.');
          if (password) res.setHeader('WWW-Authenticate', 'Basic realm="DCT CRM", charset="UTF-8"');
          return json(res, password ? 401 : 404, { error: 'Administration unavailable.' });
        }
        if (method !== 'GET') {
          checkOrigin(req);
          if (req.headers['x-dm-admin'] !== '1') throw fault(403, 'Admin request header required.');
        }
        if (method === 'GET' && pathname === '/dm/admin/') return await asset(res, new URL('index.html', adminDirectory));
        if (method === 'GET' && pathname === '/dm/admin/admin.mjs') return await asset(res, new URL('admin.mjs', adminDirectory));
        if (method === 'GET' && pathname === '/dm/admin/admin.css') return await asset(res, new URL('admin.css', adminDirectory));
        if (method === 'GET' && pathname === '/dm/admin/maintenance') return json(res, 200, { operations: crm.operations() });
        if (method === 'GET' && pathname === '/dm/admin/applications') {
          const filters = Object.fromEntries(['industry','type','status','before','beforeId'].map(key => [key, (url.searchParams.get(key) ?? '').slice(0,80)]));
          if (url.searchParams.get('format') === 'csv') {
            const rows = crm.list({ ...filters, limit: 5000 });
            crm.recordOperation('exported', rows.length);
            res.writeHead(200, { 'Content-Type':'text/csv; charset=utf-8', 'Content-Disposition':'attachment; filename="dm-applications.csv"' });
            return res.end(csvRows(rows));
          }
          const rows = crm.list({ ...filters, limit: 101 });
          const hasMore = rows.length > 100;
          return json(res, 200, { rows: rows.slice(0,100), hasMore, statuses, types: partnersEn.map(item => [item.id,item.name]), industries: industriesEn.map(item => [item.id,item.name]) });
        }
        const id = /^\/dm\/admin\/applications\/(DCT-[a-f0-9-]{36})$/.exec(pathname)?.[1];
        if (id && method === 'GET') return json(res, 200, { history: crm.history(id) });
        if (id && method === 'PATCH') {
          const { status, owner, note } = await readJson(req, 8192);
          if (!statuses.includes(status) || typeof owner !== 'string' || owner.length > 100 || typeof note !== 'string' || note.length > 1200) throw fault(422, 'Invalid follow-up details.');
          const result = crm.update(id, { status, owner: owner.trim(), note: note.trim() });
          if (result === 'missing') throw fault(404, 'Application missing.');
          if (result === 'transition') throw fault(409, 'Advance one status at a time.');
          return json(res, 200, { saved: true });
        }
        if (id && method === 'DELETE') {
          if (!crm.erase(id)) throw fault(404, 'Application missing.');
          return json(res, 200, { erased: true });
        }
        throw fault(404, 'Not found.');
      }
      if (alliancePortal(req,res,url,env,()=>allianceLimiter(ip(req)))) return;
      if (serveStatic && method === 'GET' && pathname.startsWith('/dm/') && !pathname.startsWith('/dm/api/')) {
        const relative = decodeURIComponent(pathname.slice(4)) + (pathname.endsWith('/') ? 'index.html' : '');
        const file = await realpath(resolve(publicDirectory, relative));
        if (file.startsWith(publicDirectory + sep) && contentTypes[extname(file)]) return await asset(res, file);
      }
      throw fault(404, 'Not found.');
    } catch (error) {
      if (res.headersSent) return res.end();
      const code = error.status ?? (error.code === 'ENOENT' ? 404 : (error instanceof URIError ? 400 : 500));
      if (code === 500) console.error('DM request failed:', error.code ?? error.name);
      if (code === 413) res.setHeader('Connection', 'close');
      if (code === 429) res.setHeader('Retry-After', '60');
      return json(res, code, { error: code >= 500 ? 'Service unavailable.' : (code === 404 ? 'Not found.' : error.message) });
    }
  });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const env = process.env;
  const port = Number(env.DM_PORT ?? 8031);
  const origin = new URL(env.DM_PUBLIC_ORIGIN ?? `http://127.0.0.1:${port}`).origin;
  const filename = env.DM_DATABASE;
  if (!filename || !isAbsolute(filename) || filename.startsWith(resolve(publicDirectory, '..') + sep)) {
    throw new Error('DM_DATABASE must be an absolute path outside the checkout.');
  }
  if (!origin.startsWith('https:') && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)) throw new Error('Use HTTPS for public access.');
  if (env.DM_ADMIN_PASSWORD && env.DM_ADMIN_PASSWORD.length < 24) throw new Error('DM_ADMIN_PASSWORD must be at least 24 characters.');
  process.umask(0o077);
  const crm = openCrm(filename);
  if (process.argv[2] === 'purge') {
    const days = Number(env.DM_RETENTION_DAYS ?? 365);
    if (!Number.isInteger(days) || days < 1 || days > 365) throw new Error('DM_RETENTION_DAYS must be 1–365.');
    console.log('Expired applications erased:', crm.purge(new Date(Date.now() - days * 864e5).toISOString()));
    crm.db.close();
  } else {
    const server = createDmServer({ crm, origin, password: env.DM_ADMIN_PASSWORD, trustProxy: env.DM_TRUST_PROXY === '1', env, serveStatic: env.DM_SERVE_STATIC === '1' });
    server.listen(port, '127.0.0.1', () => console.log('DM service listening on loopback port', port));
  }
}
