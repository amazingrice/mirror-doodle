(() => {
'use strict';

/* ---------- basics ---------- */
const COURSE = window.MIFTAH_COURSE;
const ITEMS = Object.fromEntries(COURSE.flatMap((l) => l.items).map((i) => [i.id, i]));
const SESSION_MS = 15 * 60 * 1000;
const INTERVALS = [0, 1, 2, 4, 7, 15, 30]; // days until next review, by box

const app = document.getElementById('app');
const $ = (s, el = app) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[(Math.random() * a.length) | 0];
const pad = (n) => String(n).padStart(2, '0');
const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayNum = (k = dateKey()) => Math.round(Date.parse(k + 'T00:00:00Z') / 86400000);
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };

const ICON = {
  speak: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  speakLg: '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  close: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  check: '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};

/* ---------- state ---------- */
const blank = () => ({ v: 2, t: 0, lang: null, lesson: 0, days: {}, items: {}, session: null });
let P = blank();
let me = null;
let screen = 'home';
let ticker = null;

/* ---------- server ---------- */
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

const cacheKey = () => 'miftah:v2:' + (me ? me.username : '');
function cacheGet() { try { return JSON.parse(localStorage.getItem(cacheKey())); } catch { return null; } }
function cacheSet() { try { localStorage.setItem(cacheKey(), JSON.stringify(P)); } catch { /* storage off */ } }

let syncTimer = null, dirty = false;
function save(delay = 4000) {
  P.t = Date.now(); cacheSet(); dirty = true;
  if (syncTimer && delay >= 4000) return;
  clearTimeout(syncTimer); syncTimer = setTimeout(flush, delay);
}
let inflight = Promise.resolve();
function flush(keepalive = false) {
  clearTimeout(syncTimer); syncTimer = null;
  // one request at a time, so an older snapshot can never land after a newer one
  inflight = inflight.then(async () => {
    if (!me || !dirty) return;
    dirty = false;
    try { await api('PUT', '/api/progress', { data: P }, keepalive); }
    catch (e) { dirty = true; if (e.status === 401) { me = null; render(); } else syncTimer = setTimeout(flush, 20000); }
  });
  return inflight;
}
addEventListener('visibilitychange', () => { if (document.hidden && dirty) flush(true); });
addEventListener('pagehide', () => { if (dirty) flush(true); });

async function loadProgress() {
  let server = null;
  try { server = (await api('GET', '/api/progress')).data; } catch { /* offline */ }
  const local = cacheGet();
  const ok = (d) => d && d.v === 2;
  P = ok(server) && (!ok(local) || server.t >= local.t) ? server : ok(local) ? local : blank();
  if (P.session && Date.now() >= P.session.endsAt) finishSession(false);
}

/* ---------- audio ---------- */
const synth = 'speechSynthesis' in window ? speechSynthesis : null;
const zhVoice = () => synth && synth.getVoices().find((v) => /^zh[-_](CN|Hans)/i.test(v.lang)) || synth && synth.getVoices().find((v) => /^zh/i.test(v.lang));
if (synth) { synth.getVoices(); synth.onvoiceschanged = () => {}; }
function say(text) {
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[。？！，]/g, ' '));
  u.lang = 'zh-CN'; u.rate = 0.8;
  const v = zhVoice(); if (v) u.voice = v;
  synth.speak(u);
}
const canListen = () => !!zhVoice();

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

/* ---------- tones ---------- */
const MARKS = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
const VOWELS = /[aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+/g;
function toneVariants(py) {
  if (/[\s?.!A-Z]/.test(py) || (py.match(VOWELS) || []).length !== 1) return null;
  for (const [base, marks] of Object.entries(MARKS)) {
    for (const m of marks) {
      const i = py.indexOf(m);
      if (i >= 0) return [...marks].map((k) => py.slice(0, i) + k + py.slice(i + 1)).concat(py.slice(0, i) + base + py.slice(i + 1));
    }
  }
  // neutral tone syllable (e.g. "ma"): mark a/e, else o in "ou", else the last vowel
  let i = py.search(/[ae]/); if (i < 0) i = py.indexOf('ou'); if (i < 0) { const m = [...py.matchAll(/[iouü]/g)]; i = m.length ? m[m.length - 1].index : -1; }
  if (i < 0) return null;
  return [...MARKS[py[i]]].map((k) => py.slice(0, i) + k + py.slice(i + 1)).concat(py);
}

/* ---------- session engine ---------- */
let S = null; // runtime state for the open lesson

function startSession() {
  const today = dateKey();
  if (P.days[today]) return;
  P.session = { date: today, endsAt: Date.now() + SESSION_MS, lesson: P.lesson < COURSE.length ? P.lesson : -1 };
  P.days[today] = { done: false, n: 0 };
  save(0);
  try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); actx.resume?.(); } catch { /* optional */ }
  openLesson();
}

