(() => {
'use strict';

/* =========================================================================
   Miftah — one 15-minute Chinese lesson a day.

   Session plan (evidence-based):
     0–3 min   retrieval of words due today (testing beats re-reading; spaced)
     then      new items one at a time: hear → see (pinyin, meaning, character
               + component story) → say it aloud (shadowing), each re-tested
               2 and 5 cards later (expanding retrieval, immediate feedback)
     then      mixed practice, recognition → recall as an item gets stronger
     ~11 min   the day's sentence: hear, say, build from word tiles
     rest      practice until the clock ends.
   Days 1–2 train hearing tones (perceptual training with feedback).
   ========================================================================= */

const { course: COURSE, TONES, PAIRS } = window.MIFTAH;
const ITEMS = Object.fromEntries(COURSE.flatMap((l) => l.items).map((i) => [i.id, i]));
const SESSION_MS = 15 * 60 * 1000;
const REVIEW_MS = 3 * 60 * 1000;
const SENTENCE_AT_MS = 11 * 60 * 1000;
const INTERVALS = [0, 1, 3, 7, 14, 30, 60]; // days until next review, by box

const app = document.getElementById('app');
const $ = (s, el = app) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[(Math.random() * a.length) | 0];
const pad = (n) => String(n).padStart(2, '0');
const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayNum = (k = dateKey()) => Math.round(Date.parse(k + 'T00:00:00Z') / 86400000);
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };

const svg = (body, size = 30, sw = 1.6) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const SPEAKER = '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>';
const ICON = {
  speak: svg(SPEAKER), speakLg: svg(SPEAKER, 44, 1.4),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>', 22, 1.8),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 34, 1.8),
  cross: svg('<path d="M7 7l10 10M17 7L7 17"/>', 34, 1.8),
  fin: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 24, 1.9),
  mouth: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20.5c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16.5 5.5a4 4 0 0 1 0 5"/><path d="M19.2 3a7.5 7.5 0 0 1 0 10"/>', 40, 1.5),
};
// Tone contour glyphs (pitch drawn as a line, high = top)
const CONTOUR = { 1: 'M5 7H35', 2: 'M5 21L35 6', 3: 'M5 11C13 27 23 27 35 7', 4: 'M5 6L35 23' };
const contour = (t, w = 40) => `<svg width="${w}" height="${w * 0.75}" viewBox="0 0 40 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="${CONTOUR[t]}"/></svg>`;
const contours = (p, w = 36) => [...p].map((t) => contour(t, w)).join('');
// Tone of every syllable in a pinyin string (0 = neutral), drawn under the pinyin.
const TONE_OF = {}; 'āēīōūǖ'.split('').forEach((c) => { TONE_OF[c] = 1; }); 'áéíóúǘ'.split('').forEach((c) => { TONE_OF[c] = 2; });
'ǎěǐǒǔǚ'.split('').forEach((c) => { TONE_OF[c] = 3; }); 'àèìòùǜ'.split('').forEach((c) => { TONE_OF[c] = 4; });
function sylTones(py) {
  return (py.toLowerCase().match(/[aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+/g) || []).map((g) => { for (const ch of g) if (TONE_OF[ch]) return TONE_OF[ch]; return 0; });
}
const toneRow = (py) => `<div class="tonerow" aria-hidden="true">${sylTones(py).map((t) => (t ? contour(t, 22) : '<i class="neutral"></i>')).join('')}</div>`;
const pinyin = (py) => `<div class="py">${esc(py)}</div>${toneRow(py)}`;



/* ---------- state ---------- */
const blank = () => ({ v: 3, t: 0, lang: null, lesson: 0, days: {}, items: {}, session: null });
let P = blank();
let me = null;
let screen = 'home';
let ticker = null;
let S = null;

/* ---------- server sync ---------- */
async function api(method, path, body, keepalive = false) {
  const res = await fetch(path, {
    method, credentials: 'same-origin', keepalive,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null; try { data = await res.json(); } catch { /* empty */ }
  if (!res.ok) { const e = new Error((data && data.error) || 'Something went wrong'); e.status = res.status; throw e; }
  return data;
}
const cacheKey = () => 'miftah:v3:' + (me ? me.username : '');
function cacheGet() { try { return JSON.parse(localStorage.getItem(cacheKey())); } catch { return null; } }
function cacheSet() { try { localStorage.setItem(cacheKey(), JSON.stringify(P)); } catch { /* off */ } }

let syncTimer = null, dirty = false, inflight = Promise.resolve();
function save(delay = 4000) {
  P.t = Date.now(); cacheSet(); dirty = true;
  if (syncTimer && delay >= 4000) return;
  clearTimeout(syncTimer); syncTimer = setTimeout(flush, delay);
}
function flush(keepalive = false) {
  clearTimeout(syncTimer); syncTimer = null;
  inflight = inflight.then(async () => { // one request at a time: an old snapshot never lands after a new one
    if (!me || !dirty) return;
    dirty = false;
    try { await api('PUT', '/api/progress', { data: P }, keepalive); }
    catch (e) { dirty = true; if (e.status === 401) { me = null; render(); } else syncTimer = setTimeout(flush, 20000); }
  });
  return inflight;
}
// The lesson clock only runs while the lesson is on screen.
addEventListener('visibilitychange', () => {
  if (screen === 'lesson' && S && !S.free) { if (document.hidden) pauseClock(); else runClock(); }
  if (document.hidden && dirty) flush(true);
});
addEventListener('pagehide', () => { if (screen === 'lesson' && S && !S.free) pauseClock(); if (dirty) flush(true); });

async function loadProgress() {
  let server = null;
  try { server = (await api('GET', '/api/progress')).data; } catch { /* offline */ }
  const local = cacheGet();
  const ok = (d) => d && d.v === 3;
  if (ok(server) && (!ok(local) || server.t >= local.t)) P = server;
  else if (ok(local)) P = local;
  else if (server && server.v === 2) P = { ...blank(), lang: server.lang, days: server.days || {} }; // new course: keep calendar
  else P = blank();
  if (P.session && (P.session.date !== dateKey() || remaining() <= 0)) finishSession(false); // started yesterday = counts
}

/* ---------- audio ---------- */
const synth = 'speechSynthesis' in window ? speechSynthesis : null;
const zhVoices = () => (synth ? synth.getVoices().filter((v) => /^(zh|cmn)/i.test(v.lang) && !/HK|TW|yue/i.test(v.lang)) : []);
const canHear = () => zhVoices().length > 0;
if (synth) synth.getVoices();
// Rotate voices when several exist (talker variability can help tone learning).
// Tapping play again within a few seconds replays the same word slowly.
let lastSaid = { text: '', at: 0 };
function say(text, vary = false, tapped = false) {
  if (!synth) return;
  synth.cancel();
  const slow = tapped && lastSaid.text === text && Date.now() - lastSaid.at < 6000;
  lastSaid = { text, at: Date.now() };
  const u = new SpeechSynthesisUtterance(text.replace(/[。？！，]/g, ' '));
  const vs = zhVoices(); const v = vary && vs.length > 1 && !slow ? pick(vs) : vs[0];
  u.lang = 'zh-CN'; u.rate = slow ? 0.45 : 0.78; if (v) u.voice = v;
  synth.speak(u);
}
// Wire a play button: first tap normal, repeat tap slow.
const playBtn = (el, text, vary = true) => el && el.addEventListener('click', () => say(text, vary, true));
let actx = null;
function chime() {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    [659.25, 880].forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.25;
      o.frequency.value = f; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.start(t); o.stop(t + 1);
    });
  } catch { /* no audio */ }
}

