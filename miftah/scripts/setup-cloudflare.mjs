#!/usr/bin/env node
// One-shot Cloudflare setup for Miftah. Idempotent: safe to re-run.
//
//   CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node scripts/setup-cloudflare.mjs
//
// Creates (if missing): D1 database, Pages project, custom domain + DNS CNAME.
// Then applies DB migrations and deploys the site + API as one bundled worker
// (scripts/build-worker.mjs), using a plain account token — no wrangler asset upload.
//
// Token permissions needed:
//   Account → Cloudflare Pages: Edit, Account → D1: Edit,
//   Zone → DNS: Edit, Zone → Zone: Read  (zone: itqaniworks.com)

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildWorker } from './build-worker.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID;
const PROJECT = process.env.PAGES_PROJECT || 'miftah';
const DB_NAME = process.env.D1_NAME || 'miftah-db';
const ZONE_NAME = process.env.ZONE_NAME || 'itqaniworks.com';
const DOMAIN = process.env.CUSTOM_DOMAIN || 'miftah.itqaniworks.com';
const BRANCH = process.env.PRODUCTION_BRANCH || 'main';

if (!TOKEN || !ACCOUNT) {
  console.error('Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID first (see README).');
  process.exit(1);
}

async function cf(method, url, body) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${url}`, {
    method,
    headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    const msg = (data.errors || []).map((e) => `${e.code}: ${e.message}`).join('; ') || res.statusText;
    const err = new Error(`${method} ${url} → ${res.status} ${msg}`);
    err.status = res.status; err.cfErrors = data.errors || [];
    throw err;
  }
  return data.result;
}

const step = (msg) => console.log(`\n▶ ${msg}`);
const wrangler = (...args) =>
  execFileSync('npx', ['wrangler', ...args], {
    cwd: ROOT, stdio: 'inherit', env: { ...process.env, CLOUDFLARE_API_TOKEN: TOKEN, CLOUDFLARE_ACCOUNT_ID: ACCOUNT },
  });

// 0. Preflight: check the token has every permission we need before changing anything
step('Checking API token permissions');
{
  const zones = await cf('GET', `/zones?name=${ZONE_NAME}&account.id=${ACCOUNT}`).catch(() => null);
  const probes = [
    ['Account · Cloudflare Pages · Edit', `/accounts/${ACCOUNT}/pages/projects`],
    ['Account · D1 · Edit', `/accounts/${ACCOUNT}/d1/database?per_page=1`],
    ['Zone · Zone · Read', `/zones?name=${ZONE_NAME}`],
    ...(zones && zones[0] ? [['Zone · DNS · Edit', `/zones/${zones[0].id}/dns_records?per_page=1`]] : []),
  ];
  const missing = [];
  for (const [label, url] of probes) { try { await cf('GET', url); } catch (e) { if (e.status === 401 || e.status === 403) missing.push(label); else throw e; } }
  if (missing.length) {
    console.error(`  ✗ The API token is missing: ${missing.join(', ')}\n    Edit the token in Cloudflare (My Profile → API Tokens → Edit) and add them, then re-run.`);
    process.exit(2);
  }
  console.log('  ✓ all required permissions present');
}

// 1. D1 database ------------------------------------------------------------
step(`D1 database "${DB_NAME}"`);
let dbs = await cf('GET', `/accounts/${ACCOUNT}/d1/database?name=${encodeURIComponent(DB_NAME)}`);
let db = dbs.find((d) => d.name === DB_NAME);
if (!db) { db = await cf('POST', `/accounts/${ACCOUNT}/d1/database`, { name: DB_NAME }); console.log('  created'); }
else console.log('  already exists');
const dbId = db.uuid || db.id;
const tomlPath = path.join(ROOT, 'wrangler.toml');
const toml = readFileSync(tomlPath, 'utf8');
writeFileSync(tomlPath, toml.replace(/database_id\s*=\s*"[^"]*"/, `database_id = "${dbId}"`));
console.log(`  wrangler.toml database_id = ${dbId}`);

// 2. Pages project ----------------------------------------------------------
step(`Pages project "${PROJECT}"`);
let project;
try { project = await cf('GET', `/accounts/${ACCOUNT}/pages/projects/${PROJECT}`); console.log('  already exists'); }
catch (e) {
  if (e.status !== 404) throw e;
  project = await cf('POST', `/accounts/${ACCOUNT}/pages/projects`, { name: PROJECT, production_branch: BRANCH });
  console.log('  created');
}
const pagesHost = project.subdomain || `${PROJECT}.pages.dev`;

// 3. Migrations + deploy ----------------------------------------------------
step('Applying D1 migrations (remote)');
wrangler('d1', 'migrations', 'apply', DB_NAME, '--remote');

step('Binding D1 to the Pages project');
await cf('PATCH', `/accounts/${ACCOUNT}/pages/projects/${PROJECT}`, {
  deployment_configs: ['production', 'preview'].reduce((o, env) => ({ ...o, [env]: { d1_databases: { DB: { id: dbId } }, compatibility_date: '2025-01-01' } }), {}),
});

step('Deploying site + API (single worker bundle, direct upload)');
{
  const form = new FormData();
  form.append('branch', BRANCH);
  form.append('manifest', '{}');
  form.append('_worker.js', new Blob([await buildWorker()], { type: 'application/javascript+module' }), '_worker.js');
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/pages/projects/${PROJECT}/deployments`, {
    method: 'POST', headers: { authorization: `Bearer ${TOKEN}` }, body: form,
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error(`Deploy failed: ${JSON.stringify(data.errors)}`);
  console.log(`  deployment ${data.result.short_id} → ${data.result.url}`);
}

// 4. Custom domain ----------------------------------------------------------
step(`Custom domain ${DOMAIN}`);
try {
  await cf('POST', `/accounts/${ACCOUNT}/pages/projects/${PROJECT}/domains`, { name: DOMAIN });
  console.log('  attached to Pages project');
} catch (e) {
  if (/already|exists|8000018/i.test(e.message)) console.log('  already attached');
  else throw e;
}

// 5. DNS record (proxied CNAME) --------------------------------------------
step(`DNS: ${DOMAIN} → ${pagesHost}`);
const zones = await cf('GET', `/zones?name=${ZONE_NAME}&account.id=${ACCOUNT}`);
if (!zones.length) {
  console.log(`  ⚠ Zone ${ZONE_NAME} is not in this Cloudflare account. Add the domain to Cloudflare first, or create this record at your DNS host:`);
  console.log(`    CNAME  ${DOMAIN}  →  ${pagesHost}`);
} else {
  const zoneId = zones[0].id;
  const existing = await cf('GET', `/zones/${zoneId}/dns_records?name=${DOMAIN}`);
  const record = { type: 'CNAME', name: DOMAIN, content: pagesHost, proxied: true, ttl: 1 };
  if (existing.length) { await cf('PUT', `/zones/${zoneId}/dns_records/${existing[0].id}`, record); console.log('  updated existing record'); }
  else { await cf('POST', `/zones/${zoneId}/dns_records`, record); console.log('  created record'); }
}

console.log(`\n✅ Done. Your app: https://${pagesHost}  and  https://${DOMAIN} (SSL can take a few minutes to activate).`);
