// Renders taha.html to an MP4.  Usage:
//   node render.js [audio.wav|mp4] [out.mp4] [--from 0 --to 37] [--stills 6.4,14,28.6] [--jobs 3]
// Needs: node + playwright (Chromium) + ffmpeg.  The page draws each frame deterministically from time t.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const [audio, outFile = 'taha-20-13-15.mp4'] = pos, DIR = __dirname, FPS = 30, JOBS = +opt('jobs', 3);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript' };
const server = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(DIR) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => server.listen(0, r)); const url = `http://localhost:${server.address().port}/taha.html`;
  const browser = await chromium.launch();
  const open = async () => { const p = await browser.newPage(); p.on('pageerror', e => console.error('page error:', e.message)); await p.goto(url); await p.evaluate(() => window.ready); return p; };
  const shot = async (p, t, f) => fs.writeFileSync(f, Buffer.from((await p.evaluate(t => window.renderFrame(t), t)).split(',')[1], 'base64'));
  if (opt('stills')) {
    const p = await open(); for (const t of opt('stills').split(',')) { await shot(p, +t, path.join(DIR, `still-${t}.jpg`)); console.log('still', t); }
  } else {
    const p0 = await open(), END = await p0.evaluate(() => window.END); await p0.close();
    const a = Math.round(+opt('from', 0) * FPS), b = Math.round(+opt('to', END) * FPS) - 1, frames = path.join(DIR, 'frames');
    fs.mkdirSync(frames, { recursive: true });
    const chunk = Math.ceil((b - a + 1) / JOBS);
    await Promise.all([...Array(JOBS).keys()].map(async j => {
      const p = await open();
      for (let i = a + j * chunk; i <= Math.min(b, a + (j + 1) * chunk - 1); i++) { await shot(p, i / FPS, path.join(frames, `f${String(i).padStart(5, '0')}.jpg`)); if (i % 60 === 0) console.log('frame', i); }
    }));
    const ff = ['-y', '-framerate', String(FPS), '-start_number', String(a), '-i', path.join(frames, 'f%05d.jpg')];
    if (audio) ff.push('-ss', String(a / FPS), '-i', audio, '-c:a', 'aac', '-b:a', '192k', '-shortest');
    ff.push('-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', outFile);
    execFileSync('ffmpeg', ff, { stdio: 'inherit' }); console.log('wrote', outFile);
  }
  await browser.close(); server.close();
})();
