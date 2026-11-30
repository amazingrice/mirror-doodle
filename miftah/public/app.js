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

// Which course is active (chosen per account; switching reloads the page).
const LANG = (() => { try { return localStorage.getItem('miftah:lang') === 'ar' ? 'ar' : 'zh'; } catch { return 'zh'; } })();
const IS_AR = LANG === 'ar';
const LA = IS_AR ? 'lang="ar" dir="rtl"' : 'lang="zh-CN"';
const JOIN = IS_AR ? ' ' : '';
document.documentElement.classList.toggle('ar', IS_AR);
const { course: COURSE, TONES, PAIRS, TRAD } = IS_AR ? window.MIFTAH_AR : window.MIFTAH;

// Simplified / Traditional: chosen in onboarding, applied to every displayed character.
// Item ids stay in simplified form so saved progress works with either script.
const SCRIPT = IS_AR ? 'simp' : (() => { try { return localStorage.getItem('miftah:script') || 'simp'; } catch { return 'simp'; } })();
const zh = (t) => (SCRIPT === 'trad' ? String(t).replace(/./gu, (c) => TRAD[c] || c) : t);
if (SCRIPT === 'trad') {
  COURSE.forEach((l) => {
    l.items.forEach((i) => { i.hz = zh(i.hz); if (i.words) i.words = i.words.map(zh); if (i.hint) i.hint = zh(i.hint); });
    (l.notes || []).forEach((n) => { if (n[0] === 'ex') n[1] = zh(n[1]); else if (n[0] === 'p' || n[0] === 'h') n[1] = zh(n[1]); });
    if (l.dialogue) {
      l.dialogue.lines.forEach((ln) => { ln[1] = zh(ln[1]); });
      if (l.dialogue.x) l.dialogue.x = Object.fromEntries(Object.entries(l.dialogue.x).map(([k, v]) => [zh(k), v]));
    }
  });
  Object.values(TONES).forEach((arr) => arr.forEach((x) => { x[0] = zh(x[0]); }));
  PAIRS.forEach((x) => { x[0] = zh(x[0]); });
}
const ITEMS = Object.fromEntries(COURSE.flatMap((l) => l.items).map((i) => [i.id, i]));
// word lookup by displayed characters, and an example sentence for each word
const BYHZ = Object.fromEntries(COURSE.flatMap((l) => l.items).filter((i) => i.kind === 'word').map((i) => [i.hz, i]));
const PUNCT = /^[！？，。!?,.]$/;
const AR_DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const arNorm = (s) => s.replace(AR_DIAC, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي');
function arCands(t) {
  const out = new Set();
  const add = (x) => { if (!x) return; out.add(x); if (x.endsWith('ا')) out.add(x.slice(0, -1)); if (x.startsWith('ال') && x !== 'الله') out.add(x.slice(2)); };
  const w = arNorm(t); add(w);
  if (/^[وف]/.test(w)) add(w.slice(1));
  for (const b of [...out]) { if (b === 'لله') add('الله'); else if (b.startsWith('لل') && b.length > 3) add('ا' + b.slice(1)); if (/^[بلك]/.test(b) && b.length > 2) add(b.slice(1)); }
  for (const b of [...out]) if (b.startsWith('ال') && b !== 'الله') out.add(b.slice(2));
  return [...out];
}
const AR_IDX = new Map();
if (IS_AR) COURSE.forEach((l) => l.items.filter((i) => i.kind === 'word').forEach((i) => {
  const k = arNorm(i.hz); if (k.length < 2) return;
  [k, k.startsWith('ال') && k !== 'الله' ? k.slice(2) : null].forEach((key) => { if (!key) return; if (!AR_IDX.has(key)) AR_IDX.set(key, []); if (!AR_IDX.get(key).includes(i)) AR_IDX.get(key).push(i); });
}));
// With ال or tanwin a word is a noun, so prefer the noun reading (عِلْمًا = knowledge, not "he taught").
const isVerbGloss = (i) => /^(he|she|they|we|I|you) /.test(i.en);
function arLookup(t) {
  const hit = arCands(t).find((c) => AR_IDX.has(c)); if (!hit) return null;
  const opts = AR_IDX.get(hit); if (opts.length === 1) return opts[0];
  const nounish = /[\u064B-\u064D]/.test(t) || arNorm(t).replace(/^[وفبلك]/, '').startsWith('ال');
  return opts.find((i) => (nounish ? !isVerbGloss(i) : isVerbGloss(i))) || opts[0];
}
function tokInfo(t, x) {
  if (x && x[t]) return { py: x[t][0], en: x[t][1] };
  if (BYHZ[t]) return { py: BYHZ[t].py, en: BYHZ[t].en };
  if (IS_AR) { const i = arLookup(t); if (i) return { py: i.py, en: i.en }; }
  return null;
}
function linePinyin(tokens, x) {
  let out = '';
  tokens.forEach((t) => { if (PUNCT.test(t)) out += t.replace('，', ',').replace('。', '.').replace('？', '?').replace('！', '!'); else { const i = tokInfo(t, x); out += (out ? ' ' : '') + (i ? i.py : ''); } });
  return out;
}
const EXAMPLES = [];
COURSE.forEach((l) => {
  (l.notes || []).forEach((n) => { if (n[0] === 'ex') EXAMPLES.push({ hz: n[1], py: n[2], en: n[3] }); });
  l.items.forEach((i) => { if (i.kind === 'sentence') EXAMPLES.push({ hz: i.hz, py: i.py, en: i.en }); });
  if (l.dialogue) l.dialogue.lines.forEach(([, line, en]) => { const tk = line.split(' '); EXAMPLES.push({ hz: tk.join(JOIN), py: IS_AR ? (l.dialogue.src || '') : linePinyin(tk, l.dialogue.x), en }); });
});
const exampleFor = (w) => EXAMPLES.filter((e) => (IS_AR ? e.hz.split(' ').some((t) => arLookup(t) === w) : e.hz.includes(w.hz)) && e.hz.replace(/[！？，。]/g, '') !== w.hz).sort((a, b) => a.hz.length - b.hz.length)[0] || null;

const REVIEW_CAP = 20;   // due words reviewed at the start of a day
const TEST_DAY_CAP = 24; // words on a test day
const maxLessons = () => (P.profile && P.profile.minutes === 10 ? 1 : 2); // more than this piles up reviews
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
  speakSm: svg(SPEAKER, 22, 1.6),
  tick: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 20, 2),
  playSm: svg('<path d="M8 5.5v13l10.5-6.5z"/>', 16, 1.8),
  chev: svg('<path d="M9 5l7 7-7 7"/>', 18, 1.8),
  back: svg('<path d="M15 5l-7 7 7 7"/>', 24, 1.8),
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
const toneRow = (py) => IS_AR ? '' : `<div class="tonerow" aria-hidden="true">${sylTones(py).map((t) => (t ? contour(t, 22) : '<i class="neutral"></i>')).join('')}</div>`;
const pinyin = (py) => (IS_AR ? (py && py !== '—' ? `<div class="root" dir="rtl">${esc(py)}</div>` : '') : `<div class="py">${esc(py)}</div>${toneRow(py)}`);