/* ---------- tones of a written syllable ---------- */
const MARKS = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
const VOWELS = /[aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+/g;
function toneVariants(py) {
  if (/[\s?.!,A-Z]/.test(py) || (py.match(VOWELS) || []).length !== 1) return null;
  for (const [, marks] of Object.entries(MARKS)) for (const m of marks) {
    const i = py.indexOf(m);
    if (i >= 0) return [...marks].map((k) => py.slice(0, i) + k + py.slice(i + 1));
  }
  return null; // neutral-tone syllables are skipped
}

/* ---------- spaced repetition ---------- */
function learn(id) {
  if (P.items[id]) return;
  P.items[id] = { b: 0, d: dayNum(), up: 0, c: 0, w: 0 };
  const d = P.days[P.session.date]; if (d) d.n = (d.n || 0) + 1;
  save();
}
function grade(id, ok) {
  const st = P.items[id]; if (!st) return;
  const today = dayNum();
  if (ok) {
    st.c++;
    if (st.up !== today) { st.b = Math.min(st.b + 1, INTERVALS.length - 1); st.up = today; } // at most one step per day
    st.d = today + INTERVALS[st.b];
  } else {
    st.w++; st.b = st.b > 2 ? 1 : 0; st.d = today; st.up = today;
  }
  if (S) S.seen[id] = (S.seen[id] || 0) + 1;
  save();
}

/* ---------- session engine ---------- */
const remaining = () => (!P.session ? 0 : P.session.paused != null ? P.session.paused : P.session.endsAt - Date.now());
const sessionOpen = () => !!P.session && P.session.date === dateKey() && remaining() > 0;
function pauseClock() { if (P.session && P.session.paused == null) { P.session.paused = Math.max(0, P.session.endsAt - Date.now()); save(0); } }
function runClock() { if (P.session && P.session.paused != null) { P.session.endsAt = Date.now() + P.session.paused; P.session.paused = null; save(0); } }

function startSession() {
  const today = dateKey();
  if (P.days[today]) return;
  P.session = { date: today, endsAt: Date.now() + SESSION_MS, paused: null, lesson: P.lesson < COURSE.length ? P.lesson : -1 };
  P.days[today] = { done: false, n: 0 };
  save(0);
  try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); actx.resume?.(); } catch { /* optional */ }
  openLesson();
}

