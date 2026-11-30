// Miftah API — Cloudflare Pages Function backed by D1.
// Routes: POST /api/register, POST /api/login, POST /api/logout,
//         GET /api/me, GET /api/progress, PUT /api/progress

const COOKIE = 'miftah_session';
const SESSION_DAYS = 30;
const PBKDF2_ITERATIONS = 100000; // Workers' maximum
const MAX_PROGRESS_BYTES = 100 * 1024;
const MAX_FAILS = 10; // per username per 15 minutes
const FAIL_WINDOW_MS = 15 * 60 * 1000;
const USERNAME_RE = /^[a-z0-9_.@+-]{3,40}$/;

const encoder = new TextEncoder();

// ---------- helpers ----------
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

const toB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function sha256Hex(text) {
  return toHex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
}

async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toB64(salt)}$${toB64(hash)}`;
}

async function verifyPassword(password, stored) {
  const [scheme, iterStr, saltB64, hashB64] = String(stored).split('$');
  if (scheme !== 'pbkdf2') return false;
  const expected = fromB64(hashB64);
  const actual = new Uint8Array(await pbkdf2(password, fromB64(saltB64), parseInt(iterStr, 10)));
  if (expected.length !== actual.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected[i] ^ actual[i];
  return diff === 0;
}

function parseCookies(header) {
  const out = {};
  for (const part of (header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > -1) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function sessionCookie(value, url, maxAgeSeconds) {
  const parts = [`${COOKIE}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAgeSeconds}`];
  if (url.protocol === 'https:') parts.push('Secure');
  return parts.join('; ');
}

async function createSession(env, userId, url) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = toHex(bytes);
  const expires = Date.now() + SESSION_DAYS * 86400 * 1000;
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(await sha256Hex(token), userId, expires)
    .run();
  // opportunistic cleanup of expired sessions
  await env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()).run();
  return sessionCookie(token, url, SESSION_DAYS * 86400);
}

async function getUser(request, env) {
  const token = parseCookies(request.headers.get('cookie'))[COOKIE];
  if (!token) return null;
  const row = await env.DB.prepare(
    `SELECT u.id, u.username FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`
  )
    .bind(await sha256Hex(token), Date.now())
    .first();
  return row || null;
}

async function readJson(request) {
  const type = request.headers.get('content-type') || '';
  if (!type.includes('application/json')) throw new HttpError(415, 'Expected JSON body');
  const text = await request.text();
  if (text.length > MAX_PROGRESS_BYTES + 1024) throw new HttpError(413, 'Request too large');
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Invalid JSON');
  }
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function validateCredentials(body) {
  const username = String(body?.username ?? '').trim().toLowerCase();
  const password = String(body?.password ?? '');
  return { username, password };
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

// ---------- handlers ----------
async function register(request, env, url) {
  const { username, password } = validateCredentials(await readJson(request));
  if (!USERNAME_RE.test(username))
    throw new HttpError(400, 'Username must be 3–40 characters: letters, numbers and _ . @ + -');
  if (password.length < 8 || password.length > 200)
    throw new HttpError(400, 'Password must be at least 8 characters');

  const exists = await env.DB.prepare('SELECT 1 FROM users WHERE username = ?').bind(username).first();
  if (exists) throw new HttpError(409, 'That username is already taken');

  const res = await env.DB.prepare('INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)')
    .bind(username, await hashPassword(password), Date.now())
    .run();
  const userId = res.meta.last_row_id;
  const cookie = await createSession(env, userId, url);
  return json({ user: { username } }, 201, { 'set-cookie': cookie });
}

async function login(request, env, url) {
  const { username, password } = validateCredentials(await readJson(request));
  const since = Date.now() - FAIL_WINDOW_MS;
  const fails = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_failures WHERE username = ? AND at > ?')
    .bind(username, since)
    .first();
  if (fails && fails.n >= MAX_FAILS) throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.');

  const user = await env.DB.prepare('SELECT id, username, password_hash FROM users WHERE username = ?')
    .bind(username)
    .first();
  // Run the hash even for unknown users so timing doesn't reveal which usernames exist.
  const ok = user
    ? await verifyPassword(password, user.password_hash)
    : (await hashPassword(password), false);

  if (!ok) {
    await env.DB.prepare('INSERT INTO login_failures (username, at) VALUES (?, ?)').bind(username, Date.now()).run();
    await env.DB.prepare('DELETE FROM login_failures WHERE at < ?').bind(since).run();
    throw new HttpError(401, 'Wrong username or password');
  }
  await env.DB.prepare('DELETE FROM login_failures WHERE username = ?').bind(username).run();
  const cookie = await createSession(env, user.id, url);
  return json({ user: { username: user.username } }, 200, { 'set-cookie': cookie });
}

async function logout(request, env, url) {
  const token = parseCookies(request.headers.get('cookie'))[COOKIE];
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run();
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie('', url, 0) });
}

async function me(request, env) {
  const user = await getUser(request, env);
  return json({ user: user ? { username: user.username } : null });
}

async function getProgress(request, env) {
  const user = await getUser(request, env);
  if (!user) throw new HttpError(401, 'Not signed in');
  const row = await env.DB.prepare('SELECT data, updated_at FROM progress WHERE user_id = ?').bind(user.id).first();
  return json({ data: row ? JSON.parse(row.data) : null, updatedAt: row ? row.updated_at : null });
}

async function putProgress(request, env) {
  const user = await getUser(request, env);
  if (!user) throw new HttpError(401, 'Not signed in');
  const body = await readJson(request);
  const data = body?.data;
  if (!isPlainObject(data))
    throw new HttpError(400, 'Invalid progress data');
  const text = JSON.stringify(data);
  if (text.length > MAX_PROGRESS_BYTES) throw new HttpError(413, 'Progress data too large');
  const now = Date.now();
  // Ignore stale snapshots (older client timestamp than what is stored).
  const current = await env.DB.prepare('SELECT data FROM progress WHERE user_id = ?').bind(user.id).first();
  if (current) {
    const stored = JSON.parse(current.data);
    if (typeof stored.t === 'number' && typeof data.t === 'number' && data.t < stored.t) return json({ ok: true, stale: true });
  }
  await env.DB.prepare(
    `INSERT INTO progress (user_id, data, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
  )
    .bind(user.id, text, now)
    .run();
  return json({ ok: true, updatedAt: now });
}

// ---------- router ----------
export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const route = `${request.method} ${url.pathname.replace(/\/+$/, '')}`;
  try {
    if (!env.DB) throw new HttpError(500, 'Database is not configured');

    // CSRF defence in depth (cookie is also SameSite=Lax): reject cross-origin writes.
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      const origin = request.headers.get('origin');
      if (origin && new URL(origin).host !== url.host) throw new HttpError(403, 'Cross-origin request blocked');
    }

    switch (route) {
      case 'POST /api/register': return await register(request, env, url);
      case 'POST /api/login': return await login(request, env, url);
      case 'POST /api/logout': return await logout(request, env, url);
      case 'GET /api/me': return await me(request, env);
      case 'GET /api/progress': return await getProgress(request, env);
      case 'PUT /api/progress': return await putProgress(request, env);
      default: throw new HttpError(404, 'Not found');
    }
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status);
    console.error(err);
    return json({ error: 'Something went wrong' }, 500);
  }
}
