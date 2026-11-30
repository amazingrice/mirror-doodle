(() => {
'use strict';

/* =========================================================
   Config & helpers
   ========================================================= */
const LESSONS = window.MIFTAH_LESSONS;
const FOCUS_SEC = 15 * 60;   // the 15-minute study session
const BREAK_SEC = 5 * 60;
const GOAL_SEC = 15 * 60;    // daily goal = one full focus session
const RING_C = 2 * Math.PI * 19;
const LS_PROGRESS = 'miftah:progress:v1';
const LS_TIMER = 'miftah:timer:v1';
const TOTAL_WORDS = LESSONS.reduce((n, l) => n + l.items.length, 0);

const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lessonById = (id) => LESSONS.find((l) => l.id === id);
const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const minutes = (sec) => Math.floor(sec / 60);

function lsGet(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function lsSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* storage unavailable */ } }

/* =========================================================
   Progress state (local first, synced to account when signed in)
   shape: { v:1, days:{ 'YYYY-MM-DD': {sec, xp, sessions} }, lessons:{ id:{best, done, known:[], attempts} } }
   ========================================================= */
const emptyProgress = () => ({ v: 1, days: {}, lessons: {} });
let progress = (() => { const p = lsGet(LS_PROGRESS); return p && p.days && p.lessons ? p : emptyProgress(); })();

const today = () => (progress.days[dateKey()] ||= { sec: 0, xp: 0, sessions: 0 });
const lessonState = (id) => (progress.lessons[id] ||= { best: 0, done: false, known: [], attempts: 0 });

function mergeProgress(a, b) {
  const out = emptyProgress();
  for (const src of [a, b]) {
    for (const [d, v] of Object.entries(src.days || {})) {
      const o = (out.days[d] ||= { sec: 0, xp: 0, sessions: 0 });
      o.sec = Math.max(o.sec, v.sec || 0); o.xp = Math.max(o.xp, v.xp || 0); o.sessions = Math.max(o.sessions, v.sessions || 0);
    }
    for (const [id, v] of Object.entries(src.lessons || {})) {
      const o = (out.lessons[id] ||= { best: 0, done: false, known: [], attempts: 0 });
      o.best = Math.max(o.best, v.best || 0); o.done = o.done || !!v.done; o.attempts = Math.max(o.attempts, v.attempts || 0);
      o.known = [...new Set([...o.known, ...(v.known || [])])];
    }
  }
  return out;
}

function stats() {
  const days = Object.entries(progress.days);
  const xp = days.reduce((n, [, d]) => n + (d.xp || 0), 0);
  const sec = days.reduce((n, [, d]) => n + (d.sec || 0), 0);
  const sessions = days.reduce((n, [, d]) => n + (d.sessions || 0), 0);
  const words = Object.values(progress.lessons).reduce((n, l) => n + (l.known || []).length, 0);
  const active = (k) => { const d = progress.days[k]; return d && (d.sec >= 60 || d.xp > 0); };
  let streak = 0; const cur = new Date();
  if (!active(dateKey(cur))) cur.setDate(cur.getDate() - 1); // today not started yet doesn't break the streak
  while (active(dateKey(cur))) { streak++; cur.setDate(cur.getDate() - 1); }
  return { xp, sec, sessions, words, streak };
}

function changed(syncDelay = 2000) {
  lsSet(LS_PROGRESS, progress);
  queueSync(syncDelay);
}

/* =========================================================
   API + account sync
   ========================================================= */
let me = null, syncTimer = null, dirty = false, syncState = 'idle';

async function api(method, path, body, opts = {}) {
  const res = await fetch(path, {
    method, credentials: 'same-origin', keepalive: !!opts.keepalive,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null; try { data = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok) { const e = new Error((data && data.error) || 'Request failed'); e.status = res.status; throw e; }
  return data;
}

function queueSync(delay) {
  if (!me) return;
  dirty = true;
  if (syncTimer) { if (delay >= 2000) return; clearTimeout(syncTimer); }
  syncTimer = setTimeout(flushSync, delay);
}

async function flushSync(opts = {}) {
  clearTimeout(syncTimer); syncTimer = null;
  if (!me || !dirty) return;
  dirty = false; setSyncState('saving');
  try {
    await api('PUT', '/api/progress', { data: progress }, opts);
    setSyncState('saved');
  } catch (e) {
    dirty = true;
    if (e.status === 401) { me = null; renderAccount(); toast('Your session expired — sign in again to keep saving.'); setSyncState('idle'); }
    else { setSyncState('error'); syncTimer = setTimeout(flushSync, 30000); }
  }
}

function setSyncState(s) { syncState = s; const el = $('#syncState'); if (el) el.textContent = syncLabel(); }
const syncLabel = () => (!me ? 'Saved on this device only' : { saving: 'Saving…', saved: '✓ Saved to your account', error: 'Offline — will retry', idle: '✓ Saved to your account' }[syncState]);

async function pullAndMerge() {
  try {
    const r = await api('GET', '/api/progress');
    if (r.data) progress = mergeProgress(progress, r.data);
    lsSet(LS_PROGRESS, progress);
    dirty = true; await flushSync();
  } catch { /* offline: keep local */ }
}

document.addEventListener('visibilitychange', () => { if (document.hidden && dirty) flushSync({ keepalive: true }); });
window.addEventListener('pagehide', () => { if (dirty) flushSync({ keepalive: true }); });

/* =========================================================
   Small UI utilities
   ========================================================= */
let toastTimer;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 3800);
}

function showModal({ emoji, title, body, actions }) {
  const root = $('#modalRoot'); const prev = document.activeElement;
  root.innerHTML = `<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mTitle">
    <div class="emoji" aria-hidden="true">${emoji}</div><h2 id="mTitle">${esc(title)}</h2><p class="muted">${esc(body)}</p>
    <div class="row">${actions.map((a, i) => `<button class="btn ${a.primary ? 'btn-primary' : ''}" data-i="${i}">${esc(a.label)}</button>`).join('')}</div></div></div>`;
  const close = () => { root.innerHTML = ''; document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  root.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { close(); actions[+b.dataset.i].onClick?.(); }));
  root.querySelector('button')?.focus();
}