function openLesson() {
  runClock();
  const lesson = P.session.lesson >= 0 ? COURSE[P.session.lesson] : null;
  const items = lesson ? lesson.items : [];
  const today = dayNum();
  const newIds = items.map((i) => i.id);
  S = {
    newIds,
    intro: items.filter((i) => i.kind !== 'sentence' && !P.items[i.id]).map((i) => i.id),
    sentence: (items.find((i) => i.kind === 'sentence') || {}).id || null,
    sentenceDone: false,
    review: shuffle(Object.keys(P.items).filter((id) => ITEMS[id] && !newIds.includes(id) && P.items[id].d <= today)),
    retest: [], seen: {}, last: null, card: null, practiced: 0,
  };
  if (S.sentence && P.items[S.sentence]) S.sentenceDone = true;
  screen = 'lesson';
  render();
}

function finishSession(show = true) {
  const s = P.session; if (!s) return;
  P.days[s.date] = { ...(P.days[s.date] || {}), done: true };
  if (s.lesson >= 0 && P.lesson === s.lesson) P.lesson = s.lesson + 1;
  P.session = null;
  save(0);
  S = null;
  if (show) { chime(); screen = 'end'; render(); }
}

// Finishing early is allowed once today's new words, their re-tests and the sentence are done.
const canFinish = () => !!S && !S.free && !S.intro.length && !S.retest.length && !S.review.length
  && (S.sentence ? S.sentenceDone : S.practiced >= 10);
const elapsed = () => (P.session ? SESSION_MS - remaining() : 0);

// Untimed revision outside the daily lesson: a short set of practice cards.
const FREE_CARDS = 12;
function openFree() {
  S = { free: true, done: 0, newIds: [], intro: [], sentence: null, sentenceDone: true, review: [], retest: [], seen: {}, last: null, card: null, practiced: 0 };
  screen = 'lesson';
  render();
}

function nextCard() {
  if (S.free) { if (S.done >= FREE_CARDS) return null; S.done++; }
  // 1. re-tests of just-introduced items
  S.retest.forEach((r) => r.in--);
  const due = S.retest.findIndex((r) => r.in <= 0);
  if (due >= 0) { const r = S.retest.splice(due, 1)[0]; return drill(r.id, r.stage); }
  // 2. warm-up review of items due today
  if (elapsed() < REVIEW_MS && S.review.length) return drill(S.review.shift(), 'review');
  // 3. new items
  if (S.intro.length) {
    const id = S.intro.shift();
    S.retest.push({ id, in: 2, stage: 'check1' }, { id, in: 5, stage: 'check2' });
    return { type: 'intro', id };
  }
  // 4. sentence of the day
  if (S.sentence && !S.sentenceDone && (elapsed() >= SENTENCE_AT_MS || S.practiced >= 14)) {
    S.sentenceDone = true;
    S.retest.push({ id: S.sentence, in: 1, stage: 'build' });
    return { type: 'intro', id: S.sentence };
  }
  // 5. mixed practice, weighted toward today's items, due items and weak items
  S.practiced++;
  const today = dayNum();
  const pool = Object.keys(P.items).filter((id) => ITEMS[id] && id !== S.last);
  if (!pool.length) return null;
  const weight = (id) => {
    const st = P.items[id]; let w = 1;
    if (S.newIds.includes(id)) w += Math.max(0, 8 - 2 * (S.seen[id] || 0));
    if (st.d <= today) w += 4;
    if ((ITEMS[id].kind === 'tone' || ITEMS[id].kind === 'pair') && !S.newIds.includes(id)) w *= 0.25; // on word days, tones are light upkeep
    return w + Math.max(0, 4 - st.b) + Math.min(st.w, 4);
  };
  const ws = pool.map(weight); let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  return drill(pool[ws.findIndex((w) => (r -= w) < 0)] || pool[0], 'practice');
}