/* ---------- state ---------- */
const blank = () => ({ v: 3, t: 0, lang: null, lesson: 0, days: {}, items: {}, session: null });
let P = blank();
let me = null;
let screen = 'home';
let ticker = null;
let S = null;
let learnTarget = null; // which lesson the learning page shows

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
  if ((screen === 'lesson' && S && !S.free) || (screen === 'learn' && learnTarget && learnTarget.today)) { if (document.hidden) pauseClock(); else runClock(); }
  if (document.hidden && dirty) flush(true);
});
addEventListener('pagehide', () => { if (screen === 'lesson' && S && !S.free) pauseClock(); if (dirty) flush(true); });

// Switch course language. The active language's progress lives at the top level of P;
// the other language's progress waits in P.byLang until you switch back.
async function setLanguage(to) {
  if (P.lang && P.lang !== to) {
    P.byLang = P.byLang || {};
    P.byLang[P.lang] = { lesson: P.lesson, items: P.items, days: P.days, session: P.session };
    const nx = P.byLang[to] || { lesson: 0, items: {}, days: {}, session: null };
    Object.assign(P, { lesson: nx.lesson, items: nx.items, days: nx.days, session: nx.session });
    delete P.byLang[to];
  }
  P.lang = to; S = null; screen = 'home';
  save(0);
  if (to !== LANG) { try { localStorage.setItem('miftah:lang', to); } catch { /* off */ } await flush(); location.reload(); return; }
  render();
}

async function loadProgress() {
  let server = null;
  try { server = (await api('GET', '/api/progress')).data; } catch { /* offline */ }
  const local = cacheGet();
  const ok = (d) => d && d.v === 3;
  if (ok(server) && (!ok(local) || server.t >= local.t)) P = server;
  else if (ok(local)) P = local;
  else if (server && server.v === 2) P = { ...blank(), lang: server.lang, days: server.days || {} }; // new course: keep calendar
  else P = blank();
  if (P.session && P.session.date !== dateKey()) { P.session = null; save(0); } // unfinished yesterday: lesson repeats today
  if (P.lang && P.lang !== LANG) { try { localStorage.setItem('miftah:lang', P.lang); location.reload(); return; } catch { /* off */ } }
  if (P.lang && !P.profile && (P.lesson > 0 || Object.keys(P.items).length)) { P.profile = { goal: null, minutes: 20, script: SCRIPT }; save(0); }
  if (!IS_AR && P.profile && P.profile.script && P.profile.script !== SCRIPT) {
    try { localStorage.setItem('miftah:script', P.profile.script); location.reload(); } catch { /* off */ }
  }
}

/* ---------- audio ---------- */
const synth = 'speechSynthesis' in window ? speechSynthesis : null;
const zhVoices = () => (synth ? synth.getVoices().filter((v) => (IS_AR ? /^ar/i.test(v.lang) : /^(zh|cmn)/i.test(v.lang) && !/HK|TW|yue/i.test(v.lang))) : []);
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
  const u = new SpeechSynthesisUtterance(text.replace(/[。？！，]/g, ' ').replace(/ـ/g, ''));
  const vs = zhVoices(); const v = vary && vs.length > 1 && !slow ? pick(vs) : vs[0];
  u.lang = IS_AR ? 'ar-SA' : 'zh-CN'; u.rate = slow ? 0.45 : (P.profile && P.profile.slowAudio ? 0.6 : 0.78); if (v) u.voice = v;
  synth.speak(u);
}
// Wire a play button: first tap normal, repeat tap slow.
const playBtn = (el, text, vary = true) => el && el.addEventListener('click', () => say(text, vary, true));
// Play a whole dialogue line by line (two voices when available), highlighting the current line.
let dlgRun = 0;
const dlgPrefs = (() => { try { return { py: true, en: true, slow: false, ...JSON.parse(localStorage.getItem('miftah:dl') || '{}') }; } catch { return { py: true, en: true, slow: false }; } })();
const saveDlg = () => { try { localStorage.setItem('miftah:dl', JSON.stringify(dlgPrefs)); } catch { /* off */ } };
function playDialogue(lines, onLine = () => {}) {
  if (!synth) return;
  synth.cancel(); const my = ++dlgRun; const vs = zhVoices(); let i = 0;
  const go = () => {
    if (my !== dlgRun || i >= lines.length) { if (my === dlgRun) onLine(-1); return; }
    onLine(i);
    const [sp, text] = lines[i];
    const u = new SpeechSynthesisUtterance(text.replace(/\s+/g, JOIN).replace(/[。？！，]/g, ' '));
    u.lang = IS_AR ? 'ar-SA' : 'zh-CN'; u.rate = dlgPrefs.slow ? 0.5 : IS_AR ? 0.75 : 0.8;
    const v = vs.length > 1 ? vs[sp === 'A' ? 0 : 1] : vs[0]; if (v) u.voice = v;
    let doneOnce = false; u.onend = u.onerror = () => { if (doneOnce) return; doneOnce = true; i++; setTimeout(go, 350); };
    synth.speak(u);
  };
  go();
}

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
function grade(id, ok, easy = false) {
  const st = P.items[id]; if (!st) return;
  const today = dayNum();
  if (ok) {
    st.c++;
    if (st.up !== today) { st.b = Math.min(st.b + (easy ? 2 : 1), INTERVALS.length - 1); st.up = today; } // at most one step per day
    st.d = today + INTERVALS[st.b];
  } else {
    st.w++; st.b = st.b > 2 ? 1 : 0; st.d = today; st.up = today;
  }
  if (S) { S.seen[id] = (S.seen[id] || 0) + 1; if (!ok) requeue(id); }
  save();
}

/* ---------- session engine ----------
   A day is a path of steps, no time limit (a stopwatch shows time spent):
     1. review: words due today (spaced repetition — old words come back)
     2. new: hear → see → say aloud, each checked again 1 and 3 steps later
     3. sentence: hear, say, build it
     4. test: every new word, recall + listening, until each is right
   Any wrong answer comes back a few steps later until it is answered right.
   Every 5 lessons a test day covers everything learned so far. */
const spent = () => (!P.session ? 0 : (P.session.spent || 0) + (P.session.since ? Date.now() - P.session.since : 0));
const sessionOpen = () => !!P.session && P.session.date === dateKey();
function pauseClock() { if (P.session && P.session.since) { P.session.spent = spent(); P.session.since = null; save(0); } }
function runClock() { if (P.session && !P.session.since) { P.session.since = Date.now(); save(0); } }
const lessonKind = (n) => (n >= 0 && n < COURSE.length ? COURSE[n].kind : 'review');

function startSession() {
  const today = dateKey();
  if (P.days[today] && P.days[today].done && (P.days[today].lessons || 1) >= maxLessons()) return;
  P.session = { date: today, spent: 0, since: null, lesson: P.lesson < COURSE.length ? P.lesson : -1 };
  P.days[today] = P.days[today] || { done: false, n: 0 }; // learning ahead keeps today green
  save(0);
  try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); actx.resume?.(); } catch { /* optional */ }
  const k = lessonKind(P.session.lesson);
  if (k === 'test' || k === 'review') return openLesson();
  runClock();
  learnTarget = { n: P.session.lesson, today: true };
  screen = 'learn';
  render();
}