function speak(text) {
  if (!('speechSynthesis' in window)) { toast('Audio is not supported in this browser.'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; u.rate = 0.85;
  const v = speechSynthesis.getVoices().find((x) => /^zh/i.test(x.lang)); if (v) u.voice = v;
  speechSynthesis.speak(u);
}
const hasZhVoice = () => 'speechSynthesis' in window && speechSynthesis.getVoices().some((v) => /^zh/i.test(v.lang));
if ('speechSynthesis' in window) speechSynthesis.getVoices(); // warm up voice list

/* =========================================================
   15-minute focus timer
   ========================================================= */
const totalMs = (mode) => (mode === 'focus' ? FOCUS_SEC : BREAK_SEC) * 1000;
const timer = (() => {
  const t = lsGet(LS_TIMER);
  const fresh = { mode: 'focus', status: 'idle', remaining: totalMs('focus'), endAt: 0, last: 0 };
  if (!t || !['focus', 'break'].includes(t.mode)) return fresh;
  // If the page was closed while running for a long time, don't silently credit study time.
  if (t.status === 'running' && Date.now() - t.last > 5 * 60 * 1000) t.status = 'paused';
  return { ...fresh, ...t };
})();
let carryMs = 0, tickHandle = null, audioCtx = null;
const persistTimer = () => lsSet(LS_TIMER, timer);

function chime() {
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t0 = audioCtx.currentTime + i * 0.22;
      o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(audioCtx.destination);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
      o.start(t0); o.stop(t0 + 0.65);
    });
  } catch { /* audio blocked */ }
}