function drill(id, stage) {
  const it = ITEMS[id];
  if (it.kind === 'tone') return { type: 'tone', id, stim: pick(TONES[it.tone]), answer: it.tone };
  if (it.kind === 'pair') { const s = pick(PAIRS); return { type: 'pair', id, stim: s, options: pairOptions(s[2]) }; }
  if (it.kind === 'sentence') return { type: 'build', id };
  const b = P.items[id] ? P.items[id].b : 0;
  const hear = canHear();
  let types;
  if (stage === 'check1') types = hear ? ['listen'] : ['read'];
  else if (stage === 'check2') types = ['recall'];
  else if (stage === 'review') types = b >= 2 ? ['say', 'say', 'recall'] : ['recall', hear ? 'listen' : 'read'];
  else if (b === 0) types = [hear ? 'listen' : 'read', 'read'];
  else if (b === 1) types = ['recall', hear ? 'listen' : 'read', 'tone'];
  else types = ['say', 'recall', 'read', hear ? 'listen' : 'read', 'tone'];
  if (!toneVariants(it.py) || !hear) types = types.filter((t) => t !== 'tone');
  if (!types.length) types = ['recall'];
  const type = pick(types);
  return { type, id, bare: b >= 2, options: type === 'say' ? null : options(it, type) };
}

function pairOptions(p) {
  const all = [...new Set(PAIRS.map((x) => x[2]))].filter((x) => x !== p);
  return shuffle([p, ...shuffle(all).slice(0, 3)]).sort();
}

function options(it, type) {
  if (type === 'tone') {
    const v = toneVariants(it.py);
    return v.map((t) => ({ t, ok: t === it.py }));
  }
  const field = type === 'recall' ? 'hz' : 'en';
  const words = Object.keys(P.items).map((id) => ITEMS[id]).filter((x) => x && x.kind === 'word');
  const near = COURSE.slice(0, Math.max(3, (P.session ? P.session.lesson : P.lesson) + 1)).flatMap((l) => l.items).filter((x) => x.kind === 'word');
  const pool = [...new Map([...words, ...near].map((x) => [x[field], x])).values()].filter((x) => x[field] !== it[field] && x.en !== it.en);
  return shuffle([it, ...shuffle(pool).slice(0, 3)]).map((x) => ({ t: x[field], py: x.py, ok: x === it }));
}

/* ---------- views ---------- */
function header() {
  return `<header class="top"><div class="mark">Miftah<span lang="ar">مفتاح</span></div>${me ? '<button class="link" id="out">Sign out</button>' : ''}</header>`;
}
function bindHeader() {
  $('#out')?.addEventListener('click', async () => {
    await flush();
    try { await api('POST', '/api/logout'); } catch { /* ignore */ }
    me = null; P = blank(); S = null; screen = 'home'; render();
  });
}

function authView(mode = 'register') {
  const reg = mode === 'register';
  app.innerHTML = `<main class="stage"><form class="auth" id="f" novalidate>
      <div class="mark">Miftah<span lang="ar">مفتاح</span></div>
      <label class="vh" for="u">Username</label>
      <input class="field" id="u" placeholder="Username" autocomplete="username" autocapitalize="none" spellcheck="false" required>
      <label class="vh" for="p">Password</label>
      <input class="field" id="p" type="password" placeholder="Password" autocomplete="${reg ? 'new-password' : 'current-password'}" required>
      <div class="err" id="e" role="alert"></div>
      <button class="btn" id="go">${reg ? 'Create account' : 'Sign in'}</button>
      <div class="switch"><button type="button" class="link" id="sw">${reg ? 'Sign in' : 'Create account'}</button></div>
    </form></main>`;
  $('#u').focus();
  $('#sw').addEventListener('click', () => authView(reg ? 'login' : 'register'));
  $('#f').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const btn = $('#go'); btn.disabled = true; $('#e').textContent = '';
    try {
      me = (await api('POST', reg ? '/api/register' : '/api/login', { username: $('#u').value, password: $('#p').value })).user;
      if (reg) { P = blank(); save(0); } else await loadProgress();
      screen = 'home'; render();
    } catch (e) { $('#e').textContent = e.message; btn.disabled = false; }
  });
}

function chooseView() {
  app.innerHTML = `${header()}<main class="stage"><div class="choose">
      <button class="lang" disabled aria-label="Arabic, coming soon"><span class="script ar" lang="ar">العربية</span><span class="soon" lang="ar">قريباً</span></button>
      <button class="lang" id="zh" aria-label="Chinese"><span class="script han" lang="zh-CN">中文</span></button>
    </div></main>`;
  bindHeader();
  $('#zh').addEventListener('click', () => { P.lang = 'zh'; save(0); render(); });
}

/* Journey calendar: Day 1 is the first lesson, one cell per day since then.
   done = filled, missed = ring, today pops in when just finished, tomorrow waits as a ghost. */
