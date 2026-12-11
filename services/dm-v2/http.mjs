import { createHash, timingSafeEqual } from 'node:crypto';

export const fault = (status, message) => Object.assign(new Error(message), { status });

export function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}

export async function readJson(req, maxBytes = 24_576) {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') throw fault(415, 'Expected application/json.');
  if (Number(req.headers['content-length']) > maxBytes) throw fault(413, 'Payload too large.');
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBytes) throw fault(413, 'Payload too large.');
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
    return body;
  } catch {
    throw fault(400, 'Invalid JSON object.');
  }
}

export function adminAuthenticated(req, password, username = 'admin') {
  const authorization = req.headers.authorization;
  if (!password || !authorization?.startsWith('Basic ')) return false;
  const digest = value => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(Buffer.from(authorization.slice(6), 'base64')), digest(username + ':' + password));
}

export function rateLimiter(max, windowMs) {
  const windows = new Map();
  return key => {
    const now = Date.now();
    if (windows.size >= 4096 || (windows.values().next().value?.expires ?? Infinity) <= now) {
      for (const [id, window] of windows) if (window.expires <= now) windows.delete(id);
    }
    if (!windows.has(key)) {
      if (windows.size >= 4096) return false;
      windows.set(key, { count: 0, expires: now + windowMs });
    }
    return ++windows.get(key).count <= max;
  };
}
