// Bundles the API (functions/api/[[path]].js) and the static site (public/*) into ONE
// Pages "advanced mode" worker (_worker.js). Because the assets are embedded, deploying
// needs only a plain account API token (no separate asset-upload step).
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from 'esbuild';
import { createHash } from 'node:crypto';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

export async function buildWorker() {
  const pub = path.join(ROOT, 'public');
  const assets = {};
  for (const name of readdirSync(pub)) {
    const type = TYPES[path.extname(name)];
    if (type) assets['/' + name] = { type, body: readFileSync(path.join(pub, name), 'utf8') };
  }
  // Cache-bust: point index.html at content-hashed URLs so a deploy is picked up immediately.
  const html = assets['/index.html'];
  for (const [p, a] of Object.entries(assets)) {
    if (p === '/index.html') continue;
    const v = createHash('sha256').update(a.body).digest('hex').slice(0, 10);
    html.body = html.body.split(`"${p}"`).join(`"${p}?v=${v}"`);
  }

  const entry = `
    import { onRequest } from './functions/api/[[path]].js';
    const ASSETS = ${JSON.stringify(assets)};
    const SECURITY = {
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    };
    export default {
      async fetch(request, env, ctx) {
        const url = new URL(request.url);
        if (url.pathname.startsWith('/api/')) {
          const res = await onRequest({ request, env, ctx });
          const out = new Response(res.body, res);
          for (const [k, v] of Object.entries(SECURITY)) out.headers.set(k, v);
          return out;
        }
        if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
        const key = url.pathname === '/' ? '/index.html' : url.pathname;
        const asset = ASSETS[key];
        if (!asset) return new Response('Not found', { status: 404, headers: SECURITY });
        return new Response(request.method === 'HEAD' ? null : asset.body, {
          headers: { ...SECURITY, 'content-type': asset.type, 'cache-control': key === '/index.html' ? 'no-cache' : url.search ? 'public, max-age=31536000, immutable' : 'no-cache' },
        });
      },
    };`;

  const result = await build({
    stdin: { contents: entry, resolveDir: ROOT, sourcefile: 'worker-entry.js' },
    bundle: true, format: 'esm', platform: 'neutral', write: false, minify: false, target: 'es2022', logLevel: 'warning',
  });
  return result.outputFiles[0].text;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const code = await buildWorker();
  process.stdout.write(code);
}