const startKey = () => Object.keys(P.days).sort()[0] || null;
function dayIndex(k = dateKey()) { const s = startKey(); return s ? dayNum(k) - dayNum(s) + 1 : 1; }
function calendar(pop = false) {
  const start = startKey(); const today = dateKey();
  const total = start ? dayNum(today) - dayNum(start) + 1 : 1;
  const cells = [];
  for (let i = 0; i < total; i++) {
    const k = start ? dateKey(new Date(Date.parse(start + 'T12:00:00') + i * 86400000)) : today;
    const done = P.days[k] && P.days[k].done;
    let cls = done ? 'done' : k === today ? 'today' : 'miss';
    if (done && pop && k === today) cls += ' pop';
    cells.push(`<i class="${cls}"><span>${i + 1}</span></i>`);
  }
  cells.push(`<i class="ghost"><span>${total + 1}</span></i>`);
  const size = total < 8 ? 'xl' : total < 22 ? 'lg' : total < 64 ? 'md' : 'sm';
  return `<div class="journey ${size}">${cells.join('')}</div>`;
}

function homeView() {
  const today = dateKey();
  const dayNo = dayIndex();
  const active = sessionOpen();
  const done = P.days[today] && P.days[today].done;
  const canReview = Object.keys(P.items).some((id) => ITEMS[id] && ITEMS[id].kind === 'word');
  const review = canReview ? '<button class="link review-link" id="rev">Review</button>' : '';
  let body;
  if (done) body = `${calendar()}<div class="next-in" id="next"></div>${review}`;
  else if (active) body = `<div class="day">Day ${dayNo}</div><div class="home-han" lang="zh-CN">学</div><button class="btn" id="go">Continue · <span id="rem">${mmss(remaining())}</span></button>${review}`;
  else body = `<div class="day">Day ${dayNo}</div><div class="home-han" lang="zh-CN">学</div><button class="btn" id="go">Start</button>${review}`;
  app.innerHTML = `${header()}<main class="stage home">${body}</main>`;
  bindHeader();
  $('#go')?.addEventListener('click', () => (active ? openLesson() : startSession()));
  $('#rev')?.addEventListener('click', () => { screen = 'review'; render(); });
  const tick = () => {
    if (active) {
      const left = remaining();
      if (left <= 0) { finishSession(false); render(); return; }
      const r = $('#rem'); if (r) r.textContent = mmss(left);
    } else if (done) {
      const mid = new Date(); mid.setHours(24, 0, 0, 0);
      const s = Math.max(0, Math.floor((mid - Date.now()) / 1000));
      const el = $('#next'); if (el) el.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
      if (s === 0) render();
    }
  };
  tick(); ticker = setInterval(tick, 1000);
}

function endView() {
  app.innerHTML = `${header()}<main class="stage end">${calendar(true)}<button class="btn" id="ok">OK</button></main>`;
  bindHeader();
  $('#ok').addEventListener('click', () => { screen = 'home'; render(); });
}

/* Review: every learned word as a tile (tap = hear + see), and a short untimed practice. */
function reviewView() {
  const learned = COURSE.flatMap((l) => l.items).filter((i) => P.items[i.id] && (i.kind === 'word' || i.kind === 'sentence'));
  const words = learned.filter((i) => i.kind === 'word');
  const sents = learned.filter((i) => i.kind === 'sentence');
  app.innerHTML = `<div class="lessonbar plain"><div class="row"><button class="close" id="x" aria-label="Back">${ICON.close}</button><span></span><span></span></div></div>
    <main class="revwrap">
      <button class="btn" id="practice">Practice</button>
      <div class="tiles">${words.map((w) => `<button class="tile" data-id="${esc(w.id)}" lang="zh-CN">${esc(w.hz)}</button>`).join('')}</div>
      ${sents.length ? `<div class="srows">${sents.map((w) => `<button class="srow" data-id="${esc(w.id)}" lang="zh-CN">${esc(w.hz)}</button>`).join('')}</div>` : ''}
    </main><div id="sheet"></div>`;
  $('#x').addEventListener('click', () => { screen = 'home'; render(); });
  $('#practice').addEventListener('click', openFree);
  app.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => {
    const it = ITEMS[b.dataset.id];
    say(it.hz);
    $('#sheet').innerHTML = `<div class="sheet-bg" id="bg"><div class="sheet" role="dialog" aria-modal="true">
        <div class="${it.kind === 'sentence' ? 'mid' : 'big'}" lang="zh-CN">${esc(it.hz)}</div>
        ${it.hint ? `<div class="hint">${esc(it.hint)}</div>` : ''}${pinyin(it.py)}<div class="en">${esc(it.en)}</div>
        <button class="speak" id="s2" aria-label="Play (tap again for slow)">${ICON.speak}</button></div></div>`;
    playBtn($('#s2'), it.hz, false);
    $('#bg').addEventListener('click', (e) => { if (!e.target.closest('#s2')) $('#sheet').innerHTML = ''; });
  }));
}