function buildPath(n) {
  const today = dayNum();
  const kind = lessonKind(n);
  const items = kind === 'words' || kind === 'tones' || kind === 'pairs' ? COURSE[n].items : [];
  const newIds = items.map((i) => i.id);
  const q = [];
  const known = (id) => ITEMS[id] && P.items[id];
  // 1. review of due items (weakest first)
  if (kind !== 'test') {
    Object.keys(P.items).filter((id) => known(id) && !newIds.includes(id) && P.items[id].d <= today)
      .sort((x, y) => P.items[x].b - P.items[y].b).slice(0, REVIEW_CAP)
      .forEach((id) => q.push({ t: 'drill', id, stage: 'review' }));
  }
  // test day / after the course: test across everything learned
  if (kind === 'test' || kind === 'review') {
    const pool = Object.keys(P.items).filter((id) => known(id) && ['word', 'sentence'].includes(ITEMS[id].kind));
    const chosen = shuffle(pool).sort((x, y) => P.items[x].b - P.items[y].b).slice(0, TEST_DAY_CAP);
    if (chosen.length) q.push({ t: 'testgate' });
    shuffle(chosen).forEach((id) => q.push({ t: 'drill', id, stage: 'test' }));
    return q;
  }
  // 2. new items, each checked again a little later (expanding retrieval)
  const fresh = items.filter((i) => i.kind !== 'sentence');
  fresh.forEach((it, i) => {
    if (!P.items[it.id]) q.push({ t: 'intro', id: it.id });
    if (i >= 1) q.push({ t: 'drill', id: fresh[i - 1].id, stage: 'check1' });
    if (i >= 3) q.push({ t: 'drill', id: fresh[i - 3].id, stage: 'check2' });
  });
  if (fresh.length) q.push({ t: 'drill', id: fresh[fresh.length - 1].id, stage: 'check1' });
  fresh.slice(Math.max(0, fresh.length - 3)).forEach((it) => q.push({ t: 'drill', id: it.id, stage: 'check2' }));
  // 3. sentence
  const sent = items.find((i) => i.kind === 'sentence');
  if (sent) { if (!P.items[sent.id]) q.push({ t: 'intro', id: sent.id }); q.push({ t: 'drill', id: sent.id, stage: 'build' }); }
  // 4. listening: comprehension questions on the lesson dialogue
  if (COURSE[n].dialogue) COURSE[n].dialogue.q.forEach((_, qi) => q.push({ t: 'comp', n, qi }));
  // 5. lesson test
  q.push({ t: 'testgate' });
  const test = [];
  if (kind === 'words') fresh.forEach((it) => { test.push({ t: 'drill', id: it.id, stage: 'test', as: 'recall' }); test.push({ t: 'drill', id: it.id, stage: 'test', as: canHear() ? 'listen' : 'read' }); });
  else for (let i = 0; i < 12; i++) test.push({ t: 'drill', id: pick(fresh).id, stage: 'test' });
  q.push(...shuffle(test));
  return q;
}

function openLesson() {
  runClock();
  if (!(S && !S.free && S.date === P.session.date)) S = { date: P.session.date, q: buildPath(P.session.lesson), done: 0, cur: null, card: null, seen: {} };
  screen = 'lesson';
  render();
}

function finishSession(show = true) {
  const s = P.session; if (!s) return;
  const prev = P.days[s.date] || {};
  P.days[s.date] = { ...prev, done: true, ms: (prev.done ? prev.ms || 0 : 0) + spent(), lessons: (prev.lessons || 0) + 1 };
  if (s.lesson >= 0 && P.lesson === s.lesson) P.lesson = s.lesson + 1;
  P.session = null;
  save(0);
  S = null;
  if (show) { chime(); screen = 'end'; render(); }
}

// Wrong answers come back a few steps later until answered right.
// At most 3 retries per item per day; after that spaced repetition brings it back tomorrow.
function requeue(id) {
  if (!S || !S.cur || S.cur.id !== id) return;
  S.fails = S.fails || {};
  S.fails[id] = (S.fails[id] || 0) + 1;
  if (S.fails[id] > 3) return;
  S.q.splice(Math.min(3, S.q.length), 0, { ...S.cur, stage: S.cur.stage === 'build' ? 'build' : 'retry' });
}

// Untimed revision outside the daily lesson.
const FREE_CARDS = 12;
function openFree() {
  const today = dayNum();
  const pool = Object.keys(P.items).filter((id) => ITEMS[id]);
  const weight = (id) => { const st = P.items[id]; return 1 + (st.d <= today ? 4 : 0) + Math.max(0, 4 - st.b) + Math.min(st.w, 4) * (ITEMS[id].kind === 'tone' || ITEMS[id].kind === 'pair' ? 0.3 : 1); };
  const q = [];
  for (let k = 0; k < FREE_CARDS && pool.length; k++) {
    const ws = pool.map(weight); let r = Math.random() * ws.reduce((x, y) => x + y, 0);
    const i = Math.max(0, ws.findIndex((w) => (r -= w) < 0));
    q.push({ t: 'drill', id: pool[i], stage: 'practice' });
    if (pool.length > 4) pool.splice(i, 1);
  }
  S = { free: true, q, done: 0, cur: null, card: null, seen: {} };
  screen = 'lesson';
  render();
}

function nextCard() {
  const e = S.q.shift();
  S.cur = e || null;
  if (!e) return null;
  S.done++;
  if (e.t === 'intro') return { type: 'intro', id: e.id };
  if (e.t === 'testgate') return { type: 'gate', id: null };
  if (e.t === 'comp') {
    const [question, right, ...wrong] = COURSE[e.n].dialogue.q[e.qi];
    return { type: 'comp', id: null, n: e.n, qi: e.qi, question, options: shuffle([{ t: right, ok: true }, ...wrong.map((w) => ({ t: w, ok: false }))]) };
  }
  return drill(e.id, e.stage, e.as);
}

