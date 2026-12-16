#!/usr/bin/env node
// Offline, frame-accurate renderer: project.json + recitation video -> 1080x1920 H.264 MP4.
//
//   node tools/render.mjs projects/kabul.json --video kabul.mp4 [--out out/kabul.mp4]
//        [--city city.jpg] [--icon icon.png] [--phone screenshot.png] [--fps 30] [--crf 16]
//        [--frames 3,20,64 --png-dir out/stills]   (only write those stills)
//        [--loudness -16 | off]   (two-pass loudness normalisation of the recitation, LUFS; default -16)
//
// Needs ffmpeg/ffprobe on PATH and Playwright's Chromium (npm i playwright && npx playwright install chromium).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---------- args ----------
const args = { _: [] };
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith('--')) args[a.slice(2)] = process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[++i] : true;
  else args._.push(a);
}
if (!args._[0]) {
  console.log('usage: node tools/render.mjs <project.json> --video <file> [--out file.mp4] [--city img] [--icon img] [--phone img] [--fps 30] [--crf 16] [--loudness -16|off] [--frames t1,t2 --png-dir dir]');
  process.exit(1);
}
const projectPath = path.resolve(args._[0]);
const project = JSON.parse(fs.readFileSync(projectPath, 'utf8'));
const rel = (p) => (p ? path.resolve(path.dirname(projectPath), p) : null);
const media = project.media || {};
// images may be file paths (relative to the project file) or data: URLs saved by the studio
const isData = (p) => typeof p === 'string' && p.startsWith('data:');
const pick = (k) => (args[k] ? path.resolve(args[k]) : isData(media[k]) ? media[k] : rel(media[k]));
const files = { video: args.video ? path.resolve(args.video) : rel(media.video), city: pick('city'), icon: pick('icon'), phone: pick('phone') };
for (const [k, f] of Object.entries(files)) if (f && !isData(f) && !fs.existsSync(f)) { console.error(`${k} file not found: ${f}`); process.exit(1); }
if (!files.video) console.warn('No --video given: the card will show a placeholder.');
const fps = +(args.fps || 30);
const slug = String((project.city && project.city.name) || 'reel').toLowerCase().replace(/[^a-z0-9]+/g, '-');
const out = path.resolve(args.out || path.join(root, 'out', `${slug}.mp4`));

let playwright;
try { playwright = require('playwright'); } catch {
  console.error('Playwright is missing: run `npm i playwright && npx playwright install chromium`.'); process.exit(1);
}
const has = (bin) => spawnSync(bin, ['-version']).status === 0;
if (!has('ffmpeg') || !has('ffprobe')) { console.error('ffmpeg and ffprobe must be on PATH.'); process.exit(1); }

// ---------- serve everything from one fake origin so the canvas is never tainted ----------
const ORIGIN = 'http://reel.local';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const mediaUrl = (name, f) => (!f ? null : isData(f) ? f : `${ORIGIN}/media/${name}${path.extname(f).toLowerCase()}`);
const mediaMap = {};
for (const k of ['city', 'icon', 'phone']) if (files[k] && !isData(files[k])) mediaMap[path.basename(new URL(mediaUrl(k, files[k])).pathname)] = files[k];

const browser = await playwright.chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.route(`${ORIGIN}/**`, (route) => {
  const p = decodeURIComponent(new URL(route.request().url()).pathname);
  let f = null;
  if (p.startsWith('/media/')) f = mediaMap[p.slice(7)];
  else if (p.startsWith('/frames/')) f = path.join(tmp, p.slice(8));
  else f = path.join(root, p);
  if (!f || !f.startsWith(p.startsWith('/frames/') ? tmp : (p.startsWith('/media/') ? '' : root)) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'not found' });
  route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: mime[path.extname(f).toLowerCase()] || 'application/octet-stream' });
});
await page.goto(`${ORIGIN}/tools/render.html`);
const info = await page.evaluate(([p, u]) => window.RENDER.init(p, u), [project, { city: mediaUrl('city', files.city), icon: mediaUrl('icon', files.icon), phone: mediaUrl('phone', files.phone) }]);
const v = project.video || {};
const vin = +(v.in || 0);
console.log(`duration ${info.duration.toFixed(2)}s, recitation ${info.mainEnd.toFixed(2)}s`);