function lessonView() {
  const free = S && S.free;
  app.innerHTML = `<div class="lessonbar"><div class="row">
      <button class="close" id="x" aria-label="Close">${ICON.close}</button>
      <div class="clock" id="clock" role="timer">${free ? '' : mmss(remaining())}</div>
      <button class="close fin" id="fin" aria-label="Finish" hidden>${ICON.fin}</button></div>
      <div class="track"><b id="bar"></b></div></div>
    <main class="stage" id="card"></main>`;
  $('#x').addEventListener('click', () => { synth?.cancel(); const f = S && S.free; if (f) S = null; else pauseClock(); screen = f ? 'review' : 'home'; render(); });
  if (free) { showCard(); return; }
  $('#fin').addEventListener('click', () => { synth?.cancel(); clearInterval(ticker); document.title = 'Miftah'; finishSession(true); });
  const tick = () => {
    const left = remaining();
    $('#clock').textContent = mmss(left);
    $('#bar').style.width = `${Math.min(100, (1 - left / SESSION_MS) * 100)}%`;
    document.title = `${mmss(left)} · Miftah`;
    if (left <= 0) { clearInterval(ticker); document.title = 'Miftah'; finishSession(true); }
  };
  tick(); ticker = setInterval(tick, 250);
  showCard();
}

/* ---------- cards ---------- */
function showCard() {
  const box = $('#card'); if (!box || !S) return;
  S.key = null;
  const c = nextCard(); S.card = c;
  if (S.free) { const bar = $('#bar'); if (bar) bar.style.width = `${(S.done / FREE_CARDS) * 100}%`; }
  else { const fin = $('#fin'); if (fin) fin.hidden = !canFinish(); }
  if (!c) {
    if (S.free) { S = null; screen = 'review'; chime(); render(); return; }
    box.innerHTML = ''; return;
  }
  S.last = c.id;
  const it = ITEMS[c.id];
  const next = (ms = 0) => setTimeout(() => { if (screen === 'lesson' && S && S.card === c) showCard(); }, ms);
  const view = { intro: introCard, tone: toneCard, pair: pairCard, build: buildCard, say: sayCard }[c.type] || choiceCard;
  view(box, c, it, next);
}

function wrongThen(next, html) {
  $('#after').innerHTML = `${html || ''}<button class="btn" id="n">Next</button>`;
  $('#n').addEventListener('click', () => next()); $('#n').focus({ preventScroll: true });
  S.key = (e) => { if (e.key === 'Enter') next(); };
}

function introCard(box, c, it, next) {
  learn(c.id);
  if (it.kind === 'tone') {
    const ex = TONES[it.tone].slice(0, 3);
    box.innerHTML = `<div class="card"><div class="glyph">${contour(it.tone, 120)}</div>
        <div class="py big-py">${ex.map((x) => esc(x[1])).join(' &nbsp; ')}</div>
        <button class="speak" id="s" aria-label="Play">${ICON.speak}</button>
        <div class="gap"></div><button class="btn" id="n">Next</button></div>`;
    let k = 0; const play = () => { say(ex[k % ex.length][0], true); k++; };
    $('#s').addEventListener('click', play); setTimeout(play, 250); setTimeout(play, 1500);
    $('#n').addEventListener('click', () => next());
    return;
  }
  if (it.kind === 'pair') {
    box.innerHTML = `<div class="card"><div class="glyph">${contours(it.pattern, 84)}</div>
        <div class="mid" lang="zh-CN">${esc(it.hz)}</div>${pinyin(it.py)}<div class="en">${esc(it.en)}</div>
        <button class="speak" id="s" aria-label="Play">${ICON.speak}</button>
        <div class="gap"></div><button class="btn" id="n">Next</button></div>`;
    playBtn($('#s'), it.hz); setTimeout(() => say(it.hz), 250);
    $('#n').addEventListener('click', () => next());
    return;
  }
  // word or sentence: 1) hear + see   2) say it aloud
  const sentence = it.kind === 'sentence';
  box.innerHTML = `<div class="card">
      <div class="${sentence ? 'mid' : 'big'}" lang="zh-CN">${esc(it.hz)}</div>
      ${it.hint ? `<div class="hint" lang="zh-CN">${esc(it.hint)}</div>` : ''}
      ${pinyin(it.py)}<div class="en">${esc(it.en)}</div>
      <button class="speak" id="s" aria-label="Play (tap again for slow)">${ICON.speak}</button>
      <div class="gap"></div><button class="btn" id="n">Next</button></div>`;
  playBtn($('#s'), it.hz);
  setTimeout(() => say(it.hz), 250);
  $('#n').addEventListener('click', () => shadowStep(box, it, sentence, next));
  $('#n').focus({ preventScroll: true });
}