function drill(id, stage, as) {
  const it = ITEMS[id];
  if (it.kind === 'tone') return { type: 'tone', id, stim: pick(TONES[it.tone]), answer: it.tone };
  if (it.kind === 'pair') { const s = pick(PAIRS); return { type: 'pair', id, stim: s, options: pairOptions(s[2]) }; }
  if (it.kind === 'sentence') return { type: 'build', id };
  const b = P.items[id] ? P.items[id].b : 0;
  const hear = canHear();
  let types;
  if (as) types = [as];
  else if (stage === 'check1') types = hear ? ['listen'] : ['read'];
  else if (stage === 'retry') types = ['recall', hear ? 'listen' : 'read'];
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
  return `<header class="top"><button class="mark" id="home" aria-label="Today">Miftah<span lang="ar">مفتاح</span></button>${me && !P.lang ? '<button class="link" id="out">Sign out</button>' : ''}</header>`;
}
async function signOut() {
  await flush();
  try { await api('POST', '/api/logout'); } catch { /* ignore */ }
  me = null; P = blank(); S = null; screen = 'home'; render();
}
function bindHeader() {
  $('#home')?.addEventListener('click', () => { if (P.lang && P.profile) { screen = 'home'; render(); } });
  $('#out')?.addEventListener('click', signOut);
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
      <button class="lang" id="ar" aria-label="Arabic"><span class="script ar" lang="ar">العربية</span></button>
      <button class="lang" id="zh" aria-label="Chinese"><span class="script han" lang="zh-CN">中文</span></button>
    </div></main>`;
  bindHeader();
  $('#zh').addEventListener('click', () => setLanguage('zh'));
  $('#ar').addEventListener('click', () => setLanguage('ar'));
}

/* ---------- onboarding: goal, daily time, script, level (+ placement check) ---------- */
let OB = null;
function onboardView() {
  OB ||= { step: IS_AR ? 1 : 0, a: {} };
  const choice = (q, opts, key, cls = '') => `<div class="ob"><h2 class="ob-q">${esc(q)}</h2>
    <div class="ob-opts ${cls}">${opts.map(([v, label, sub]) => `<button class="ob-opt" data-k="${key}" data-v="${esc(v)}">${label}${sub ? `<small>${esc(sub)}</small>` : ''}</button>`).join('')}</div></div>`;
  let body;
  if (OB.step === 0) body = choice('Why are you learning Chinese?', [['travel', 'Travel'], ['work', 'Work'], ['people', 'Friends & family'], ['curious', 'Just curious']], 'goal');
  else if (OB.step === 1) body = choice('How much time a day?', [['10', '10 minutes', '1 lesson a day'], ['20', '20 minutes', 'up to 2 lessons'], ['30', '30 minutes', 'up to 2 lessons + review']], 'minutes');
  else if (OB.step === 2) body = choice('Which characters?', [['simp', '<span class="han ob-big" lang="zh-CN">简体</span>', 'Simplified · mainland China'], ['trad', '<span class="han ob-big" lang="zh-TW">繁體</span>', 'Traditional · Taiwan, Hong Kong']], 'script', 'two');
  else if (OB.step === 3) body = choice('Your Chinese right now', [['new', 'I’m new to Chinese'], ['some', 'I know some already']], 'level');
  else if (OB.step === 4) return placementView();
  else return placementResult();
  app.innerHTML = `${header()}<main class="stage">${body}<div class="ob-dots">${(IS_AR ? [] : [0, 1, 2, 3]).map((i) => `<i class="${i <= OB.step ? 'on' : ''}"></i>`).join('')}</div></main>`;
  bindHeader();
  app.querySelectorAll('.ob-opt').forEach((b) => b.addEventListener('click', () => {
    OB.a[b.dataset.k] = b.dataset.v;
    if (IS_AR && OB.step === 1) return finishOnboarding(0);
    if (OB.step === 3) { if (OB.a.level === 'new') return finishOnboarding(0); OB.step = 4; OB.quiz = makePlacement(); }
    else OB.step++;
    render();
  }));
}

function makePlacement() {
  const tones = shuffle([1, 2, 3, 4]).map((t) => ({ kind: 'tone', t, stim: pick(TONES[t]) }));
  const pool = COURSE[2].items.concat(COURSE[3].items).filter((i) => i.kind === 'word');
  const words = shuffle(pool).slice(0, 6).map((w) => ({ kind: 'word', w, opts: shuffle([w, ...shuffle(pool.filter((x) => x !== w && x.en !== w.en)).slice(0, 3)]) }));
  return { qs: [...tones, ...words], i: 0, tone: 0, word: 0 };
}

function placementView() {
  const Q = OB.quiz; const q = Q.qs[Q.i];
  const hear = canHear();
  let body;
  if (q.kind === 'tone') {
    body = `${hear ? `<button class="speak lg" id="s" aria-label="Play">${ICON.speakLg}</button>` : `<div class="mid">${esc(q.stim[1])}</div>`}
      <div class="opts four tones">${[1, 2, 3, 4].map((t) => `<button class="opt" data-v="${t}" aria-label="Tone ${t}">${contour(t, 44)}</button>`).join('')}</div>`;
  } else {
    body = `<div class="prompt-en">${esc(q.w.en)}</div>
      <div class="opts">${q.opts.map((o, i) => `<button class="opt h" data-v="${i}"><span ${LA}>${esc(o.hz)}</span><small>${esc(o.py)}</small></button>`).join('')}</div>`;
  }
  app.innerHTML = `${header()}<main class="stage"><div class="card">${body}</div>
    <div class="ob-dots">${Q.qs.map((_, i) => `<i class="${i <= Q.i ? 'on' : ''}"></i>`).join('')}</div></main>`;
  bindHeader();
  if (q.kind === 'tone' && hear) { $('#s').addEventListener('click', () => say(q.stim[0], true, true)); setTimeout(() => say(q.stim[0], true), 250); }
  app.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
    const ok = q.kind === 'tone' ? +b.dataset.v === q.t : q.opts[+b.dataset.v] === q.w;
    if (ok) Q[q.kind]++;
    app.querySelectorAll('.opt').forEach((x) => { x.disabled = true; });
    b.classList.add(ok ? 'right' : 'wrong');
    setTimeout(() => { Q.i++; if (Q.i >= Q.qs.length) OB.step = 5; render(); }, 600);
  }));
}

function placementResult() {
  const Q = OB.quiz;
  const start = Q.tone >= 3 ? (Q.word >= 5 ? 4 : 2) : 0;
  app.innerHTML = `${header()}<main class="stage"><div class="card">
      <div class="day">Day 1</div>
      <div class="home-han" ${LA}>${IS_AR ? 'اقْرَأْ' : zh('学')}</div>
      <div class="ob-start">${esc(COURSE[start].title)}</div>
      <div class="actions"><button class="btn" id="go">Start</button>
      ${start ? '<button class="btn ghost" id="fromzero">Start from the beginning</button>' : ''}</div></div></main>`;
  bindHeader();
  $('#go').addEventListener('click', () => finishOnboarding(start));
  $('#fromzero')?.addEventListener('click', () => finishOnboarding(0));
}

async function finishOnboarding(start) {
  const a = OB ? OB.a : {};
  P.profile = { ...(P.profile || {}), goal: a.goal || null, minutes: +(a.minutes || 20), script: IS_AR ? (P.profile && P.profile.script) || 'simp' : a.script || 'simp' };
  if (start > 0) {
    const today = dayNum();
    COURSE.slice(0, start).forEach((l, n) => l.items.forEach((i) => { P.items[i.id] = { b: n < 2 ? 2 : 1, d: today + (n < 2 ? 3 : 1), up: 0, c: 1, w: 0 }; }));
    P.lesson = start;
  }
  OB = null; screen = 'home';
  save(0);
  if (!IS_AR && P.profile.script !== SCRIPT) {
    try { localStorage.setItem('miftah:script', P.profile.script); } catch { /* off */ }
    await flush(); location.reload(); return;
  }
  render();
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

/* Home: one big character, one main action, the last 7 days. */
function weekStrip() {
  const start = startKey(); const out = [];
  for (let n = 6; n >= 0; n--) {
    const dt = new Date(); dt.setDate(dt.getDate() - n); const k = dateKey(dt);
    const rec = P.days[k];
    let cls = 'pre';
    if (rec && rec.done) cls = 'done';
    else if (k === dateKey()) cls = 'today';
    else if (start && k >= start) cls = 'miss';
    out.push(`<i class="${cls}"></i>`);
  }
  return `<button class="week2" id="cal" aria-label="Calendar">${out.join('')}</button>`;
}

function homeView() {
  const today = dateKey();
  const rec = P.days[today] || {};
  const active = sessionOpen();
  const done = !!rec.done && !active;
  const canMore = done && (rec.lessons || 1) < maxLessons() && P.lesson < COURSE.length + 999;
  const kind = lessonKind(active ? P.session.lesson : P.lesson);
  const hasItems = Object.keys(P.items).some((id) => ITEMS[id]);
  const glyph = done ? `<div class="home-done">${ICON.check}</div>` : `<div class="home-han${kind === 'test' ? ' test' : ''}" ${LA}>${IS_AR ? (kind === 'test' ? 'اخْتِبَار' : 'اقْرَأْ') : zh(kind === 'test' ? '考' : '学')}</div>`;
  let main, second = '';
  if (active) main = '<button class="btn" id="go">Continue</button>';
  else if (!done) main = '<button class="btn" id="go">Start</button>';
  else if (hasItems) main = '<button class="btn" id="rev">Practice words</button>';
  else main = '';
  if (!done && hasItems) second = '<button class="btn ghost" id="rev">Practice words</button>';
  if (canMore) second = '<button class="btn ghost" id="go">Next lesson</button>';
  app.innerHTML = `${header()}<main class="stage home">
      <div class="day">Day ${dayIndex()}</div>
      ${glyph}
      ${!done && COURSE[active ? P.session.lesson : P.lesson] ? `<div class="home-title">${esc(COURSE[active ? P.session.lesson : P.lesson].title)}</div>` : ''}
      <div class="actions">${main}${second}</div>
      ${startKey() ? weekStrip() : ''}
    </main>${tabbar()}`;
  bindHeader(); bindTabs();
  $('#go')?.addEventListener('click', () => {
    if (!active) return startSession();
    const k = lessonKind(P.session.lesson);
    if (S && !S.free && S.date === P.session.date || k === 'test' || k === 'review') return openLesson();
    runClock(); learnTarget = { n: P.session.lesson, today: true }; screen = 'learn'; render();
  });
  $('#rev')?.addEventListener('click', () => { screen = 'review'; render(); });
  $('#cal')?.addEventListener('click', () => { screen = 'me'; render(); });
}

const backBar = () => `<div class="lessonbar plain"><div class="row"><button class="close" id="back" aria-label="Home">${ICON.back}</button><span></span><span></span></div></div>`;
const bindBack = () => $('#back').addEventListener('click', () => { synth?.cancel(); if (screen === 'learn' && learnTarget && learnTarget.today) pauseClock(); screen = learnTarget && learnTarget.from ? learnTarget.from : 'home'; learnTarget = null; render(); });

function journeyView() {
  app.innerHTML = `${backBar()}<main class="stage">${calendar()}</main>`;
  bindBack();
}

function endView() {
  app.innerHTML = `${backBar()}<main class="stage end">${calendar(true)}<button class="btn" id="ok">Home</button></main>`;
  bindBack();
  $('#ok').addEventListener('click', () => { screen = 'home'; render(); });
}

const lessonsDone = () => COURSE.map((l, n) => n).filter((n) => n < P.lesson + (sessionOpen() ? 1 : 0) && COURSE[n].kind !== 'test');

function dialogueHTML(d) {
  return `<h3 class="ln-h">${IS_AR ? 'Text' : 'Dialogue'}${d.src ? ` <span class="dl-src">· ${esc(d.src)}</span>` : ''}</h3>
    <div class="dl-bar"><button class="chip-btn" id="dlplay">${ICON.playSm}<span>Play</span></button>
      <button class="chip-btn ${dlgPrefs.slow ? 'on' : ''}" id="dlslow">Slow</button>
      ${IS_AR ? '' : `<button class="chip-btn ${dlgPrefs.py ? 'on' : ''}" id="dlpy">Pinyin</button>`}
      <button class="chip-btn ${dlgPrefs.en ? 'on' : ''}" id="dlen">English</button></div>
    <div class="dl ${dlgPrefs.py ? '' : 'no-py'} ${dlgPrefs.en ? '' : 'no-en'}" id="dl">${d.lines.map(([sp, line, en], i) => {
      const tk = line.split(' ');
      return `<div class="dl-line" data-i="${i}"><span class="dl-sp sp-${sp}">${sp}</span>
        <div class="dl-body"><div class="dl-hz" ${LA}>${tk.map((t) => (PUNCT.test(t) ? `<span class="punct">${esc(t)}</span>` : `<button class="tok" data-t="${esc(t)}">${esc(t)}</button>`)).join('')}</div>
        ${IS_AR ? '' : `<div class="dl-py">${esc(linePinyin(tk, d.x))}</div>`}<div class="dl-en">${esc(en)}</div></div>
        <button class="mini" data-line="${i}" aria-label="Play line">${ICON.speakSm}</button></div>`;
    }).join('')}</div>`;
}
function bindDialogue(d) {
  const dl = $('#dl');
  const mark = (i) => app.querySelectorAll('.dl-line').forEach((el, k) => el.classList.toggle('now', k === i));
  $('#dlplay').addEventListener('click', () => playDialogue(d.lines, mark));
  const tog = (id, key, cls) => $(id).addEventListener('click', (e) => {
    dlgPrefs[key] = !dlgPrefs[key]; saveDlg(); e.currentTarget.classList.toggle('on', dlgPrefs[key]);
    if (cls) dl.classList.toggle(cls, !dlgPrefs[key]);
  });
  tog('#dlslow', 'slow'); if ($('#dlpy')) tog('#dlpy', 'py', 'no-py'); tog('#dlen', 'en', 'no-en');
  app.querySelectorAll('[data-line]').forEach((b) => b.addEventListener('click', () => { dlgRun++; mark(+b.dataset.line); say(d.lines[+b.dataset.line][1].replace(/\s+/g, JOIN), false, true); }));
  app.querySelectorAll('.tok').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.t; const info = tokInfo(t, d.x) || { py: '', en: '' };
    say(t);
    $('#sheet').innerHTML = `<div class="sheet-bg" id="bg"><div class="sheet" role="dialog" aria-modal="true">
      <div class="big" ${LA}>${esc(t)}</div>${info.py ? pinyin(info.py) : ''}<div class="en">${esc(info.en)}</div>
      <button class="speak" id="s3" aria-label="Play">${ICON.speak}</button></div></div>`;
    playBtn($('#s3'), t, false);
    $('#bg').addEventListener('click', (e) => { if (!e.target.closest('#s3')) $('#sheet').innerHTML = ''; });
  }));
}

/* Learning page: explanation + every word, read before practising. */
function noteHTML(n) {
  const [type, a, b, c] = n;
  if (type === 'p') return `<p class="ln-p">${esc(a)}</p>`;
  if (type === 'h') return `<h3 class="ln-h">${esc(a)}</h3>`;
  if (type === 'tone') return `<div class="ln-tone"><span class="ln-glyph">${contour(a, 46)}</span><span>${esc(b)}</span><button class="mini" data-tone="${a}" aria-label="Play">${ICON.speakSm}</button></div>`;
  return `<div class="ln-ex"><div><span class="ln-hz" ${LA}>${esc(a)}</span><span class="ln-py">${esc(b)}</span><span class="ln-en">${esc(c)}</span></div><button class="mini" data-say="${esc(a)}" aria-label="Play">${ICON.speakSm}</button></div>`;
}
function learnView() {
  const t = learnTarget || { n: P.lesson };
  const L = COURSE[t.n];
  const words = L.items.filter((i) => i.kind === 'word');
  const sent = L.items.find((i) => i.kind === 'sentence');
  app.innerHTML = `${backBar()}<main class="learn">
      <div class="ln-day">${esc(t.today ? 'Day ' + dayIndex() : '')}</div>
      <h1 class="ln-title">${esc(L.title)}</h1>
      <section class="ln-notes">${L.notes.map(noteHTML).join('')}</section>
      ${words.length ? `<h3 class="ln-h">Words</h3><div class="ln-words">${words.map((w) => `
        <div class="ln-word"><div class="ln-big" ${LA}>${esc(w.hz)}</div>
          <div class="ln-info"><div class="ln-py2">${esc(w.py)}</div>${toneRow(w.py)}<div class="ln-en">${esc(w.en)}</div>${w.hint ? `<div class="hint">${esc(w.hint)}</div>` : ''}</div>
          <button class="mini" data-say="${esc(w.hz)}" aria-label="Play">${ICON.speakSm}</button></div>`).join('')}</div>` : ''}
      ${sent ? `<h3 class="ln-h">Sentence</h3>${noteHTML(['ex', sent.hz, sent.py, sent.en])}` : ''}
      ${L.dialogue ? dialogueHTML(L.dialogue) : ''}
      ${t.today ? '<button class="btn ln-go" id="practice">Practice</button>' : ''}
    </main><div id="sheet"></div>`;
  if (L.dialogue) bindDialogue(L.dialogue);
  bindBack();
  app.querySelectorAll('[data-say]').forEach((b) => playBtn(b, b.dataset.say, false));
  app.querySelectorAll('[data-tone]').forEach((b) => b.addEventListener('click', () => {
    const ex = TONES[+b.dataset.tone]; let k = 0;
    const play = () => { say(ex[k][0], true); k++; if (k < 3) setTimeout(play, 1100); };
    play();
  }));
  $('#practice')?.addEventListener('click', () => { learnTarget = null; openLesson(); });
  window.scrollTo(0, 0);
}

/* Review: every learned word as a tile (tap = hear + see), and a short untimed practice. */
/* ---------- tabs ---------- */
const TABS = [['home', 'Today', '<path d="M4 10.5L12 4l8 6.5V20h-5v-6H9v6H4z"/>'], ['lessons', 'Lessons', '<path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/>'],
  ['review', 'Words', '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'],
  ['me', 'Me', '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5"/>']];
const tabbar = () => `<nav class="tabs" aria-label="Main">${TABS.map(([k, label, icon]) => `<button class="tab ${screen === k ? 'on' : ''}" data-tab="${k}" aria-current="${screen === k ? 'page' : 'false'}">${svg(icon, 24, 1.6)}<span>${label}</span></button>`).join('')}</nav>`;
function bindTabs() { app.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { synth?.cancel(); screen = b.dataset.tab; render(); window.scrollTo(0, 0); })); }

/* Words: the vocabulary bank — search, filter weak words, strength, practise */
let wordsFilter = { q: '', weak: false };
// 1 = needs practice (missed recently), 2 = learning, 3 = strong
function strength(id) { const st = P.items[id]; return !st ? 0 : st.b === 0 && st.w > 0 ? 1 : st.b >= 4 ? 3 : 2; }
function wordSheet(it) {
  say(it.hz);
  const ex = it.kind === 'word' ? exampleFor(it) : null;
  $('#sheet').innerHTML = `<div class="sheet-bg" id="bg"><div class="sheet" role="dialog" aria-modal="true">
      <div class="${it.kind === 'sentence' ? 'mid' : 'big'}" ${LA}>${esc(it.hz)}</div>
      ${it.hint ? `<div class="hint">${esc(it.hint)}</div>` : ''}${pinyin(it.py)}<div class="en">${esc(it.en)}</div>
      <button class="speak" id="s2" aria-label="Play (tap again for slow)">${ICON.speak}</button>
      ${ex ? `<button class="sheet-ex" id="ex2"><span class="ln-hz" ${LA}>${esc(ex.hz)}</span><span class="ln-py">${esc(ex.py)}</span><span class="ln-en">${esc(ex.en)}</span></button>` : ''}</div></div>`;
  playBtn($('#s2'), it.hz, false);
  if (ex) $('#ex2').addEventListener('click', () => say(ex.hz, false, true));
  $('#bg').addEventListener('click', (e) => { if (!e.target.closest('#s2') && !e.target.closest('#ex2')) $('#sheet').innerHTML = ''; });
}
function reviewView() {
  const learned = COURSE.flatMap((l) => l.items).filter((i) => P.items[i.id]);
  const tones = learned.filter((i) => i.kind === 'tone');
  const q = wordsFilter.q.trim().toLowerCase();
  const plain = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const match = (i) => (!q || i.hz.includes(q) || (IS_AR && arNorm(i.hz).includes(arNorm(q))) || plain(i.py).includes(plain(q)) || i.en.toLowerCase().includes(q)) && (!wordsFilter.weak || strength(i.id) === 1);
  const words = learned.filter((i) => (i.kind === 'word' || i.kind === 'pair') && match(i));
  const sents = learned.filter((i) => i.kind === 'sentence' && match(i));
  const weakCount = learned.filter((i) => i.kind !== 'tone' && strength(i.id) === 1).length;
  const total = learned.filter((i) => i.kind === 'word').length;
  app.innerHTML = `${header()}<main class="tabpage">
      <div class="tp-head"><h1 class="tp-title">Words</h1><span class="tp-count">${total}</span></div>
      ${learned.length ? `<button class="btn" id="practice">Practice</button>
      <input class="field search" id="q" type="search" placeholder="${IS_AR ? 'Search: عِلْم, علم, knowledge' : 'Search: 你好, nihao, hello'}" value="${esc(wordsFilter.q)}" autocomplete="off">
      <div class="seg"><button class="${wordsFilter.weak ? '' : 'on'}" data-weak="0">All</button><button class="${wordsFilter.weak ? 'on' : ''}" data-weak="1">Needs practice · ${weakCount}</button></div>
      ${tones.length && !q && !wordsFilter.weak ? `<div class="tiles tones-row">${tones.map((t) => `<button class="tile" data-tone="${t.tone}" aria-label="Tone ${t.tone}">${contour(t.tone, 40)}</button>`).join('')}</div>` : ''}
      <div class="tiles">${words.map((w) => `<button class="tile" data-id="${esc(w.id)}" ${LA}><span>${esc(w.hz)}</span><i class="str s${strength(w.id)}"></i></button>`).join('')}</div>
      ${sents.length ? `<div class="srows">${sents.map((w) => `<button class="srow" data-id="${esc(w.id)}" ${LA}>${esc(w.hz)}</button>`).join('')}</div>` : ''}
      ${!words.length && !sents.length ? '<p class="empty">Nothing found.</p>' : ''}` : '<p class="empty">Words you learn appear here.</p>'}
    </main>${tabbar()}<div id="sheet"></div>`;
  bindHeader(); bindTabs();
  $('#practice')?.addEventListener('click', openFree);
  const qi = $('#q');
  qi?.addEventListener('input', () => { wordsFilter.q = qi.value; const pos = qi.selectionStart; reviewView(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); });
  app.querySelectorAll('[data-weak]').forEach((b) => b.addEventListener('click', () => { wordsFilter.weak = b.dataset.weak === '1'; reviewView(); }));
  app.querySelectorAll('[data-tone]').forEach((b) => b.addEventListener('click', () => {
    const ex = TONES[+b.dataset.tone]; let k = 0;
    const play = () => { say(ex[k][0], true); k++; if (k < 3) setTimeout(play, 1100); };
    play();
  }));
  app.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => wordSheet(ITEMS[b.dataset.id])));
}

/* Lessons: the whole course — done, current, coming up */
function lessonsView() {
  const cur = sessionOpen() ? P.session.lesson : P.lesson;
  const rows = COURSE.map((l, n) => {
    const state = n < cur ? 'done' : n === cur ? 'now' : 'later';
    const mark = state === 'done' ? ICON.tick : state === 'now' ? '<i class="dot"></i>' : '';
    const sub = l.kind === 'words' ? l.items.filter((i) => i.kind === 'word').slice(0, 4).map((i) => i.hz).join(' ') : l.kind === 'test' ? (IS_AR ? 'اخْتِبَار' : zh('考')) : '';
    return `<button class="lrow ${state} ${l.kind === 'test' ? 'test' : ''}" data-n="${n}" ${state === 'later' ? 'disabled' : ''}>
      <span class="lnum">${n + 1}</span><span class="ltext"><span class="ltitle">${esc(l.title)}</span>${sub ? `<span class="lsub" ${LA}>${esc(sub)}</span>` : ''}</span><span class="lmark">${mark}</span></button>`;
  }).join('');
  app.innerHTML = `${header()}<main class="tabpage"><div class="tp-head"><h1 class="tp-title">Lessons</h1><span class="tp-count">${Math.min(cur, COURSE.length)} / ${COURSE.length}</span></div>
    <div class="lrows">${rows}</div></main>${tabbar()}`;
  bindHeader(); bindTabs();
  app.querySelectorAll('.lrow:not([disabled])').forEach((b) => b.addEventListener('click', () => {
    const n = +b.dataset.n;
    if (n === cur || COURSE[n].kind === 'test') { screen = 'home'; render(); return; }
    learnTarget = { n, today: false, from: 'lessons' }; screen = 'learn'; render();
  }));
}

/* Me: progress at a glance, calendar, settings */
function streaks() {
  const done = (k) => P.days[k] && P.days[k].done;
  let cur = 0; const dt = new Date(); if (!done(dateKey(dt))) dt.setDate(dt.getDate() - 1);
  while (done(dateKey(dt))) { cur++; dt.setDate(dt.getDate() - 1); }
  let best = 0, run = 0, prev = null;
  Object.keys(P.days).filter(done).sort().forEach((k) => { run = prev && dayNum(k) - dayNum(prev) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = k; });
  return { cur, best: Math.max(best, cur) };
}
function meView() {
  const st = streaks();
  const items = Object.entries(P.items).filter(([id]) => ITEMS[id]);
  const words = items.filter(([id]) => ITEMS[id].kind === 'word').length;
  const c = items.reduce((n, [, v]) => n + (v.c || 0), 0), w = items.reduce((n, [, v]) => n + (v.w || 0), 0);
  const mins = Math.round(Object.values(P.days).reduce((n, d) => n + (d.ms || 0), 0) / 60000);
  const lessons = Math.min(P.lesson, COURSE.length);
  const pr = P.profile || {};
  const seg = (key, opts, val) => `<div class="seg" data-set="${key}">${opts.map(([v, l]) => `<button class="${String(val) === String(v) ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`;
  app.innerHTML = `${header()}<main class="tabpage">
      <div class="tp-head"><h1 class="tp-title">${esc(me ? me.username : '')}</h1></div>
      <div class="stats">
        <div><b>${st.cur}</b><span>day streak</span></div><div><b>${words}</b><span>words</span></div>
        <div><b>${lessons}</b><span>lessons</span></div><div><b>${mins}</b><span>minutes</span></div>
        <div><b>${st.best}</b><span>best streak</span></div><div><b>${c + w ? Math.round((100 * c) / (c + w)) + '%' : '–'}</b><span>accuracy</span></div>
      </div>
      ${startKey() ? `<div class="me-cal">${calendar()}</div>` : ''}
      <h3 class="ln-h">Settings</h3>
      <div class="setrow"><span>Language</span>${seg('lang', [['zh', '<span lang="zh-CN">中文</span>'], ['ar', '<span lang="ar">العربية</span>']], LANG)}</div>
      ${IS_AR ? '' : `<div class="setrow"><span>Characters</span>${seg('script', [['simp', '<span lang="zh-CN">简体</span>'], ['trad', '<span lang="zh-TW">繁體</span>']], pr.script || SCRIPT)}</div>`}
      <div class="setrow"><span>Daily time</span>${seg('minutes', [[10, '10 min'], [20, '20 min'], [30, '30 min']], pr.minutes || 20)}</div>
      <div class="setrow"><span>Audio</span>${seg('slowAudio', [['0', 'Normal'], ['1', 'Slow']], pr.slowAudio ? '1' : '0')}</div>
      <button class="btn ghost signout" id="out2">Sign out</button>
    </main>${tabbar()}`;
  bindHeader(); bindTabs();
  $('#out2').addEventListener('click', signOut);
  app.querySelectorAll('.seg[data-set] button').forEach((b) => b.addEventListener('click', async () => {
    const key = b.closest('.seg').dataset.set; const v = b.dataset.v;
    P.profile = { ...(P.profile || {}) };
    if (key === 'lang') { if (v !== LANG) setLanguage(v); return; }
    if (key === 'minutes') P.profile.minutes = +v;
    else if (key === 'slowAudio') { P.profile.slowAudio = v === '1'; say(IS_AR ? 'السَّلَامُ عَلَيْكُمْ' : zh('你好')); }
    else if (key === 'script') {
      if (v === SCRIPT) return;
      P.profile.script = v; save(0);
      try { localStorage.setItem('miftah:script', v); } catch { /* off */ }
      await flush(); location.reload(); return;
    }
    save(); meView();
  }));
}

function lessonView() {
  const free = S && S.free;
  app.innerHTML = `<div class="lessonbar"><div class="row">
      <button class="close" id="x" aria-label="Close">${ICON.close}</button>
      <div class="clock ${free ? '' : 'up'}" id="clock" role="timer">${free ? '' : mmss(spent())}</div><span></span></div>
      <div class="track"><b id="bar"></b></div></div>
    <main class="stage" id="card"></main>`;
  $('#x').addEventListener('click', () => { synth?.cancel(); const f = S && S.free; if (f) S = null; else { pauseClock(); if (S && S.cur) { S.q.unshift(S.cur); S.done--; S.cur = null; } } screen = f ? 'review' : 'home'; render(); });
  if (!free) {
    const tick = () => { const el = $('#clock'); if (el) el.textContent = mmss(spent()); };
    tick(); ticker = setInterval(tick, 500);
  }
  showCard();
}

/* ---------- cards ---------- */
function showCard() {
  const box = $('#card'); if (!box || !S) return;
  S.key = null;
  const c = nextCard(); S.card = c;
  const bar = $('#bar'); if (bar) bar.style.width = `${((S.done - (c ? 1 : 0)) / Math.max(1, S.done - (c ? 1 : 0) + S.q.length + (c ? 1 : 0))) * 100}%`;
  if (!c) {
    if (S.free) { S = null; screen = 'review'; chime(); render(); return; }
    clearInterval(ticker); pauseClock(); finishSession(true); return;
  }
  const it = ITEMS[c.id];
  const next = (ms = 0) => setTimeout(() => { if (screen === 'lesson' && S && S.card === c) showCard(); }, ms);
  const view = { comp: compCard, gate: gateCard, intro: introCard, tone: toneCard, pair: pairCard, build: buildCard, say: sayCard }[c.type] || choiceCard;
  view(box, c, it, next);
}

// Listening: hear the lesson dialogue, answer a question about it.
function compCard(box, c, it, next) {
  const d = COURSE[c.n].dialogue;
  box.innerHTML = `<div class="card">
      <button class="speak lg" id="s" aria-label="Play dialogue">${ICON.speakLg}</button>
      <div class="prompt-en comp-q">${esc(c.question)}</div>
      <div class="opts">${c.options.map((o, i) => `<button class="opt" data-i="${i}">${esc(o.t)}</button>`).join('')}</div>
      <div class="after" id="after"></div></div>`;
  $('#s').addEventListener('click', () => playDialogue(d.lines));
  if (c.qi === 0) setTimeout(() => playDialogue(d.lines), 300);
  let locked = false;
  const answer = (i) => {
    if (locked) return; locked = true;
    const ok = c.options[i].ok;
    app.querySelectorAll('.opt').forEach((b, k) => { b.disabled = true; if (c.options[k].ok) b.classList.add('right'); else if (k === i) b.classList.add('wrong'); });
    if (ok) return next(900);
    wrongThen(next, `<div class="reveal dl-reveal">${d.lines.map(([sp, line, en]) => `<div><span class="han" ${LA}>${esc(line.replace(/\s+/g, JOIN))}</span> ${esc(en)}</div>`).join('')}</div>`);
  };
  app.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.i)));
  S.key = (e) => { const k = +e.key; if (k >= 1 && k <= c.options.length) answer(k - 1); };
}