// ---------- video frames for the card ----------
const frameCount = Math.ceil(info.mainEnd * fps) + 12; // a little extra for the fade-out
if (files.video) {
  console.log('extracting video frames…');
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(vin), '-i', files.video, '-t', String(frameCount / fps),
    '-vf', `fps=${fps},scale='min(1920,iw)':-2`, '-q:v', '2', path.join(tmp, 'f%05d.jpg')], { stdio: 'inherit' });
  if (r.status !== 0) { console.error('ffmpeg could not read the video'); process.exit(1); }
}
const extracted = files.video ? fs.readdirSync(tmp).filter((f) => f.endsWith('.jpg')).length : 0;
const frameUrlAt = (t) => {
  if (!extracted || t > info.mainEnd + 0.4) return null;
  const i = Math.min(extracted, Math.max(1, Math.round(t * fps) + 1));
  return `${ORIGIN}/frames/f${String(i).padStart(5, '0')}.jpg`;
};

// ---------- stills only ----------
if (args.frames) {
  const dir = path.resolve(args['png-dir'] || path.join(root, 'out', 'stills'));
  fs.mkdirSync(dir, { recursive: true });
  for (const t of String(args.frames).split(',').map(Number)) {
    const b64 = await page.evaluate(([tt, url]) => window.RENDER.frame(tt, url, 'png'), [t, frameUrlAt(t)]);
    const f = path.join(dir, `${slug}-${t.toFixed(2)}.png`);
    fs.writeFileSync(f, Buffer.from(b64, 'base64')); console.log('wrote', f);
  }
  await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(0);
}

// ---------- full render ----------
fs.mkdirSync(path.dirname(out), { recursive: true });
const hasAudio = files.video && spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', files.video]).stdout.toString().trim() !== '';
const total = Math.round(info.duration * fps);
const fade = 0.7;
const ff = ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-'];
if (hasAudio) ff.push('-ss', String(vin), '-t', String(info.mainEnd + fade), '-i', files.video);
else ff.push('-f', 'lavfi', '-t', String(info.duration), '-i', 'anullsrc=r=48000:cl=stereo');
// loudness: phone recordings and mosque streams are often quiet. Measure the part that is used, then apply
// one fixed gain (linear loudnorm) so the dynamics of the recitation are kept; true peak stays under -1.5 dBTP.
let norm = '';
const target = args.loudness === 'off' ? null : +(args.loudness || -16);
if (hasAudio && target != null && Number.isFinite(target)) {
  const m = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-ss', String(vin), '-t', String(info.mainEnd), '-i', files.video,
    '-af', `loudnorm=I=${target}:TP=-1.5:LRA=20:print_format=json`, '-f', 'null', '-']).stderr.toString();
  const j = m.match(/\{[^{}]*"input_i"[^{}]*\}/);
  if (j) {
    const v = JSON.parse(j[0]);
    norm = `loudnorm=I=${target}:TP=-1.5:LRA=20:measured_I=${v.input_i}:measured_TP=${v.input_tp}:measured_LRA=${v.input_lra}:measured_thresh=${v.input_thresh}:offset=${v.target_offset}:linear=true,`;
    console.log(`loudness ${(+v.input_i).toFixed(1)} LUFS -> ${target} LUFS (peak ${(+v.input_tp).toFixed(1)} dBTP)`);
  }
}
ff.push('-filter_complex', hasAudio
  ? `[1:a]${norm}aresample=48000,afade=t=out:st=${info.mainEnd.toFixed(3)}:d=${fade},apad=whole_dur=${info.duration.toFixed(3)}[a]`
  : '[1:a]anull[a]');
ff.push('-map', '0:v', '-map', '[a]', '-t', info.duration.toFixed(3),
  '-c:v', 'libx264', '-preset', args.preset || 'slow', '-crf', String(args.crf || 16), '-pix_fmt', 'yuv420p', '-profile:v', 'high',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
  '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out);
const enc = spawn('ffmpeg', ff, { stdio: ['pipe', 'inherit', 'inherit'] });
const write = (buf) => new Promise((res) => (enc.stdin.write(buf) ? res() : enc.stdin.once('drain', res)));
const t0 = Date.now();
for (let i = 0; i < total; i++) {
  const t = i / fps;
  const b64 = await page.evaluate(([tt, url]) => window.RENDER.frame(tt, url), [t, frameUrlAt(t)]);
  await write(Buffer.from(b64, 'base64'));
  if (i % fps === 0) process.stdout.write(`\r${Math.round((100 * i) / total)}%  ${(i / fps).toFixed(0)}s/${info.duration.toFixed(0)}s  (${((Date.now() - t0) / 1000).toFixed(0)}s elapsed)`);
}
enc.stdin.end();
await new Promise((res) => enc.on('close', res));
await browser.close();
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\nwrote ${out}`);