// Say it aloud (shadowing), then continue.
function shadowStep(box, it, sentence, next) {
  box.innerHTML = `<div class="card">
      <div class="mouth">${ICON.mouth}</div>
      <div class="${sentence ? 'mid' : 'big'} soft" lang="zh-CN">${esc(it.hz)}</div>${pinyin(it.py)}
      <button class="speak" id="s" aria-label="Play (tap again for slow)">${ICON.speak}</button>
      <div class="gap"></div><button class="btn" id="n">Said it</button></div>`;
  playBtn($('#s'), it.hz);
  setTimeout(() => say(it.hz, true), 200);
  $('#n').addEventListener('click', () => next());
  $('#n').focus({ preventScroll: true });
}

function choiceCard(box, c, it, next) {
  let prompt;
  if (c.type === 'read') prompt = `<div class="big" lang="zh-CN">${esc(it.hz)}</div>${c.bare ? '' : pinyin(it.py)}`;
  else if (c.type === 'recall') prompt = `<div class="prompt-en">${esc(it.en)}</div>`;
  else if (c.type === 'listen') prompt = `<button class="speak lg" id="s" aria-label="Play">${ICON.speakLg}</button>`;
  else prompt = `<div class="big" lang="zh-CN">${esc(it.hz)}</div><button class="speak" id="s" aria-label="Play">${ICON.speak}</button>`;
  const kind = c.type === 'recall' ? 'h' : c.type === 'tone' ? 'p' : '';
  box.innerHTML = `<div class="card">${prompt}
      <div class="opts ${c.type === 'tone' ? 'four' : ''}">${c.options.map((o, i) => `<button class="opt ${kind}" data-i="${i}">${
        kind === 'h' ? `<span lang="zh-CN">${esc(o.t)}</span><small>${esc(o.py)}</small>` : esc(o.t)}</button>`).join('')}</div>
      <div class="after" id="after"></div></div>`;
  playBtn($('#s'), it.hz);
  if (c.type === 'listen' || c.type === 'tone') setTimeout(() => say(it.hz, c.type === 'listen'), 250);
  let locked = false;
  const answer = (i) => {
    if (locked) return; locked = true;
    const ok = c.options[i].ok;
    app.querySelectorAll('.opt').forEach((b, k) => { b.disabled = true; if (c.options[k].ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    grade(c.id, ok);
    if (c.type !== 'listen' && c.type !== 'tone') say(it.hz);
    if (ok) return next(900);
    wrongThen(next, `<div class="reveal"><span class="han" lang="zh-CN">${esc(it.hz)}</span> ${esc(it.py)} · ${esc(it.en)}</div>`);
  };
  app.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.i)));
  S.key = (e) => { const n = +e.key; if (n >= 1 && n <= c.options.length) answer(n - 1); };
}

// Free recall: think/say it, then reveal and self-grade (strongest retrieval form)
function sayCard(box, c, it, next) {
  box.innerHTML = `<div class="card"><div class="prompt-en">${esc(it.en)}</div><div class="mouth dim">${ICON.mouth}</div>
      <div class="after" id="after"><button class="btn ghost" id="show">Show</button></div></div>`;
  const show = () => {
    say(it.hz);
    $('#after').innerHTML = `<div class="big" lang="zh-CN">${esc(it.hz)}</div>${pinyin(it.py)}
      <div class="self"><button class="selfb no" id="no" aria-label="Didn't know">${ICON.cross}</button><button class="selfb yes" id="yes" aria-label="Knew it">${ICON.check}</button></div>`;
    const done = (ok) => { grade(c.id, ok); next(); };
    $('#no').addEventListener('click', () => done(false)); $('#yes').addEventListener('click', () => done(true));
    S.key = (e) => { if (e.key === 'ArrowLeft' || e.key === '1') done(false); if (e.key === 'ArrowRight' || e.key === '2') done(true); };
  };
  $('#show').addEventListener('click', show);
  S.key = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } };
}

function toneCard(box, c, it, next) {
  const [hz, py] = c.stim; const hear = canHear();
  box.innerHTML = `<div class="card">
      ${hear ? `<button class="speak lg" id="s" aria-label="Play">${ICON.speakLg}</button>` : `<div class="mid">${esc(py)}</div>`}
      <div class="opts four tones">${[1, 2, 3, 4].map((t) => `<button class="opt" data-t="${t}" aria-label="Tone ${t}">${contour(t, 44)}</button>`).join('')}</div>
      <div class="after" id="after"></div></div>`;
  if (hear) { playBtn($('#s'), hz); setTimeout(() => say(hz, true), 250); }
  let locked = false;
  const answer = (t) => {
    if (locked) return; locked = true;
    const ok = t === c.answer;
    app.querySelectorAll('.opt').forEach((b) => { b.disabled = true; const bt = +b.dataset.t; if (bt === c.answer) b.classList.add('right'); else if (bt === t) b.classList.add('wrong'); });
    grade(c.id, ok);
    $('#after').innerHTML = `<div class="reveal py">${esc(py)}</div>`;
    if (ok) return next(1000);
    say(hz); wrongThen(next, `<div class="reveal py">${esc(py)}</div>`);
  };
  app.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.t)));
  S.key = (e) => { const n = +e.key; if (n >= 1 && n <= 4) answer(n); };
}