function startTimer() {
  if (timer.status === 'running') return;
  if (timer.remaining <= 0) timer.remaining = totalMs(timer.mode);
  timer.status = 'running'; timer.endAt = Date.now() + timer.remaining; timer.last = Date.now();
  persistTimer(); ensureTick(); renderDock();
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume?.(); // unlock audio inside the click
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  } catch { /* optional */ }
}
function pauseTimer() { tick(); if (timer.status !== 'running') return; timer.status = 'paused'; persistTimer(); renderDock(); }
function resetTimer(mode = timer.mode) {
  timer.mode = mode; timer.status = 'idle'; timer.remaining = totalMs(mode); carryMs = 0;
  persistTimer(); renderDock();
}
function ensureTick() { if (!tickHandle) tickHandle = setInterval(tick, 500); }

function tick() {
  if (timer.status !== 'running') { clearInterval(tickHandle); tickHandle = null; renderDock(); return; }
  const now = Date.now();
  const left = Math.max(0, timer.endAt - now);
  const elapsed = Math.max(0, timer.remaining - left);
  timer.remaining = left; timer.last = now;
  if (timer.mode === 'focus' && elapsed > 0) {
    carryMs += elapsed;
    const whole = Math.floor(carryMs / 1000);
    if (whole > 0) { carryMs -= whole * 1000; today().sec += whole; lsSet(LS_PROGRESS, progress); queueSync(20000); updateGoalRing(); }
  }
  persistTimer(); renderDock();
  if (left <= 0) completeTimer();
}

function completeTimer() {
  const wasFocus = timer.mode === 'focus';
  timer.status = 'idle'; timer.remaining = totalMs(timer.mode); persistTimer();
  clearInterval(tickHandle); tickHandle = null;
  if (wasFocus) { today().sessions += 1; today().xp += 15; changed(500); }
  chime();
  const msg = wasFocus ? 'Great focus! 15 minutes of Chinese done. Take a short break.' : 'Break over — ready for another round?';
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden) { try { new Notification('Miftah', { body: msg }); } catch { /* optional */ } }
  renderDock(); rerenderIfStats();
  if (wasFocus) {
    resetTimer('focus');
    showModal({ emoji: '🎉', title: '15 minutes complete!', body: 'You earned +15 XP. Rest your eyes for 5 minutes — it helps memory stick.', actions: [
      { label: 'Start 5-min break', primary: true, onClick: () => { resetTimer('break'); startTimer(); } },
      { label: 'Another 15 min', onClick: () => { resetTimer('focus'); startTimer(); } },
    ] });
  } else {
    resetTimer('focus');
    showModal({ emoji: '⏰', title: 'Break is over', body: 'Ready for another 15-minute focus session?', actions: [
      { label: 'Start 15 min', primary: true, onClick: () => { resetTimer('focus'); startTimer(); } },
      { label: 'Not now' },
    ] });
  }
}

function renderDock() {
  const dock = $('#dock'); if (!dock) return;
  dock.classList.toggle('running', timer.status === 'running');
  dock.classList.toggle('break', timer.mode === 'break');
  $('#timerTime').textContent = mmss(timer.remaining);
  $('#ringFg').style.strokeDasharray = RING_C;
  $('#ringFg').style.strokeDashoffset = RING_C * (1 - timer.remaining / totalMs(timer.mode));
  const label = timer.mode === 'break' ? 'Break time' : timer.status === 'running' ? 'Focusing…' : timer.status === 'paused' ? 'Paused' : 'Focus session · 15 min';
  $('#timerLabel').textContent = label;
  $('#timerToggle').textContent = timer.status === 'running' ? 'Pause' : timer.status === 'paused' ? 'Resume' : timer.mode === 'break' ? 'Start break' : 'Start';
  document.title = timer.status === 'running' ? `${mmss(timer.remaining)} · Miftah` : 'Miftah — Learn Chinese';
}

$('#timerToggle').addEventListener('click', () => (timer.status === 'running' ? pauseTimer() : startTimer()));
$('#timerReset').addEventListener('click', () => resetTimer('focus'));