function openLesson() {
  const lesson = P.session.lesson >= 0 ? COURSE[P.session.lesson] : null;
  const newIds = lesson ? lesson.items.map((i) => i.id) : [];
  S = { newIds, intro: newIds.filter((id) => !P.items[id]), check: null, hits: {}, last: null, card: null };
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

function learnedWords() { return Object.keys(P.items).filter((id) => ITEMS[id] && !ITEMS[id].words); }

function nextCard() {
  if (S.check) { const id = S.check; S.check = null; return drill(id, true); }
  if (S.intro.length) return { type: 'intro', id: S.intro.shift() };
  const today = dayNum();
  const pool = Object.keys(P.items).filter((id) => ITEMS[id] && id !== S.last);
  if (!pool.length) return null;
  const weight = (id) => {
    const st = P.items[id]; let w = 1;
    if (S.newIds.includes(id) && (S.hits[id] || 0) < 3) w += 8;
    if (st.d <= today) w += 4;
    return w + Math.max(0, 4 - st.b) + Math.min(st.w, 4);
  };
  const ws = pool.map(weight); let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  const id = pool[ws.findIndex((w) => (r -= w) < 0)] || pool[0];
  return drill(id, false);
}

function drill(id, easy) {
  const it = ITEMS[id];
  if (it.words) return { type: 'build', id };
  const st = P.items[id];
  const types = ['read'];
  if (canListen()) types.push('listen');
  if (!easy && st.b >= 1) types.push('recall', 'recall');
  if (!easy && toneVariants(it.py)) types.push('tone');
  const type = pick(types);
  return { type, id, options: options(it, type) };
}

function options(it, type) {
  if (type === 'tone') {
    const v = toneVariants(it.py);
    return shuffle([it.py, ...shuffle(v.filter((x) => x !== it.py)).slice(0, 3)]).map((t) => ({ t, ok: t === it.py }));
  }
  const field = type === 'read' ? 'en' : 'hz';
  const learned = learnedWords().map((id) => ITEMS[id]);
  const near = COURSE.slice(0, Math.max(1, (P.session ? P.session.lesson : P.lesson) + 1)).flatMap((l) => l.items).filter((x) => !x.words);
  const pool = [...new Map([...learned, ...near].map((x) => [x[field], x])).values()].filter((x) => x[field] !== it[field] && x.py !== it.py);
  const wrong = shuffle(pool).slice(0, 3);
  return shuffle([it, ...wrong]).map((x) => ({ t: x[field], ok: x === it }));
}

function introduce(id) {
  if (!P.items[id]) {
    P.items[id] = { b: 0, d: dayNum(), c: 0, w: 0 };
    const d = P.days[P.session.date]; if (d) d.n = (d.n || 0) + 1;
    save();
  }
}

function grade(id, ok) {
  const st = P.items[id]; if (!st) return;
  if (ok) { st.c++; st.b = Math.min(st.b + 1, INTERVALS.length - 1); st.d = dayNum() + INTERVALS[st.b]; S.hits[id] = (S.hits[id] || 0) + 1; }
  else { st.w++; st.b = 0; st.d = dayNum(); }
  save();
}

/* ---------- views ---------- */
function header() {
  return `<header class="top"><div class="mark">Miftah<span lang="ar">مفتاح</span></div>${me ? '<button class="link" id="out">Sign out</button>' : ''}</header>`;
}
function bindHeader() {
  $('#out')?.addEventListener('click', async () => {
    await flush();
    try { await api('POST', '/api/logout'); } catch { /* ignore */ }
    me = null; P = blank(); screen = 'home'; render();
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

function weekDots() {
  const out = [];
  for (let n = 6; n >= 0; n--) {
    const d = new Date(); d.setDate(d.getDate() - n); const k = dateKey(d);
    out.push(`<i class="${P.days[k] && P.days[k].done ? 'on' : ''} ${n === 0 ? 'today' : ''}"></i>`);
  }
  return `<div class="week" aria-hidden="true">${out.join('')}</div>`;
}

function homeView() {
  const today = dateKey();
  const dayNo = Object.values(P.days).filter((d) => d.done).length + (P.days[today] && P.days[today].done ? 0 : 1);
  const active = P.session && Date.now() < P.session.endsAt;
  const done = P.days[today] && P.days[today].done;
  let body;
  if (active) {
    body = `<div class="day">Day ${dayNo}</div><div class="home-han" lang="zh-CN">学</div>
      <button class="btn" id="go">Continue · <span id="rem">${mmss(P.session.endsAt - Date.now())}</span></button>`;
  } else if (done) {
    body = `<div class="done-mark">${ICON.check}</div><div class="next-in" id="next"></div>`;
  } else {
    body = `<div class="day">Day ${dayNo}</div><div class="home-han" lang="zh-CN">学</div><button class="btn" id="go">Start</button>`;
  }
  app.innerHTML = `${header()}<main class="stage home">${body}${weekDots()}</main>`;
  bindHeader();
  $('#go')?.addEventListener('click', () => (active ? openLesson() : startSession()));
  clearInterval(ticker);
  const tick = () => {
    if (active) {
      const left = P.session.endsAt - Date.now();
      if (left <= 0) { finishSession(false); render(); return; }
      const r = $('#rem'); if (r) r.textContent = mmss(left);
    } else if (done) {
      const mid = new Date(); mid.setHours(24, 0, 0, 0);
      const s = Math.max(0, Math.floor((mid - Date.now()) / 1000));
      const n = $('#next'); if (n) n.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
      if (s === 0) render();
    }
  };
  tick(); ticker = setInterval(tick, 1000);
}

function lessonView() {
  app.innerHTML = `<div class="lessonbar"><div class="row">
      <button class="close" id="x" aria-label="Close">${ICON.close}</button>
      <div class="clock" id="clock" role="timer">${mmss(P.session.endsAt - Date.now())}</div><span></span></div>
      <div class="track"><b id="bar"></b></div></div>
    <main class="stage" id="card"></main>`;
  $('#x').addEventListener('click', () => { synth?.cancel(); screen = 'home'; render(); });
  clearInterval(ticker);
  const tick = () => {
    const left = P.session ? P.session.endsAt - Date.now() : 0;
    $('#clock').textContent = mmss(left);
    $('#bar').style.width = `${Math.min(100, (1 - left / SESSION_MS) * 100)}%`;
    document.title = `${mmss(left)} · Miftah`;
    if (left <= 0) { clearInterval(ticker); document.title = 'Miftah'; finishSession(true); }
  };
  tick(); ticker = setInterval(tick, 250);
  showCard();
}

function showCard() {
  const box = $('#card'); if (!box || !S) return;
  S.key = null;
  const c = nextCard(); S.card = c;
  if (!c) { box.innerHTML = ''; return; }
  S.last = c.id;
  const it = ITEMS[c.id];
  const next = (ms = 0) => setTimeout(() => { if (screen === 'lesson' && S && S.card === c) showCard(); }, ms);

  if (c.type === 'intro') {
    introduce(c.id);
    const sentence = !!it.words;
    box.innerHTML = `<div class="card">
        <div class="${sentence ? 'mid' : 'big'}" lang="zh-CN">${esc(it.hz)}</div>
        <div class="py">${esc(it.py)}</div><div class="en">${esc(it.en)}</div>
        <button class="speak" id="s" aria-label="Play">${ICON.speak}</button>
        <div class="gap"></div><button class="btn" id="n">Next</button></div>`;
    $('#s').addEventListener('click', () => say(it.hz));
    $('#n').addEventListener('click', () => { S.check = c.id; next(); });
    $('#n').focus({ preventScroll: true });
    setTimeout(() => say(it.hz), 200);
    return;
  }

  if (c.type === 'build') return buildCard(box, c, it, next);

  // multiple choice
  let prompt;
  if (c.type === 'read') prompt = `<div class="big" lang="zh-CN">${esc(it.hz)}</div>`;
  else if (c.type === 'recall') prompt = `<div class="prompt-en">${esc(it.en)}</div>`;
  else if (c.type === 'listen') prompt = `<button class="speak lg" id="s" aria-label="Play">${ICON.speakLg}</button>`;
  else prompt = `<div class="big" lang="zh-CN">${esc(it.hz)}</div><button class="speak" id="s" aria-label="Play">${ICON.speak}</button>`;
  const cls = c.type === 'read' ? '' : c.type === 'tone' ? 'p' : 'h';
  box.innerHTML = `<div class="card">${prompt}
      <div class="opts">${c.options.map((o, i) => `<button class="opt ${cls}" data-i="${i}" ${cls === 'h' ? 'lang="zh-CN"' : ''}>${esc(o.t)}</button>`).join('')}</div>
      <div class="after" id="after"></div></div>`;
  $('#s')?.addEventListener('click', () => say(it.hz));
  if (c.type === 'listen' || c.type === 'tone') setTimeout(() => say(it.hz), 200);

  let locked = false;
  const answer = (i) => {
    if (locked) return; locked = true;
    const ok = c.options[i].ok;
    app.querySelectorAll('.opt').forEach((b, k) => { b.disabled = true; if (c.options[k].ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    grade(c.id, ok);
    if (c.type !== 'listen' && c.type !== 'tone') say(it.hz);
    if (ok) return next(900);
    $('#after').innerHTML = `<div class="en" style="text-align:center;margin-bottom:14px"><span class="han" lang="zh-CN">${esc(it.hz)}</span> · ${esc(it.py)} · ${esc(it.en)}</div><button class="btn" id="n">Next</button>`;
    $('#n').addEventListener('click', () => next()); $('#n').focus({ preventScroll: true });
  };
  app.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.i)));
  S.key = (e) => { const n = +e.key; if (n >= 1 && n <= c.options.length) answer(n - 1); };
}

function buildCard(box, c, it, next) {
  const extras = shuffle(learnedWords().map((id) => ITEMS[id]).filter((x) => !it.hz.includes(x.hz))).slice(0, 2);
  const chips = shuffle([...it.words.map((w) => ({ hz: w, py: ITEMS[w] ? ITEMS[w].py : '' })), ...extras.map((x) => ({ hz: x.hz, py: x.py }))]);
  const placed = [];
  box.innerHTML = `<div class="card">
      <div class="prompt-en">${esc(it.en)}</div>
      <button class="speak" id="s" aria-label="Play">${ICON.speak}</button>
      <div class="slots" id="slots"></div>
      <div class="pool" id="pool">${chips.map((w, i) => `<button class="chip" data-i="${i}"><span class="h" lang="zh-CN">${esc(w.hz)}</span><span class="p">${esc(w.py)}</span></button>`).join('')}</div>
      <div class="after" id="after"></div></div>`;
  $('#s').addEventListener('click', () => say(it.hz));
  const slots = $('#slots');
  let locked = false;
  const draw = () => {
    slots.innerHTML = placed.map((i, k) => `<button class="chip" data-k="${k}"><span class="h" lang="zh-CN">${esc(chips[i].hz)}</span><span class="p">${esc(chips[i].py)}</span></button>`).join('');
    app.querySelectorAll('#pool .chip').forEach((b) => b.classList.toggle('used', placed.includes(+b.dataset.i)));
    slots.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => { if (!locked) { placed.splice(+b.dataset.k, 1); draw(); } }));
    if (placed.map((i) => chips[i].hz).join('').length >= it.words.join('').length) check();
  };
  const check = () => {
    locked = true;
    const ok = placed.map((i) => chips[i].hz).join('') === it.words.join('');
    slots.classList.add(ok ? 'right' : 'wrong');
    grade(c.id, ok); say(it.hz);
    if (ok) return next(1400);
    $('#after').innerHTML = `<div class="answer"><div class="mid" lang="zh-CN">${esc(it.hz)}</div><div class="en">${esc(it.py)}</div></div><div class="gap" style="height:18px"></div><button class="btn" id="n">Next</button>`;
    $('#n').addEventListener('click', () => next()); $('#n').focus({ preventScroll: true });
  };
  app.querySelectorAll('#pool .chip').forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.i; if (locked || placed.includes(i)) return; placed.push(i); draw();
  }));
}

function endView() {
  const learned = Object.keys(P.items).length;
  app.innerHTML = `${header()}<main class="stage end">
      <div class="done-mark">${ICON.check}</div>
      <div class="big-num">${learned}</div>
      <div class="han en" lang="zh-CN" style="font-size:20px">字</div>
      ${weekDots()}
      <button class="btn" id="ok">OK</button></main>`;
  bindHeader();
  $('#ok').addEventListener('click', () => { screen = 'home'; render(); });
}

document.addEventListener('keydown', (e) => {
  if (screen === 'lesson' && S && S.key && !e.metaKey && !e.ctrlKey) S.key(e);
});

function render() {
  clearInterval(ticker); if (S) S.key = null;
  document.title = 'Miftah';
  if (!me) return authView();
  if (!P.lang) return chooseView();
  if (screen === 'lesson' && P.session && Date.now() < P.session.endsAt) { if (!S) openLesson(); else lessonView(); return; }
  if (screen === 'end') return endView();
  screen = 'home';
  homeView();
}

(async function init() {
  try { me = (await api('GET', '/api/me')).user; } catch { me = null; }
  if (me) await loadProgress();
  render();
})();
})();