// The lesson test begins: 考 (kǎo, "test").
function gateCard(box, c, it, next) {
  box.innerHTML = `<div class="card"><div class="big gate" ${LA}>${IS_AR ? 'اخْتِبَار' : '考'}</div>${IS_AR ? '' : '<div class="py">kǎo</div>'}
      <div class="gap"></div><button class="btn" id="n">Start</button></div>`;
  $('#n').addEventListener('click', () => next()); $('#n').focus({ preventScroll: true });
  S.key = (e) => { if (e.key === 'Enter') next(); };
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
        <div class="mid" ${LA}>${esc(it.hz)}</div>${pinyin(it.py)}<div class="en">${esc(it.en)}</div>
        <button class="speak" id="s" aria-label="Play">${ICON.speak}</button>
        <div class="gap"></div><button class="btn" id="n">Next</button></div>`;
    playBtn($('#s'), it.hz); setTimeout(() => say(it.hz), 250);
    $('#n').addEventListener('click', () => next());
    return;
  }
  // word or sentence: 1) hear + see   2) say it aloud
  const sentence = it.kind === 'sentence';
  box.innerHTML = `<div class="card">
      <div class="${sentence ? 'mid' : 'big'}" ${LA}>${esc(it.hz)}</div>
      ${it.hint ? `<div class="hint" ${LA}>${esc(it.hint)}</div>` : ''}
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
      <div class="${sentence ? 'mid' : 'big'} soft" ${LA}>${esc(it.hz)}</div>${pinyin(it.py)}
      <button class="speak" id="s" aria-label="Play (tap again for slow)">${ICON.speak}</button>
      <div class="gap"></div><button class="btn" id="n">Said it</button></div>`;
  playBtn($('#s'), it.hz);
  setTimeout(() => say(it.hz, true), 200);
  $('#n').addEventListener('click', () => next());
  $('#n').focus({ preventScroll: true });
}

function choiceCard(box, c, it, next) {
  let prompt;
  if (c.type === 'read') prompt = `<div class="big" ${LA}>${esc(it.hz)}</div>${c.bare ? '' : pinyin(it.py)}`;
  else if (c.type === 'recall') prompt = `<div class="prompt-en">${esc(it.en)}</div>`;
  else if (c.type === 'listen') prompt = `<button class="speak lg" id="s" aria-label="Play">${ICON.speakLg}</button>`;
  else prompt = `<div class="big" ${LA}>${esc(it.hz)}</div><button class="speak" id="s" aria-label="Play">${ICON.speak}</button>`;
  const kind = c.type === 'recall' ? 'h' : c.type === 'tone' ? 'p' : '';
  box.innerHTML = `<div class="card">${prompt}
      <div class="opts ${c.type === 'tone' ? 'four' : ''}">${c.options.map((o, i) => `<button class="opt ${kind}" data-i="${i}">${
        kind === 'h' ? `<span ${LA}>${esc(o.t)}</span><small>${esc(o.py)}</small>` : esc(o.t)}</button>`).join('')}</div>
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
    wrongThen(next, `<div class="reveal"><span class="han" ${LA}>${esc(it.hz)}</span> ${esc(it.py)} · ${esc(it.en)}</div>`);
  };
  app.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.i)));
  S.key = (e) => { const n = +e.key; if (n >= 1 && n <= c.options.length) answer(n - 1); };
}