/* =========================================================
   Views
   ========================================================= */
const main = $('#main');
let cleanup = null;

function ringSvg(frac, cls = '') {
  return `<svg viewBox="0 0 44 44" class="${cls}"><circle class="ring-bg" cx="22" cy="22" r="19"/><circle class="ring-fg" cx="22" cy="22" r="19" style="stroke-dasharray:${RING_C};stroke-dashoffset:${RING_C * (1 - Math.min(1, frac))}"/></svg>`;
}
function updateGoalRing() {
  const el = $('#goalRing'); if (!el) return;
  const sec = today().sec; const frac = sec / GOAL_SEC;
  el.innerHTML = ringSvg(frac) + `<div class="pct">${Math.min(100, Math.floor(frac * 100))}%</div>`;
  const t = $('#goalText'); if (t) t.textContent = `${minutes(sec)} of ${GOAL_SEC / 60} minutes studied today`;
}
function rerenderIfStats() { const r = currentRoute(); if (r[0] === '' || r[0] === 'progress') render(); }

function homeView() {
  const s = stats();
  const cards = LESSONS.map((l) => {
    const st = progress.lessons[l.id] || { known: [], best: 0, done: false };
    const pct = Math.round((st.known.length / l.items.length) * 100);
    return `<a class="card lesson-card" href="#/lesson/${l.id}">
      <div class="row spread"><span class="icon" aria-hidden="true">${l.icon}</span>${st.done ? '<span class="badge done">✓ Completed</span>' : st.best ? `<span class="badge">Best ${st.best}%</span>` : '<span class="badge">New</span>'}</div>
      <h3>${esc(l.title)}</h3><div class="muted">${esc(l.blurb)}</div>
      <div class="bar" role="progressbar" aria-label="Words known" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
      <div class="muted" style="font-size:13px">${st.known.length} / ${l.items.length} words known</div></a>`;
  }).join('');
  return `
    ${me ? '' : `<div class="banner"><strong>Save your progress.</strong> You're learning as a guest — <a href="#/register">create a free account</a> to keep your streak and lessons on every device.</div>`}
    <section class="hero">
      <div class="card"><div class="han-big han" lang="zh-CN">学中文</div><h1>Learn Chinese, 15 minutes at a time</h1>
        <p class="muted">Short lessons, flashcards and quizzes. Start the focus timer below, study until it rings, then rest. Small daily sessions beat long cramming.</p>
        <div class="row"><a class="btn btn-primary" href="#/lesson/${(LESSONS.find((l) => !(progress.lessons[l.id] || {}).done) || LESSONS[0]).id}">Continue learning</a>
        <span class="muted">🔥 ${s.streak}-day streak · ⭐ ${s.xp} XP</span></div></div>
      <div class="card goal"><div class="goal-ring" id="goalRing"></div><div><h3>Daily goal</h3><div class="muted" id="goalText"></div>
        <div class="muted" style="font-size:13px;margin-top:6px">One 15-minute focus session a day.</div></div></div>
    </section>
    <h2>Lessons</h2><div class="grid lessons">${cards}</div>`;
}

function lessonView(id, tab) {
  const lesson = lessonById(id);
  if (!lesson) return notFound();
  const head = `<a href="#/" class="muted">← All lessons</a>
    <div class="row" style="margin-top:8px"><span style="font-size:38px" aria-hidden="true">${lesson.icon}</span><div><h1 style="margin:0">${esc(lesson.title)}</h1><div class="muted">${esc(lesson.blurb)}</div></div></div>
    <div class="tabs" role="tablist"><a class="tab ${tab !== 'quiz' ? 'active' : ''}" href="#/lesson/${id}" role="tab">Learn</a><a class="tab ${tab === 'quiz' ? 'active' : ''}" href="#/lesson/${id}/quiz" role="tab">Quiz</a></div>
    <div id="lessonBody"></div>`;
  return { html: head, after: () => (tab === 'quiz' ? mountQuiz(lesson) : mountLearn(lesson)) };
}

/* ---------- Learn (flashcards) ---------- */
function mountLearn(lesson) {
  const body = $('#lessonBody');
  let idx = 0, flipped = false;
  const st = lessonState(lesson.id);

  function paint() {
    const it = lesson.items[idx]; const known = st.known.includes(it.hanzi);
    body.innerHTML = `
      <div class="muted" style="margin-bottom:8px">Card ${idx + 1} of ${lesson.items.length} · tap card or press Space to flip</div>
      <div class="flash ${known ? 'known' : ''}" id="card" role="button" tabindex="0" aria-label="Flashcard. Press to flip.">
        <div class="hanzi" lang="zh-CN">${esc(it.hanzi)}</div>
        ${flipped ? `<div class="pinyin">${esc(it.pinyin)}</div><div class="english">${esc(it.english)}</div>` : '<div class="hint">Tap to reveal</div>'}
        ${known ? '<span class="badge done">✓ known</span>' : ''}
      </div>
      <div class="deck-nav">
        <button class="btn" id="prev" aria-label="Previous card">←</button>
        <button class="btn" id="say">🔊 Listen</button>
        <button class="btn" id="learning">Still learning</button>
        <button class="btn btn-primary" id="gotit">Got it ✓</button>
        <button class="btn" id="next" aria-label="Next card">→</button>
      </div>
      <table class="words"><thead><tr><th>Chinese</th><th>Pinyin</th><th>English</th><th></th></tr></thead><tbody>
        ${lesson.items.map((w, i) => `<tr><td class="hz" lang="zh-CN">${esc(w.hanzi)}</td><td>${esc(w.pinyin)}</td><td>${esc(w.english)}</td>
          <td><button class="btn btn-ghost btn-sm" data-say="${i}" aria-label="Listen to ${esc(w.english)}">🔊</button> ${st.known.includes(w.hanzi) ? '<span class="tick" aria-label="known">✓</span>' : ''}</td></tr>`).join('')}
      </tbody></table>
      <div class="row" style="margin-top:18px"><a class="btn btn-primary" href="#/lesson/${lesson.id}/quiz">Take the quiz →</a></div>`;
    $('#card').addEventListener('click', () => { flipped = !flipped; paint(); $('#card').focus(); });
    $('#prev').addEventListener('click', () => go(-1));
    $('#next').addEventListener('click', () => go(1));
    $('#say').addEventListener('click', () => speak(it.hanzi));
    $('#gotit').addEventListener('click', () => mark(true));
    $('#learning').addEventListener('click', () => mark(false));
    body.querySelectorAll('[data-say]').forEach((b) => b.addEventListener('click', () => speak(lesson.items[+b.dataset.say].hanzi)));
  }
  function go(d) { idx = (idx + d + lesson.items.length) % lesson.items.length; flipped = false; paint(); }
  function mark(isKnown) {
    const w = lesson.items[idx].hanzi; const had = st.known.includes(w);
    if (isKnown && !had) { st.known.push(w); today().xp += 2; }
    if (!isKnown && had) st.known = st.known.filter((x) => x !== w);
    changed(); go(1);
  }
  const onKey = (e) => {
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    if (e.key === ' ' || e.key === 'Enter') {
      if (['BUTTON', 'A'].includes(document.activeElement?.tagName)) return;
      e.preventDefault(); flipped = !flipped; paint(); $('#card')?.focus();
    }
    else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
  };
  document.addEventListener('keydown', onKey);
  cleanup = () => document.removeEventListener('keydown', onKey);
  paint();
}

/* ---------- Quiz ---------- */
function buildQuiz(lesson) {
  const types = ['h2e', 'e2h']; if (hasZhVoice()) types.push('listen');
  return shuffle(lesson.items).map((item, i) => {
    const type = types[i % types.length];
    const text = (x) => (type === 'h2e' ? x.english : x.hanzi);
    const distractors = shuffle(lesson.items.filter((x) => x !== item && text(x) !== text(item))).slice(0, 3);
    return { type, item, options: shuffle([item, ...distractors]).map((x) => ({ text: text(x), correct: x === item })) };
  });
}

function mountQuiz(lesson) {
  const body = $('#lessonBody');
  const qs = buildQuiz(lesson);
  let i = 0, correct = 0, locked = false, earned = 0;

  function paint() {
    const q = qs[i]; const it = q.item;
    const prompt = { h2e: 'What does this mean?', e2h: 'Choose the Chinese', listen: 'Listen and choose the Chinese' }[q.type];
    const big = q.type === 'h2e' ? `<div class="big" lang="zh-CN">${esc(it.hanzi)}</div><div class="muted">${esc(it.pinyin)}</div>`
      : q.type === 'e2h' ? `<div class="big text">${esc(it.english)}</div>`
      : `<button class="btn btn-primary" id="replay" style="margin:14px 0">🔊 Play audio</button>`;
    body.innerHTML = `
      <div class="row spread"><span class="muted">Question ${i + 1} of ${qs.length}</span><span class="badge">${correct} correct</span></div>
      <div class="bar" style="margin-top:8px"><span style="width:${(i / qs.length) * 100}%"></span></div>
      <div class="card" style="margin-top:14px"><div class="quiz-q"><div class="prompt">${prompt}</div>${big}</div>
        <div class="options" role="group" aria-label="Answers">${q.options.map((o, n) => `<button class="opt ${q.type !== 'h2e' ? 'han' : ''}" data-n="${n}" ${q.type !== 'h2e' ? 'lang="zh-CN"' : ''}>${esc(o.text)}</button>`).join('')}</div>
        <div id="fb" aria-live="polite"></div></div>`;
    locked = false;
    body.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => answer(+b.dataset.n)));
    if (q.type === 'listen') { $('#replay').addEventListener('click', () => speak(it.hanzi)); setTimeout(() => speak(it.hanzi), 250); }
  }

  function answer(n) {
    if (locked) return; locked = true;
    const q = qs[i]; const ok = q.options[n].correct; const st = lessonState(lesson.id);
    body.querySelectorAll('.opt').forEach((b, k) => { b.disabled = true; if (q.options[k].correct) b.classList.add('right'); else if (k === n) b.classList.add('wrong'); });
    if (ok) { correct++; earned += 10; today().xp += 10; if (!st.known.includes(q.item.hanzi)) st.known.push(q.item.hanzi); }
    else st.known = st.known.filter((x) => x !== q.item.hanzi);
    changed();
    const last = i === qs.length - 1;
    $('#fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}"><strong>${ok ? 'Correct! +10 XP' : 'Not quite.'}</strong>
      <div><span class="han" lang="zh-CN" style="font-size:22px">${esc(q.item.hanzi)}</span> · ${esc(q.item.pinyin)} · ${esc(q.item.english)}</div></div>
      <div class="row" style="margin-top:12px"><button class="btn" id="hear">🔊 Listen</button><button class="btn btn-primary" id="nextQ">${last ? 'See results' : 'Next →'}</button></div>`;
    $('#hear').addEventListener('click', () => speak(q.item.hanzi));
    $('#nextQ').addEventListener('click', next); $('#nextQ').focus();
  }

  function next() { if (i === qs.length - 1) return finish(); i++; paint(); }

  function finish() {
    const pct = Math.round((correct / qs.length) * 100); const st = lessonState(lesson.id);
    const firstClear = pct >= 80 && !st.done;
    st.best = Math.max(st.best, pct); st.attempts++;
    if (firstClear) { st.done = true; earned += 20; today().xp += 20; }
    changed(500);
    const nextLesson = LESSONS[LESSONS.indexOf(lesson) + 1];
    body.innerHTML = `<div class="card" style="text-align:center"><div class="muted">Quiz complete</div><div class="score-big">${pct}%</div>
      <p>${correct} of ${qs.length} correct · +${earned} XP${firstClear ? ' (includes +20 lesson bonus 🎉)' : ''}</p>
      <p class="muted">${pct >= 80 ? 'Excellent — lesson completed!' : 'Score 80% or more to complete this lesson. Review the flashcards and try again.'}</p>
      <div class="row" style="justify-content:center"><a class="btn" href="#/lesson/${lesson.id}">Review cards</a><a class="btn ${pct >= 80 ? '' : 'btn-primary'}" href="#/lesson/${lesson.id}/quiz" id="retry">Try again</a>
      ${nextLesson && pct >= 80 ? `<a class="btn btn-primary" href="#/lesson/${nextLesson.id}">Next: ${esc(nextLesson.title)} →</a>` : ''}</div></div>`;
    $('#retry').addEventListener('click', (e) => { e.preventDefault(); mountQuiz(lesson); });
  }

  const onKey = (e) => {
    const n = parseInt(e.key, 10);
    if (!locked && n >= 1 && n <= 4) { if (qs[i] && qs[i].options[n - 1]) answer(n - 1); }
  };
  document.addEventListener('keydown', onKey);
  cleanup = () => document.removeEventListener('keydown', onKey);
  paint();
}

