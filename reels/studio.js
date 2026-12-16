/* Reel Studio: editor UI around ReelEngine. */
(async function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const E = window.ReelEngine;
  const round2 = (x) => Math.round(x * 100) / 100;
  const fmt = (s) => { s = Math.max(0, s || 0); const m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const WAQF = /[ۖ-ۜ]/;

  // ---------------------------------------------------------------- dialogs (no window.confirm: it is blocked in sandboxed hosts)
  function ask(msg, yes = 'OK') {
    return new Promise((res) => {
      $('#askMsg').textContent = msg; $('#askYes').textContent = yes; $('#askModal').classList.add('on');
      const done = (v) => { $('#askModal').classList.remove('on'); $('#askYes').onclick = $('#askNo').onclick = null; res(v); };
      $('#askYes').onclick = () => done(true); $('#askNo').onclick = () => done(false);
    });
  }
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { localStorage.setItem(k, v); },
  };

  // ---------------------------------------------------------------- toast
  let toastTimer;
  function toast(msg, ms = 2600) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), ms);
  }

  // ---------------------------------------------------------------- project model
  const BLANK = {
    version: 1,
    title: ['One good recitation from', 'a different city.'],
    city: { name: '', country: '', nameAr: '', countryAr: '', flag: '' },
    reciter: { name: '', nameAr: '', handle: '', style: '', styleAr: '' },
    riwayah: 'hafs', prayer: 'fajr',
    surah: 1, ayahFrom: 1, ayahTo: 7,
    translationSource: 'Saheeh International', refLine: '',
    summary: { en: '', ar: '' }, extraTags: '',
    segments: [],
    video: { in: 0, out: null, zoom: 1, fx: 0.5, fy: 0.5 },
    outro: { phone: false, phoneTitle: ['Find Qari {reciter}', 'and more reciters like him on {brand}.'], endVerse: { seg: null, highlight: null, tr: '' }, endHold: 2.6 },
    brand: { name: 'Your App', color: '#d8a400', cta: 'Try {brand} today', platforms: 'Free on iOS · Android · Web', handle: '' },
    media: {},
  };
  function normalize(p) {
    const n = Object.assign(clone(BLANK), p || {});
    for (const k of ['city', 'reciter', 'summary', 'video', 'outro', 'brand', 'media']) n[k] = Object.assign(clone(BLANK[k]), (p || {})[k] || {});
    n.outro.endVerse = Object.assign(clone(BLANK.outro.endVerse), ((p || {}).outro || {}).endVerse || {});
    if (!Array.isArray(n.outro.phoneTitle)) n.outro.phoneTitle = clone(BLANK.outro.phoneTitle);
    if (!Array.isArray(n.title)) n.title = clone(BLANK.title);
    n.segments = (n.segments || []).map((s) => ({ ...s, times: (s.times || []).map((x) => (x == null ? null : +x)) }));
    if (!n.id) n.id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    return n;
  }

  // library in localStorage
  const LS = 'reelStudio.v1';
  let lib = { current: null, items: {} };
  try { lib = JSON.parse(store.get(LS)) || lib; } catch { /* first run */ }
  let project;
  if (lib.current && lib.items[lib.current]) project = normalize(lib.items[lib.current]);
  else {
    project = normalize(window.REEL_SAMPLE || {}); project.sample = true; project.id = 'example';
    lib.items[project.id] = project; lib.current = project.id;
  }
  let saveTimer;
  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      project.updated = Date.now(); lib.items[project.id] = project; lib.current = project.id;
      try { store.set(LS, JSON.stringify(lib)); } catch {
        toast('Browser storage is full: use “Save .json” to keep this reel (large images take space).', 5000);
      }
      refreshProjectSelect();
    }, 350);
  }

  // ---------------------------------------------------------------- boot assets
  await E.loadFonts();
  const canvas = $('#preview'), ctx = canvas.getContext('2d');
  const video = $('#video');
  let hasVideo = false;
  const media = { frame: null, city: null, flag: null, icon: null, phone: null };
  let P = null;

  function quran(n) { return window.ReelQuran.get(n); }
  function wordsOf(seg) {
    if (seg.text) return seg.text.trim().split(/\s+/);
    const w = window.ReelQuran.words(project.surah, seg.ayah);
    return w.slice((seg.from || 1) - 1, seg.to || undefined);
  }
  function rebuild() {
    P = E.prepare(project, quran);
    const sur = surahs[(project.surah || 1) - 1], to = project.ayahTo && project.ayahTo !== project.ayahFrom ? '–' + project.ayahTo : '';
    $('[data-k="refLine"]').placeholder = sur ? `auto: ${sur[2]} ${project.ayahFrom}${to}` : 'auto';
  }

  // ---------------------------------------------------------------- static selects
  const surahs = window.REEL_SURAHS;
  $('#surahSelect').innerHTML = surahs.map((s) => `<option value="${s[0]}">${s[0]}. ${s[2]} (${s[3]}) · ${s[4]} ayat</option>`).join('');
  $('#riwayahSelect').innerHTML = Object.entries(window.REEL_RIWAYAT).map(([k, v]) => `<option value="${k}">${v.display.replace('Riwāyah ', '')}</option>`).join('');
  $('#prayerSelect').innerHTML = Object.entries(window.REEL_PRAYERS).map(([k, v]) => `<option value="${k}">${v.en || 'Not in prayer'}</option>`).join('');
  const countryOf = {};
  for (const [, country, , , code] of window.REEL_PRESETS) countryOf[code] = country;
  $('#flagSelect').innerHTML = '<option value="">No flag</option>' + Object.keys(window.REEL_FLAGS).sort((a, b) => (countryOf[a] || a).localeCompare(countryOf[b] || b))
    .map((c) => `<option value="${c}">${ReelLib.flagEmoji(c)} ${countryOf[c] || c.toUpperCase()}</option>`).join('');
  {
    const byCountry = {};
    window.REEL_PRESETS.forEach((r, i) => { (byCountry[r[1]] = byCountry[r[1]] || []).push([r, i]); });
    $('#presetSelect').innerHTML = '<option value="">Choose a city…</option>' + Object.keys(byCountry).sort().map((c) =>
      `<optgroup label="${ReelLib.flagEmoji(byCountry[c][0][0][4])} ${c}">${byCountry[c].map(([r, i]) => `<option value="${i}">${r[0]}</option>`).join('')}</optgroup>`).join('');
  }

  // ---------------------------------------------------------------- binding
  function getPath(o, path) { return path.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o); }
  function setPath(o, path, v) {
    const ks = path.split('.'); let a = o;
    ks.slice(0, -1).forEach((k, i) => { if (a[k] == null) a[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[k]; });
    a[ks[ks.length - 1]] = v;
  }
  function syncInputs() {
    $$('[data-k]').forEach((el) => {
      if (el === document.activeElement) return;
      const v = getPath(project, el.dataset.k);
      if (el.type === 'checkbox') el.checked = !!v;
      else el.value = v == null ? '' : v;
    });
  }
  $$('[data-k]').forEach((el) => {
    el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'color' ? 'change' : 'input', async () => {
      let v = el.type === 'checkbox' ? el.checked : el.value;
      if (el.hasAttribute('data-num')) v = v === '' ? null : +v;
      setPath(project, el.dataset.k, v);
      const k = el.dataset.k;
      if (project.sample && k !== 'outro.phone') project.sample = false;
      if (k === 'surah') { project.summary = { en: '', ar: '' }; await window.ReelQuran.load(project.surah); const n = surahs[project.surah - 1][4]; project.ayahFrom = 1; project.ayahTo = Math.min(n, 3); syncInputs(); }
      if (k === 'ayahFrom' || k === 'ayahTo') clampAyat();
      if (k === 'city.flag') await loadFlag();
      changed(k.startsWith('outro.endVerse') || k === 'surah' ? 'structure' : 'field');
    });
  });
  function clampAyat() {
    const n = surahs[project.surah - 1][4];
    project.ayahFrom = Math.min(n, Math.max(1, project.ayahFrom || 1));
    project.ayahTo = Math.min(n, Math.max(project.ayahFrom, project.ayahTo || project.ayahFrom));
  }

  let capTimer;
  function changed(kind = 'field') {
    rebuild(); persist(); badges();
    if (kind === 'structure') { renderSegs(); renderEnd(); }
    if (kind === 'times') updateChipTimes();
    clearTimeout(capTimer); capTimer = setTimeout(() => { $('#caption').value = ReelLib.caption(project); }, 250);
  }

  // ---------------------------------------------------------------- media
  async function loadFlag() { media.flag = await ReelLib.flagImage(project.city.flag); }
  async function loadImages() {
    const m = project.media || {};
    for (const k of ['city', 'icon', 'phone']) {
      media[k] = m[k] ? await ReelLib.loadImage(m[k]).catch(() => null) : null;
      const thumb = $('#' + k + 'Thumb'); if (thumb) thumb.style.backgroundImage = m[k] ? `url("${m[k]}")` : '';
    }
    $('#cityName').textContent = m.city ? 'City photo' : 'No photo: a skyline illustration is drawn instead';
    $('#iconName').textContent = m.icon ? 'App icon' : 'App icon (square). Default: your initial in gold';
    $('#phoneName').textContent = m.phone ? 'App screenshot' : 'App screenshot (portrait)';
  }
  function downscale(file, maxW, maxH, type, q) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const s = Math.min(1, maxW / img.width, maxH / img.height);
        const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        res(c.toDataURL(type, q));
      };
      img.onerror = () => rej(new Error('Not an image'));
      img.src = url;
    });
  }
  const IMG = { city: [700, 700, 'image/jpeg', 0.88], icon: [512, 512, 'image/png'], phone: [760, 3200, 'image/jpeg', 0.88] };
  let pickKind = null;
  $$('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    pickKind = b.dataset.pick; const fi = $('#fileInput');
    fi.accept = pickKind === 'video' ? 'video/*' : pickKind === 'project' ? '.json,application/json' : 'image/*'; fi.value = ''; fi.click();
  }));
  $$('[data-clear]').forEach((b) => b.addEventListener('click', async () => {
    delete project.media[b.dataset.clear]; await loadImages(); changed();
  }));
  $('#fileInput').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (pickKind === 'video') return loadVideo(f);
    if (pickKind === 'project') return openProjectFile(f);
    try {
      project.media[pickKind] = await downscale(f, ...IMG[pickKind]);
      if (pickKind === 'phone') project.outro.phone = true;
      await loadImages(); syncInputs(); changed();
    } catch (err) { toast(err.message); }
  });

  function loadVideo(file) {
    if (video.src) URL.revokeObjectURL(video.src);
    video.src = URL.createObjectURL(file);
    project.media.videoName = file.name;
    video.onloadedmetadata = () => {
      hasVideo = true;
      if (project.video.out == null || project.video.out > video.duration) {
        const last = lastWordTime();
        project.video.out = round2(Math.min(video.duration, last != null ? (project.video.in || 0) + last + 2.2 : video.duration));
      }
      syncInputs(); changed(); seek(t);
      $('#videoName').textContent = `${file.name} · ${fmt(video.duration)}`;
      $('#videoWarn').hidden = true;
      toast('Video added. Next: build the lines for your verses, then tap-sync.');
    };
    video.onerror = () => toast('This browser cannot play that video file.');
  }
  function lastWordTime() {
    let m = null;
    for (const s of project.segments) for (const x of s.times || []) if (x != null && (m == null || x > m)) m = x;
    return m;
  }
  // drag & drop onto the preview
  const wrap = $('#previewWrap');
  ['dragenter', 'dragover'].forEach((ev) => wrap.addEventListener(ev, (e) => { e.preventDefault(); wrap.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach((ev) => wrap.addEventListener(ev, (e) => { e.preventDefault(); wrap.classList.remove('drag'); }));
  wrap.addEventListener('drop', (e) => {
    const f = e.dataTransfer.files[0]; if (!f) return;
    if (f.type.startsWith('video/')) loadVideo(f);
    else if (f.name.endsWith('.json')) openProjectFile(f);
    else toast('Drop a video file (or a project .json)');
  });

  // ---------------------------------------------------------------- audio graph (fades + recording)
  let actx = null, gainNode = null;
  function ensureAudio() {
    if (actx || !hasVideo) return;
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const src = actx.createMediaElementSource(video);
      gainNode = actx.createGain(); src.connect(gainNode); gainNode.connect(actx.destination);
    } catch { actx = null; }
  }
  function setGain(g) {
    if (gainNode) gainNode.gain.value = g; else video.volume = Math.max(0, Math.min(1, g));
  }

  // ---------------------------------------------------------------- transport
  let t = 0, playing = false, clock = 'wall', wallBase = 0;
  const vin = () => +project.video.in || 0;
  function play(from = t) {
    if (from >= P.duration - 0.05) from = 0;
    t = from; playing = true; ensureAudio(); if (actx && actx.state === 'suspended') actx.resume();
    if (hasVideo && from < P.mainEnd + 0.7) {
      clock = 'video'; video.currentTime = vin() + from;
      video.play().catch(() => { clock = 'wall'; wallBase = performance.now() - from * 1000; });
    } else { clock = 'wall'; wallBase = performance.now() - from * 1000; }
    $('#play').textContent = '❚❚';
  }
  function pause() { playing = false; video.pause(); $('#play').textContent = '▶'; }
  function seek(x) {
    t = Math.max(0, Math.min(P ? P.duration : 0, x));
    if (playing) { play(t); return; }
    if (hasVideo && t < P.mainEnd + 0.5) video.currentTime = vin() + t;
  }
  $('#play').addEventListener('click', () => (playing ? pause() : play()));

  // ---------------------------------------------------------------- render loop
  let lastSeg = -2;
  function frame() {
    if (playing) {
      if (clock === 'video') {
        t = video.currentTime - vin();
        if (t >= P.mainEnd + 0.7 || video.ended) { clock = 'wall'; wallBase = performance.now() - t * 1000; video.pause(); }
      } else t = (performance.now() - wallBase) / 1000;
      if (t >= P.duration) { t = P.duration; if (exporting) finishExport(); else pause(); }
    }
    setGain(E.audioGain(P, t));
    media.frame = hasVideo && t <= P.mainEnd + 0.4 && video.readyState >= 2 ? video : null;
    E.draw(ctx, P, t, media);
    if ($('#safeZones').checked && !exporting) drawSafeZones();
    $('#time').textContent = `${fmt(t)} / ${fmt(P.duration)}`;
    drawTimeline();
    let k = -1; P.segs.forEach((s, i) => { if (s.start <= t) k = i; });
    if (t > P.mainEnd) k = -1;
    if (k !== lastSeg) { lastSeg = k; $$('.seg').forEach((el, i) => el.classList.toggle('active', i === k)); }
    requestAnimationFrame(frame);
  }
  function drawSafeZones() {
    ctx.save(); ctx.fillStyle = 'rgba(255,40,80,0.13)';
    ctx.fillRect(0, 0, 1080, 210); ctx.fillRect(0, 1920 - 400, 1080, 400); ctx.fillRect(1080 - 140, 210, 140, 1920 - 610);
    ctx.fillStyle = 'rgba(200,0,40,0.6)'; ctx.font = '600 24px "Reel Sans"'; ctx.textAlign = 'center';
    ctx.fillText('Instagram UI covers the red areas', 540, 1920 - 360); ctx.restore();
  }

  // timeline strip
  const tl = $('#timeline'), tctx = tl.getContext('2d');
  function drawTimeline() {
    const dpr = window.devicePixelRatio || 1, w = tl.clientWidth * dpr, h = tl.clientHeight * dpr;
    if (tl.width !== w || tl.height !== h) { tl.width = w; tl.height = h; }
    const X = (s) => (s / P.duration) * w;
    tctx.clearRect(0, 0, w, h);
    tctx.fillStyle = '#f5f6f8'; tctx.fillRect(0, 0, w, h);
    P.segs.forEach((s, i) => {
      const x0 = X(s.start), x1 = X(i + 1 < P.segs.length ? P.segs[i + 1].start : P.mainEnd);
      tctx.fillStyle = i % 2 ? '#e7e9ef' : '#dfe3ec'; tctx.fillRect(x0, h * 0.18, Math.max(1, x1 - x0 - 1), h * 0.64);
      tctx.fillStyle = '#141416';
      s.times.forEach((x) => { if (x != null) tctx.fillRect(X(x), h * 0.3, Math.max(1, dpr), h * 0.4); });
      tctx.fillStyle = '#6b7280'; tctx.font = `${10 * dpr}px "Reel Sans"`; tctx.fillText(String(i + 1), x0 + 3 * dpr, h * 0.18 + 11 * dpr);
    });
    tctx.fillStyle = 'rgba(216,164,0,0.25)'; tctx.fillRect(X(P.mainEnd), h * 0.18, w - X(P.mainEnd), h * 0.64);
    tctx.fillStyle = '#b8860b'; tctx.font = `600 ${10 * dpr}px "Reel Sans"`; tctx.fillText('ending', X(P.mainEnd) + 4 * dpr, h * 0.18 + 11 * dpr);
    tctx.fillStyle = '#d8a400'; tctx.fillRect(X(t) - dpr, 0, 2 * dpr, h);
  }
  let scrubbing = false;
  const scrubTo = (e) => { const r = tl.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * P.duration); };
  tl.addEventListener('pointerdown', (e) => { scrubbing = true; tl.setPointerCapture(e.pointerId); if (playing) pause(); scrubTo(e); });
  tl.addEventListener('pointermove', (e) => { if (scrubbing) scrubTo(e); });
  tl.addEventListener('pointerup', () => { scrubbing = false; });

  // ---------------------------------------------------------------- automatic line building
  const mctx = document.createElement('canvas').getContext('2d');
  function autoSegments() {
    clampAyat();
    const ayat = quran(project.surah); if (!ayat) return [];
    mctx.font = `${E.L.arabicSize}px "Reel Quran"`;
    const sp = mctx.measureText(' ').width * 1.05, segs = [];
    for (let a = project.ayahFrom; a <= project.ayahTo; a++) {
      const words = ayat[a - 1][0].split(' ');
      const ws = words.map((w) => mctx.measureText(w).width);
      const cum = []; ws.reduce((acc, w, i) => (cum[i] = acc + w + (i ? sp : 0)), 0);
      const total = cum[cum.length - 1] + mctx.measureText(E.toArabicDigits(a)).width + sp;
      const n = Math.max(1, Math.ceil(total / 700));
      const breaks = []; let prev = -1;
      for (let j = 1; j < n; j++) {
        const target = (j * total) / n; let best = null, bestScore = 1e9;
        for (let i = prev + 1; i < words.length - (n - j); i++) {
          const score = Math.abs(cum[i] - target) - (WAQF.test(words[i]) ? 110 : 0);
          if (score < bestScore) { bestScore = score; best = i; }
        }
        breaks.push(best); prev = best;
      }
      const bounds = [-1, ...breaks, words.length - 1];
      const en = ayat[a - 1][1].split(/\s+/); const parts = []; let enPrev = 0;
      for (let j = 1; j < bounds.length; j++) {
        let cut = en.length;
        if (j < bounds.length - 1) {
          cut = Math.round((cum[bounds[j]] / cum[cum.length - 1]) * en.length);
          let bestC = cut, bestD = 99;
          for (let c = Math.max(enPrev + 1, cut - 3); c <= Math.min(en.length - 1, cut + 3); c++) if (/[,;:.!?]$/.test(en[c - 1]) && Math.abs(c - cut) < bestD) { bestD = Math.abs(c - cut); bestC = c; }
          cut = Math.max(enPrev + 1, Math.min(en.length - 1, bestC));
        }
        parts.push(en.slice(enPrev, cut).join(' ')); enPrev = cut;
      }
      for (let j = 1; j < bounds.length; j++) segs.push({ ayah: a, from: bounds[j - 1] + 2, to: bounds[j] + 1, tr: parts[j - 1] || '', times: [] });
    }
    return segs;
  }
  $('#buildSegs').addEventListener('click', async () => {
    await window.ReelQuran.load(project.surah);
    const timed = project.segments.some((s) => (s.times || []).some((x) => x != null));
    if (timed && !(await ask('Replace the current lines and their word timings?', 'Replace'))) return;
    project.segments = autoSegments();
    project.outro.endVerse = { seg: null, highlight: null, tr: '' };
    if (project.translationSource === 'The Clear Quran, Dr. Mustafa Khattab' || !project.translationSource) project.translationSource = 'Saheeh International';
    syncInputs(); changed('structure');
    toast(`${project.segments.length} lines built. Check the English of each line, then tap-sync.`);
  });

  // ---------------------------------------------------------------- segment editor
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function renderSegs() {
    const ayat = quran(project.surah);
    const maxA = surahs[project.surah - 1][4];
    $('#segList').innerHTML = project.segments.map((s, i) => {
      const words = wordsOf(s); const ayahLen = ayat && ayat[s.ayah - 1] ? ayat[s.ayah - 1][0].split(' ').length : words.length;
      return `<div class="seg" data-i="${i}">
        <div class="head"><span class="idx">${i + 1}</span>Ayah <input type="number" min="1" max="${maxA}" value="${s.ayah}" data-f="ayah">
          words <input type="number" min="1" max="${ayahLen}" value="${s.from || 1}" data-f="from">–<input type="number" min="1" max="${ayahLen}" value="${s.to || ayahLen}" data-f="to">
</div>
        <div class="chips">${words.map((w, k) => `<span class="chip" data-w="${k}">${esc(w)}<small></small></span>`).join('')}${(s.end != null ? s.end : (s.to || ayahLen) >= ayahLen) ? `<span class="chip marker">${E.toArabicDigits(s.ayah)}</span>` : ''}</div>
        <textarea data-f="tr" placeholder="English for this line">${esc(s.tr)}</textarea>
        <div class="btns"><button class="small" data-a="sync" title="Tap-sync from this line onward">▶ Sync</button><button class="small" data-a="minus" title="All words of this line 0.05 s earlier">−0.05</button><button class="small" data-a="plus" title="All words of this line 0.05 s later">+0.05</button><button class="small ghost" data-a="clear" title="Clear this line's word times">Clear</button><span class="sp"></span>
          <button class="small ghost" data-a="up" title="Move up">▲</button><button class="small ghost" data-a="down" title="Move down">▼</button><button class="small ghost" data-a="dup" title="Duplicate (for repeated passages)">⧉</button><button class="small ghost danger" data-a="del" title="Delete line">✕</button></div>
      </div>`;
    }).join('') || '<div class="hint">No lines yet. Choose verses above and click “Build lines”.</div>';
    updateChipTimes(); lastSeg = -2;
  }
  function updateChipTimes() {
    $$('.seg').forEach((el) => {
      const s = project.segments[+el.dataset.i]; if (!s) return;
      $$('.chip[data-w]', el).forEach((c) => {
        const k = +c.dataset.w, x = (s.times || [])[k];
        c.querySelector('small').textContent = x != null ? x.toFixed(2) : '·';
        c.classList.toggle('timed', x != null);
        c.classList.toggle('cur', !!sync && sync.s === +el.dataset.i && sync.w === k);
      });
    });
  }
  $('#segList').addEventListener('input', (e) => {
    const el = e.target.closest('.seg'); if (!el) return;
    const i = +el.dataset.i, s = project.segments[i], f = e.target.dataset.f;
    if (f === 'tr') { s.tr = e.target.value; changed(); return; }
  });
  $('#segList').addEventListener('change', (e) => {
    const el = e.target.closest('.seg'); if (!el) return;
    const i = +el.dataset.i, s = project.segments[i], f = e.target.dataset.f;
    if (f === 'ayah' || f === 'from' || f === 'to') {
      s[f] = Math.max(1, +e.target.value || 1);
      if (f === 'ayah') { s.from = 1; s.to = window.ReelQuran.words(project.surah, s.ayah).length; }
      if (s.to < s.from) s.to = s.from;
      s.times = []; delete s.start; changed('structure');
    }
  });
  $('#segList').addEventListener('click', async (e) => {
    const el = e.target.closest('.seg'); if (!el) return;
    const i = +el.dataset.i, segs = project.segments, s = segs[i];
    const chip = e.target.closest('.chip[data-w]');
    if (chip) { const x = (s.times || [])[+chip.dataset.w]; if (x != null) { pause(); seek(Math.max(0, x - 0.35)); } else if (P.segs[i]) { pause(); seek(P.segs[i].start); } return; }
    const a = e.target.dataset.a; if (!a) return;
    if (a === 'up' && i > 0) { [segs[i - 1], segs[i]] = [segs[i], segs[i - 1]]; }
    else if (a === 'down' && i < segs.length - 1) { [segs[i + 1], segs[i]] = [segs[i], segs[i + 1]]; }
    else if (a === 'dup') { const c = clone(s); c.times = []; delete c.start; segs.splice(i + 1, 0, c); }
    else if (a === 'del') { if (!(await ask(`Delete line ${i + 1}?`, 'Delete'))) return; segs.splice(i, 1); }
    else if (a === 'clear') { s.times = []; delete s.start; }
    else if (a === 'plus' || a === 'minus') { const d = a === 'plus' ? 0.05 : -0.05; s.times = (s.times || []).map((x) => (x == null ? null : round2(Math.max(0, x + d)))); if (s.start != null) s.start = round2(s.start + d); changed('times'); return; }
    else if (a === 'sync') { startSync(i); return; }
    changed('structure');
  });
  $('#addSeg').addEventListener('click', () => {
    const last = project.segments[project.segments.length - 1];
    project.segments.push(last ? { ...clone(last), times: [], start: undefined } : { ayah: project.ayahFrom, from: 1, to: 3, tr: '', times: [] });
    changed('structure');
  });

  // end card
  function renderEnd() {
    const n = project.segments.length;
    $('#endSegSelect').innerHTML = project.segments.map((s, i) => `<option value="${i}">${i + 1}: ${esc((s.tr || '').slice(0, 48))}</option>`).join('');
    const ev = project.outro.endVerse; const k = ev.seg != null && ev.seg < n ? ev.seg : n - 1;
    $('#endSegSelect').value = String(k);
    const s = project.segments[k];
    $('#endChips').innerHTML = s ? wordsOf(s).map((w, j) => `<span class="chip ${ev.highlight === j ? 'hl' : ''}" data-w="${j}">${esc(w)}</span>`).join('') : '';
  }
  $('#endSegSelect').addEventListener('change', (e) => { project.outro.endVerse.seg = +e.target.value; project.outro.endVerse.highlight = null; changed('structure'); });
  $('#endChips').addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    const ev = project.outro.endVerse; if (ev.seg == null) ev.seg = project.segments.length - 1;
    ev.highlight = ev.highlight === +c.dataset.w ? null : +c.dataset.w; changed('structure');
    pause(); seek(P.endStart + 1.2);
  });

  // ---------------------------------------------------------------- tap sync
  let sync = null;
  const latencyEl = $('#latency');
  latencyEl.value = store.get('reelStudio.latency') || '0.08';
  latencyEl.addEventListener('change', () => { try { store.set('reelStudio.latency', latencyEl.value); } catch { /* private mode */ } });
  function startSync(s = 0) {
    if (!hasVideo) { toast('Add the recitation video first (step 3).'); return; }
    if (!project.segments.length) { toast('Build the lines first (step 4).'); return; }
    for (let i = s; i < project.segments.length; i++) { project.segments[i].times = []; delete project.segments[i].start; }
    let prev = null; for (let i = 0; i < s; i++) for (const x of project.segments[i].times || []) if (x != null) prev = x;
    sync = { s, w: 0 }; changed('times');
    $('#syncBar').classList.add('on');
    video.playbackRate = +$('#syncSpeed').value;
    play(s === 0 ? 0 : Math.max(0, (prev ?? 0) - 0.8));
    updateSyncUI();
  }
  function updateSyncUI() {
    if (!sync) return;
    const seg = project.segments[sync.s]; if (!seg) return;
    const words = wordsOf(seg);
    $('#syncLbl').textContent = `Line ${sync.s + 1} of ${project.segments.length} · word ${sync.w + 1} of ${words.length}`;
    $('#syncWord').innerHTML = words.map((w, k) => (k === sync.w ? `<b>${esc(w)}</b>` : esc(w))).join(' ');
    updateChipTimes();
    const el = $(`.seg[data-i="${sync.s}"]`); if (el && sync.w === 0) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function tap() {
    if (!sync) return;
    const seg = project.segments[sync.s]; const n = wordsOf(seg).length;
    seg.times = seg.times || [];
    seg.times[sync.w] = round2(Math.max(0, t - (+latencyEl.value || 0) * video.playbackRate));
    sync.w++;
    if (sync.w >= n) { sync.s++; sync.w = 0; }
    changed('times');
    if (sync.s >= project.segments.length) { stopSync(true); return; }
    updateSyncUI();
  }
  function undoTap() {
    if (!sync) return;
    if (sync.w > 0) sync.w--; else if (sync.s > 0) { sync.s--; sync.w = wordsOf(project.segments[sync.s]).length - 1; } else return;
    project.segments[sync.s].times[sync.w] = null; changed('times'); updateSyncUI();
  }
  function stopSync(done) {
    sync = null; $('#syncBar').classList.remove('on'); video.playbackRate = 1; pause(); updateChipTimes();
    if (done) {
      const last = lastWordTime();
      if (last != null) { const want = round2(vin() + last + 2.2); if (project.video.out == null || project.video.out < vin() + last + 0.5) project.video.out = Math.min(want, video.duration || want); }
      syncInputs(); changed();
      toast('All words synced. Play it back, and nudge a line with ±0.05 s if needed.', 4000);
    }
  }
  $('#syncAll').addEventListener('click', () => startSync(0));
  $('#tapBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
  $('#syncUndo').addEventListener('click', undoTap);
  $('#syncStop').addEventListener('click', () => stopSync(false));
  $('#syncSpeed').addEventListener('change', (e) => { video.playbackRate = +e.target.value; });

  // video in/out helpers
  $('#setIn').addEventListener('click', () => {
    if (!hasVideo) return; const abs = video.currentTime, d = abs - vin();
    project.video.in = round2(abs);
    project.segments.forEach((s) => { s.times = (s.times || []).map((x) => (x == null ? null : round2(x - d))); if (s.start != null) s.start = round2(s.start - d); });
    t = 0; syncInputs(); changed('times');
  });
  $('#setOut').addEventListener('click', () => { if (!hasVideo) return; project.video.out = round2(vin() + t); syncInputs(); changed(); });
  $('#autoOut').addEventListener('click', () => {
    const last = lastWordTime(); if (last == null) { toast('Sync the words first.'); return; }
    project.video.out = round2(vin() + last + 2.2); syncInputs(); changed();
  });

  // keyboard
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.type !== 'range' && document.activeElement.type !== 'checkbox';
    if (sync) {
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) tap(); return; }
      if (e.code === 'Backspace' && !typing) { e.preventDefault(); undoTap(); return; }
      if (e.code === 'Escape') { stopSync(false); return; }
    }
    if (typing) return;
    if (e.code === 'Space' || e.code === 'KeyK') { e.preventDefault(); playing ? pause() : play(); }
    else if (e.code === 'ArrowLeft') seek(t - (e.shiftKey ? 0.1 : 1));
    else if (e.code === 'ArrowRight') seek(t + (e.shiftKey ? 0.1 : 1));
  });

  // ---------------------------------------------------------------- city presets & new project
  const cityFromPreset = (r) => ({ name: r[0], country: r[1], nameAr: r[2], countryAr: r[3], flag: r[4] });
  $('#presetSelect').addEventListener('change', async (e) => {
    const r = window.REEL_PRESETS[+e.target.value]; e.target.value = ''; if (!r) return;
    if (project.sample) { await newProject(cityFromPreset(r)); return; } // keep the example intact
    Object.assign(project.city, cityFromPreset(r));
    delete project.media.city;
    await loadFlag(); await loadImages(); syncInputs(); changed();
  });
  async function newProject(city) {
    const keep = { brand: clone(project.brand), title: clone(project.title), outro: { ...clone(BLANK.outro), phone: project.outro.phone, phoneTitle: clone(project.outro.phoneTitle) }, media: { icon: project.media.icon, phone: project.media.phone }, riwayah: project.riwayah, prayer: project.prayer };
    await switchTo(normalize({ ...keep, city: city || {} }), true);
    toast(city ? `New reel for ${city.name}. Add the reciter, the video and the verses.` : 'New reel. Pick the city, add the video, choose the verses.', 4000);
  }
  $('#btnNew').addEventListener('click', async () => { await newProject(null); $('#presetSelect').focus(); });
  function refreshProjectSelect() {
    const items = Object.values(lib.items).sort((a, b) => (b.updated || 0) - (a.updated || 0));
    $('#projectSelect').innerHTML = items.map((p) => {
      const s = surahs[(p.surah || 1) - 1];
      return `<option value="${p.id}">${p.sample ? 'Example: ' : ''}${ReelLib.flagEmoji(p.city && p.city.flag)} ${esc((p.city && p.city.name) || 'Untitled')} · ${s ? s[2] : ''} ${p.ayahFrom || ''}${p.ayahTo && p.ayahTo !== p.ayahFrom ? '–' + p.ayahTo : ''}</option>`;
    }).join('') + '<option value="__del">🗑 Delete this reel…</option>';
    $('#projectSelect').value = project.id;
  }
  $('#projectSelect').addEventListener('change', async (e) => {
    const id = e.target.value;
    if (id === '__del') {
      e.target.value = project.id;
      if (Object.keys(lib.items).length < 2) { toast('This is your only reel.'); return; }
      if (!(await ask(`Delete the ${project.city.name || 'untitled'} reel from this browser?`, 'Delete'))) return;
      delete lib.items[project.id]; const next = Object.values(lib.items)[0];
      await switchTo(normalize(next), false); return;
    }
    if (lib.items[id]) await switchTo(normalize(lib.items[id]), false);
  });
  async function switchTo(p, isNew) {
    pause(); if (sync) stopSync(false);
    project = p; lib.items[p.id] = p; lib.current = p.id;
    if (isNew) { hasVideo = false; video.removeAttribute('src'); video.load(); $('#videoName').textContent = 'No video yet. Drop one on the preview or choose a file.'; }
    await window.ReelQuran.load(project.surah);
    if (isNew && !project.segments.length) project.segments = autoSegments();
    await loadFlag(); await loadImages(); syncInputs(); t = 0; changed('structure'); persist(); videoNotice();
  }
  function videoNotice() {
    const w = $('#videoWarn');
    if (!hasVideo && project.media.videoName) { w.hidden = false; w.textContent = `Re-attach “${project.media.videoName}”: videos aren't stored in the browser.`; }
    else w.hidden = true;
  }

  // ---------------------------------------------------------------- open / save
  $('#btnSave').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(project, null, 1)], { type: 'application/json' });
    download(blob, `reel-${slug()}.json`);
  });
  $('#btnOpen').addEventListener('click', () => { pickKind = 'project'; const fi = $('#fileInput'); fi.accept = '.json,application/json'; fi.value = ''; fi.click(); });
  async function openProjectFile(f) {
    try {
      const p = normalize(JSON.parse(await f.text()));
      if (lib.items[p.id] && !(await ask('This reel is already in your list. Replace it with the file?', 'Replace'))) p.id = normalize({}).id;
      await switchTo(p, false); toast('Project opened.');
    } catch (err) { toast('Could not read that project file.'); }
  }
  const slug = () => String(project.city.name || 'reel').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'reel';
  // Inside a claude.ai artifact, files go through the `downloads` capability; elsewhere a normal download link.
  const hostDownloads = window.claude && window.claude.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
  let lastBlob = null;
  async function download(blob, name) {
    lastBlob = { blob, name };
    const dl = await Promise.race([hostDownloads, new Promise((r) => setTimeout(() => r(null), window.claude ? 15000 : 0))]);
    if (dl) {
      try { await dl.save({ filename: name, data: blob }); toast('Saved ' + name, 3500); return true; }
      catch (err) {
        if (err && err.code === 'declined') { toast('Save cancelled.'); return false; }
        if (err && err.code === 'rate_limited') { toast('Another save is still open. Try again in a moment.'); return false; }
        if (err && err.code === 'host_unavailable') { toast('This app cannot save files: open the studio in a browser to save.', 5000); return false; }
      }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return true;
  }
  $('#copyCaption').addEventListener('click', async () => {
    const txt = $('#caption').value;
    try { await navigator.clipboard.writeText(txt); toast('Caption copied.'); } catch { $('#caption').select(); document.execCommand('copy'); toast('Caption copied.'); }
  });

  // ---------------------------------------------------------------- export (MediaRecorder)
  let exporting = false, recorder = null, chunks = [], exportCanceled = false, exTimer = null;
  function pickMime() {
    const list = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4d0028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    return list.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
  }
  $('#btnExport').addEventListener('click', async () => {
    if (exporting) return;
    if (!window.MediaRecorder || !canvas.captureStream) { toast('This browser cannot record video. Use Chrome, Edge or Safari, or the HD renderer.', 5000); return; }
    if (!hasVideo && !(await ask('No recitation video is attached. Export without it?', 'Export anyway'))) return;
    if (sync) stopSync(false);
    pause(); ensureAudio(); if (actx && actx.state === 'suspended') await actx.resume();
    const mime = pickMime();
    const vStream = canvas.captureStream(30);
    const tracks = [...vStream.getVideoTracks()];
    let dest = null;
    if (actx && gainNode) { dest = actx.createMediaStreamDestination(); gainNode.connect(dest); tracks.push(...dest.stream.getAudioTracks()); }
    recorder = new MediaRecorder(new MediaStream(tracks), { mimeType: mime || undefined, videoBitsPerSecond: 16_000_000, audioBitsPerSecond: 192_000 });
    chunks = []; exportCanceled = false;
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      if (dest) try { gainNode.disconnect(dest); } catch { /* already gone */ }
      clearInterval(exTimer); exporting = false;
      if (exportCanceled) { $('#exportModal').classList.remove('on'); toast('Export cancelled.'); return; }
      const type = recorder.mimeType || mime || 'video/webm';
      const file = new Blob(chunks, { type }), name = `reel-${slug()}.${type.includes('mp4') ? 'mp4' : 'webm'}`;
      $('#exTitle').textContent = 'Your reel is ready'; $('#exBar').style.width = '100%';
      $('#exHint').textContent = `${name} · ${(file.size / 1048576).toFixed(1)} MB`;
      $('#exCancel').textContent = 'Close'; $('#exSave').hidden = false; $('#exportModal').classList.add('on');
      lastBlob = { blob: file, name };
      download(file, name);
    };
    $('#exTitle').textContent = 'Recording your reel…'; $('#exBar').style.width = '0%'; $('#exCancel').textContent = 'Cancel'; $('#exSave').hidden = true;
    $('#exHint').textContent = `Keep this tab open and in front · ${mime.includes('mp4') ? 'MP4' : 'WebM'} · ${Math.ceil(P.duration)} s`;
    $('#exportModal').classList.add('on');
    exporting = true; video.playbackRate = 1;
    t = 0; E.draw(ctx, P, 0, media);
    if (hasVideo) { video.currentTime = vin(); await new Promise((r) => (video.readyState >= 2 && !video.seeking ? r() : video.addEventListener('seeked', r, { once: true }))); }
    recorder.start(500); play(0);
    exTimer = setInterval(() => { $('#exBar').style.width = `${Math.min(100, (t / P.duration) * 100).toFixed(1)}%`; }, 200);
  });
  function finishExport() { pause(); if (recorder && recorder.state !== 'inactive') setTimeout(() => recorder.stop(), 150); }
  $('#exCancel').addEventListener('click', () => {
    if (exporting) { exportCanceled = true; finishExport(); } else $('#exportModal').classList.remove('on');
  });
  $('#exSave').addEventListener('click', () => { if (lastBlob) download(lastBlob.blob, lastBlob.name); });

  // ---------------------------------------------------------------- badges
  function badges() {
    const set = (id, txt, cls) => { const b = $(id); b.textContent = txt; b.className = 'badge ' + (cls || ''); };
    set('#bCity', project.city.name ? `${ReelLib.flagEmoji(project.city.flag)} ${project.city.name}` : 'choose', project.city.name ? 'ok' : 'warn');
    set('#bReciter', project.reciter.name || 'add name', project.reciter.name ? 'ok' : 'warn');
    set('#bVideo', hasVideo ? '✓' : 'missing', hasVideo ? 'ok' : 'warn');
    const s = surahs[project.surah - 1];
    set('#bVerses', `${s[2]} ${project.ayahFrom}–${project.ayahTo} · ${project.segments.length} lines`);
    let tot = 0, done = 0; project.segments.forEach((sg) => { const n = wordsOf(sg).length; tot += n; for (let k = 0; k < n; k++) if ((sg.times || [])[k] != null) done++; });
    set('#bSync', `${done}/${tot} words`, tot && done === tot ? 'ok' : 'warn');
    set('#bOutro', project.outro.phone ? 'phone + end card' : 'end card');
    set('#bBrand', project.brand.name || '');
  }

  // ---------------------------------------------------------------- go
  await window.ReelQuran.load(project.surah);
  if (!project.segments.length) project.segments = autoSegments();
  await loadFlag(); await loadImages();
  syncInputs(); rebuild(); renderSegs(); renderEnd(); badges(); refreshProjectSelect(); videoNotice();
  $('#caption').value = ReelLib.caption(project);
  persist();
  requestAnimationFrame(frame);
  window.__studio = { get project() { return project; }, get P() { return P; }, seek, play, pause, tap, startSync, get t() { return t; } };
})();