function pairCard(box, c, it, next) {
  const [hz, py, pat] = c.stim; const hear = canHear();
  box.innerHTML = `<div class="card">
      ${hear ? `<button class="speak lg" id="s" aria-label="Play">${ICON.speakLg}</button>` : `<div class="mid">${esc(py)}</div>`}
      <div class="opts two">${c.options.map((p, i) => `<button class="opt pairopt" data-i="${i}">${contours(p, 34)}</button>`).join('')}</div>
      <div class="after" id="after"></div></div>`;
  if (hear) { playBtn($('#s'), hz); setTimeout(() => say(hz, true), 250); }
  let locked = false;
  const answer = (i) => {
    if (locked) return; locked = true;
    const ok = c.options[i] === pat;
    app.querySelectorAll('.opt').forEach((b, k) => { b.disabled = true; if (c.options[k] === pat) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    grade(c.id, ok);
    const rev = `<div class="reveal"><span class="han" lang="zh-CN">${esc(hz)}</span> ${esc(py)}</div>`;
    $('#after').innerHTML = rev;
    if (ok) return next(1100);
    say(hz); wrongThen(next, rev);
  };
  app.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.i)));
  S.key = (e) => { const n = +e.key; if (n >= 1 && n <= 4) answer(n - 1); };
}

function buildCard(box, c, it, next) {
  const words = Object.keys(P.items).map((id) => ITEMS[id]).filter((x) => x && x.kind === 'word');
  const extras = shuffle(words.filter((x) => !it.hz.includes(x.hz))).slice(0, 2);
  const chips = shuffle([...it.words.map((w) => ({ hz: w, py: ITEMS[w] ? ITEMS[w].py : '' })), ...extras.map((x) => ({ hz: x.hz, py: x.py }))]);
  const target = it.words.join('');
  const placed = [];
  box.innerHTML = `<div class="card">
      <div class="prompt-en">${esc(it.en)}</div>
      <button class="speak" id="s" aria-label="Play">${ICON.speak}</button>
      <div class="slots" id="slots"></div>
      <div class="pool" id="pool">${chips.map((w, i) => `<button class="chip" data-i="${i}"><span class="h" lang="zh-CN">${esc(w.hz)}</span><span class="p">${esc(w.py)}</span></button>`).join('')}</div>
      <div class="after" id="after"></div></div>`;
  playBtn($('#s'), it.hz);
  setTimeout(() => say(it.hz), 250);
  const slots = $('#slots'); let locked = false;
  const text = () => placed.map((i) => chips[i].hz).join('');
  const draw = () => {
    slots.innerHTML = placed.map((i, k) => `<button class="chip" data-k="${k}"><span class="h" lang="zh-CN">${esc(chips[i].hz)}</span><span class="p">${esc(chips[i].py)}</span></button>`).join('');
    app.querySelectorAll('#pool .chip').forEach((b) => b.classList.toggle('used', placed.includes(+b.dataset.i)));
    slots.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => { if (!locked) { placed.splice(+b.dataset.k, 1); draw(); } }));
    if (text().length >= target.length) check();
  };
  const check = () => {
    locked = true;
    const ok = text() === target;
    slots.classList.add(ok ? 'right' : 'wrong');
    grade(c.id, ok); say(it.hz);
    if (ok) return next(1500);
    wrongThen(next, `<div class="answer"><div class="mid" lang="zh-CN">${esc(it.hz)}</div><div class="en">${esc(it.py)}</div></div><div class="gap" style="height:16px"></div>`);
  };
  app.querySelectorAll('#pool .chip').forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.i; if (locked || placed.includes(i)) return; placed.push(i); draw();
  }));
}

document.addEventListener('keydown', (e) => {
  if (screen === 'lesson' && S && S.key && !e.metaKey && !e.ctrlKey && !e.altKey) S.key(e);
});

function render() {
  clearInterval(ticker); if (S) S.key = null;
  document.title = 'Miftah';
  if (!me) return authView();
  if (!P.lang) return chooseView();
  if (screen === 'lesson' && S && S.free) return lessonView();
  if (screen === 'lesson' && sessionOpen()) { if (!S || S.free) openLesson(); else lessonView(); return; }
  if (screen === 'end') return endView();
  if (screen === 'review') return reviewView();
  screen = 'home';
  homeView();
}

(async function init() {
  try { me = (await api('GET', '/api/me')).user; } catch { me = null; }
  if (me) await loadProgress();
  render();
})();
})();