/* ---------- Progress ---------- */
function progressView() {
  const s = stats();
  const cols = []; const dayNames = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  let max = GOAL_SEC;
  for (let n = 13; n >= 0; n--) { const d = new Date(); d.setDate(d.getDate() - n); const rec = progress.days[dateKey(d)]; const sec = rec ? rec.sec : 0; max = Math.max(max, sec); cols.push({ d, sec }); }
  const chart = cols.map(({ d, sec }) => `<div class="col" title="${minutes(sec)} min on ${dateKey(d)}"><div class="b ${sec >= GOAL_SEC ? 'goal-hit' : ''}" style="height:${(sec / max) * 100}%" role="img" aria-label="${minutes(sec)} minutes on ${dateKey(d)}"></div><div class="d">${dayNames[d.getDay()]}</div></div>`).join('');
  const rows = LESSONS.map((l) => { const st = progress.lessons[l.id] || { known: [], best: 0, done: false };
    return `<tr><td>${l.icon} <a href="#/lesson/${l.id}">${esc(l.title)}</a></td><td>${st.known.length}/${l.items.length}</td><td>${st.best ? st.best + '%' : '—'}</td><td>${st.done ? '<span class="badge done">✓ Done</span>' : '<span class="badge">In progress</span>'}</td></tr>`; }).join('');
  return `<h1>Your progress</h1>
    <p class="muted" id="syncState">${syncLabel()}</p>
    ${me ? '' : '<div class="banner"><a href="#/register">Create a free account</a> to keep this progress safe and sync it across devices.</div>'}
    <div class="grid stats">
      <div class="card stat"><div class="n">🔥 ${s.streak}</div><div class="l">day streak</div></div>
      <div class="card stat"><div class="n">⭐ ${s.xp}</div><div class="l">total XP</div></div>
      <div class="card stat"><div class="n">${s.words}<span class="muted" style="font-size:16px">/${TOTAL_WORDS}</span></div><div class="l">words known</div></div>
      <div class="card stat"><div class="n">${minutes(s.sec)}</div><div class="l">minutes studied</div></div>
      <div class="card stat"><div class="n">${s.sessions}</div><div class="l">15-min sessions</div></div>
    </div>
    <div class="card" style="margin-top:16px"><h3>Last 14 days <span class="muted" style="font-weight:400;font-size:14px">(minutes studied with the timer)</span></h3><div class="chart">${chart}</div>
      <div class="goal-line">Solid bars reached the 15-minute daily goal.</div></div>
    <div class="card" style="margin-top:16px;overflow-x:auto"><h3>Lessons</h3><table class="words"><thead><tr><th>Lesson</th><th>Words</th><th>Best quiz</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* ---------- Auth ---------- */
function authView(mode) {
  if (me) { location.hash = '#/'; return ''; }
  const reg = mode === 'register';
  return { html: `<div class="card auth"><h1>${reg ? 'Create your account' : 'Welcome back'}</h1>
    <p class="muted">${reg ? 'Free. Saves your lessons, streak and study time across devices. Your guest progress comes with you.' : 'Sign in to load your saved progress.'}</p>
    <div id="authErr" class="error" role="alert" hidden></div>
    <form id="authForm" novalidate>
      <div class="field"><label for="u">Username</label><input id="u" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="40"></div>
      <div class="field"><label for="p">Password</label><input id="p" name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required minlength="8" maxlength="200">${reg ? '<span class="muted" style="font-size:13px">At least 8 characters.</span>' : ''}</div>
      <button class="btn btn-primary" style="width:100%" id="authBtn">${reg ? 'Create account' : 'Sign in'}</button>
    </form>
    <p class="muted" style="text-align:center;margin-top:16px">${reg ? 'Already have an account? <a href="#/login">Sign in</a>' : 'New here? <a href="#/register">Create an account</a>'}</p></div>`,
  after: () => {
    $('#u').focus();
    $('#authForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const err = $('#authErr'); err.hidden = true;
      const btn = $('#authBtn'); btn.disabled = true;
      try {
        const r = await api('POST', reg ? '/api/register' : '/api/login', { username: $('#u').value, password: $('#p').value });
        me = r.user; renderAccount(); await pullAndMerge();
        toast(reg ? 'Account created — your progress is saved!' : 'Signed in. Welcome back!');
        location.hash = '#/';
      } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; }
    });
  } };
}

function notFound() { return `<div class="card"><h1>Page not found</h1><p><a href="#/">Back to lessons</a></p></div>`; }

/* =========================================================
   Router & account bar
   ========================================================= */
const currentRoute = () => location.hash.replace(/^#\/?/, '').split('/');

function render(focus = false) {
  cleanup?.(); cleanup = null;
  const [name, arg, sub] = currentRoute();
  let out;
  if (name === '') out = { html: homeView(), after: updateGoalRing };
  else if (name === 'lesson') out = lessonView(arg, sub);
  else if (name === 'progress') out = progressView();
  else if (name === 'login' || name === 'register') out = authView(name);
  else out = notFound();
  if (typeof out === 'string') out = { html: out };
  main.innerHTML = out.html;
  out.after?.();
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', (a.dataset.nav === 'home' && (name === '' || name === 'lesson')) || a.dataset.nav === name));
  if (focus) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
}

function renderAccount() {
  const el = $('#account');
  el.innerHTML = me
    ? `<span class="who" title="${esc(me.username)}">👤 ${esc(me.username)}</span><button class="btn btn-sm" id="logoutBtn">Sign out</button>`
    : `<a class="btn btn-sm btn-primary" href="#/login">Sign in</a>`;
  $('#logoutBtn')?.addEventListener('click', async () => {
    await flushSync();
    try { await api('POST', '/api/logout'); } catch { /* ignore */ }
    me = null; dirty = false; progress = emptyProgress(); lsSet(LS_PROGRESS, progress); // don't leave this account's data on a shared device
    renderAccount(); toast('Signed out.'); location.hash = '#/'; render();
  });
}

window.addEventListener('hashchange', () => render(true));

(async function init() {
  renderDock(); renderAccount(); render();
  if (timer.status === 'running') { ensureTick(); tick(); }
  try { me = (await api('GET', '/api/me')).user; } catch { me = null; }
  if (me) { renderAccount(); await pullAndMerge(); }
  // Don't re-render the sign-in/up form under the user's fingers (it would wipe what they typed).
  if (me || !['login', 'register'].includes(currentRoute()[0])) render();
})();
})();