// Free recall: think/say it, reveal, then rate it (Needs practice / Good / Easy).
function sayCard(box, c, it, next) {
  box.innerHTML = `<div class="card"><div class="prompt-en">${esc(it.en)}</div><div class="mouth dim">${ICON.mouth}</div>
      <div class="after" id="after"><button class="btn ghost" id="show">Show</button></div></div>`;
  const show = () => {
    say(it.hz);
    $('#after').innerHTML = `<div class="big" ${LA}>${esc(it.hz)}</div>${pinyin(it.py)}
      <div class="rate"><button class="rateb again" data-r="0">Needs practice</button><button class="rateb good" data-r="1">Good</button><button class="rateb easy" data-r="2">Easy</button></div>`;
    const done = (r) => { grade(c.id, r > 0, r === 2); next(); };
    app.querySelectorAll('.rateb').forEach((b) => b.addEventListener('click', () => done(+b.dataset.r)));
    S.key = (e) => { if (['1', '2', '3'].includes(e.key)) done(+e.key - 1); };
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
    const rev = `<div class="reveal"><span class="han" ${LA}>${esc(hz)}</span> ${esc(py)}</div>`;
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
  const chips = shuffle([...it.words.map((w) => ({ hz: w, py: IS_AR ? '' : BYHZ[w] ? BYHZ[w].py : '' })), ...extras.map((x) => ({ hz: x.hz, py: IS_AR ? '' : x.py }))]);
  const target = it.words.join('');
  const placed = [];
  box.innerHTML = `<div class="card">
      <div class="prompt-en">${esc(it.en)}</div>
      <button class="speak" id="s" aria-label="Play">${ICON.speak}</button>
      <div class="slots" id="slots"></div>
      <div class="pool" id="pool">${chips.map((w, i) => `<button class="chip" data-i="${i}"><span class="h" ${LA}>${esc(w.hz)}</span><span class="p">${esc(w.py)}</span></button>`).join('')}</div>
      <div class="after" id="after"></div></div>`;
  playBtn($('#s'), it.hz);
  setTimeout(() => say(it.hz), 250);
  const slots = $('#slots'); let locked = false;
  const text = () => placed.map((i) => chips[i].hz).join('');
  const draw = () => {
    slots.innerHTML = placed.map((i, k) => `<button class="chip" data-k="${k}"><span class="h" ${LA}>${esc(chips[i].hz)}</span><span class="p">${esc(chips[i].py)}</span></button>`).join('');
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
    wrongThen(next, `<div class="answer"><div class="mid" ${LA}>${esc(it.hz)}</div><div class="en">${esc(it.py)}</div></div><div class="gap" style="height:16px"></div>`);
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
  if (!P.profile) return onboardView();
  if (screen === 'lesson' && S && S.free) return lessonView();
  if (screen === 'lesson' && sessionOpen()) { if (!S || S.free) openLesson(); else lessonView(); return; }
  if (screen === 'end') return endView();
  if (screen === 'review') return reviewView();
  if (screen === 'journey') return journeyView();
  if (screen === 'lessons') return lessonsView();
  if (screen === 'me') return meView();
  if (screen === 'learn') return learnView();
  screen = 'home';
  homeView();
}

if (/[?&]e2e\b/.test(location.search)) window.__miftah = () => S; // test hook

(async function init() {
  try { me = (await api('GET', '/api/me')).user; } catch { me = null; }
  if (me) await loadProgress();
  render();
})();
})();
