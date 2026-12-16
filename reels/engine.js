/* Reel engine: draws one 1080x1920 frame of a
 * "One good recitation from a different city" reel at time t.
 * Shared by the studio (live preview + in-browser export) and tools/render.mjs (offline MP4).
 * Pure canvas 2D; no DOM besides offscreen canvases. */
(function () {
  'use strict';
  const W = 1080, H = 1920;

  // ---------- layout (measured from the reference reel, 720x1280 scaled x1.5) ----------
  const L = {
    titleY: [262, 350], titleSize: 68.8,
    chipY: 450, photoW: 151, photoH: 93, photoR: 16, chipGap1: 24, chipGap2: 26,
    cityY: 432, citySize: 39, countryY: 472, countrySize: 25.4, flagW: 108, flagH: 84, flagR: 10,
    card: { x: 110, y: 536, w: 860, h: 484, r: 26 },
    metaY: 1064, metaSize: 29,
    arabicY: 1180, arabicSize: 66, arabicMaxW: 920,
    trY: 1277, trSize: 35.5, trLine: 51, trMaxW: 790,
    refY: 1450, refSize: 22.5,
    brandY: 1512, brandIcon: 36, brandSize: 26.6,
    // phone outro
    pTitleY: [249, 326], pTitleSize: 45.4,
    phone: { x: 282, y: 399, w: 516, h: 1086 },
    // end card
    iconY: 654, iconSize: 189, nameY: 842, nameSize: 100,
    eArY: 985, eTrY: 1087, eTrLine: 50, plainArY: 860, plainTrY: 968, plainRefGap: 92, btnY: 1230, btnW: 426, btnH: 90, btnSize: 43.2, platY: 1332, platSize: 29.6,
  };
  const C = {
    ink: '#121214', gray: '#9c9ca3', marker: '#9b9ba3', meta: '#64748b', ref: '#8a8a8f',
    country: '#5e5e63', plat: '#646464', btn: '#101010', gold: '#d8a400',
    shadow: 'rgba(70,108,196,0.55)',
  };
  const T = { segFade: 0.2, wordFade: 0.12, segLead: 0.18, audioFade: 0.7 };
  const DISPLAY = '"Reel Display", "Space Grotesk", system-ui, sans-serif';
  const SANS = '"Reel Sans", Inter, system-ui, sans-serif';
  const QURAN = '"Reel Quran", "KFGQPC Uthmanic Script HAFS", "Amiri Quran", serif';

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const prog = (t, a, b) => ease((t - a) / (b - a));
  const toArabicDigits = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

  // ---------- fonts ----------
  let fontsReady = null;
  function loadFonts() {
    if (fontsReady) return fontsReady;
    fontsReady = (async () => {
      const list = window.REEL_FONTS || [];
      for (const [fam, desc, b64] of list) {
        const bin = atob(b64); const buf = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        const f = new FontFace(fam, buf.buffer, desc);
        await f.load(); document.fonts.add(f);
      }
    })();
    return fontsReady;
  }

  // ---------- cached backgrounds & generated images ----------
  let bgCanvas = null;
  function background() {
    if (bgCanvas) return bgCanvas;
    const c = mk(W, H), g = c.getContext('2d');
    const img = g.createImageData(W, H), d = img.data;
    const cx = 540, cy = 940;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const r = Math.hypot(x - cx, (y - cy) * 0.92);
        const glow = 1 - clamp((r - 120) / 980);           // 1 at centre -> 0 at edges
        const ringEnv = Math.sin(Math.PI * clamp((r - 140) / 1000)); // rings strongest mid-way
        const ring = Math.sin(r / 34) * 1.7 * ringEnv;
        const v = 241.5 + 10.5 * glow * glow + ring;
        const i = (y * W + x) * 4;
        d[i] = v - 0.6 * (1 - glow); d[i + 1] = v + 0.2 * (1 - glow); d[i + 2] = v + 3.2 * (1 - glow); d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    bgCanvas = c; return c;
  }

  function mk(w, h) {
    if (typeof OffscreenCanvas !== 'undefined' && !window.__REEL_NO_OFFSCREEN) return new OffscreenCanvas(w, h);
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }

  function hash(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let s = seed || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 4294967296; }

  /** Fallback city tile when no photo is supplied: dusk sky + hills + skyline with dome & minaret. */
  const cityCache = new Map();
  function cityTile(name) {
    if (cityCache.has(name)) return cityCache.get(name);
    const w = 302, h = 186, c = mk(w, h), g = c.getContext('2d'), R = rng(hash(name) || 7);
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#6d8fc4'); sky.addColorStop(0.45, '#e9b28c'); sky.addColorStop(0.72, '#f6cf9c'); sky.addColorStop(1, '#f3dcb8');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const sun = g.createRadialGradient(w * (0.3 + R() * 0.4), h * 0.62, 2, w * 0.5, h * 0.62, 90);
    sun.addColorStop(0, 'rgba(255,236,200,0.9)'); sun.addColorStop(1, 'rgba(255,236,200,0)');
    g.fillStyle = sun; g.fillRect(0, 0, w, h);
    // hills
    for (const [base, amp, col] of [[0.55, 0.16, '#8f7f8f'], [0.66, 0.12, '#6d5f6f']]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
      const ph = R() * 6;
      for (let x = 0; x <= w; x += 6) g.lineTo(x, h * base - Math.sin(x / 38 + ph) * h * amp * 0.5 - Math.sin(x / 17 + ph * 2) * h * amp * 0.25);
      g.lineTo(w, h); g.fill();
    }
    // skyline
    g.fillStyle = '#3c3240';
    let x = -4; const domeAt = 0.25 + R() * 0.5;
    while (x < w) {
      const bw = 10 + R() * 22, bh = 14 + R() * 30;
      g.fillRect(x, h - 34 - bh, bw, bh + 40);
      if (Math.abs(x / w - domeAt) < 0.05) {
        g.beginPath(); g.arc(x + bw / 2, h - 34 - bh, bw * 0.9, Math.PI, 0); g.fill();
        g.fillRect(x + bw + 6, h - 34 - bh - 46, 5, bh + 90);
        g.beginPath(); g.moveTo(x + bw + 4, h - 34 - bh - 46); g.lineTo(x + bw + 8.5, h - 34 - bh - 58); g.lineTo(x + bw + 13, h - 34 - bh - 46); g.fill();
      }
      x += bw + 1 + R() * 3;
    }
    // lights
    g.fillStyle = 'rgba(255,214,150,0.85)';
    for (let i = 0; i < 90; i++) g.fillRect(R() * w, h - 40 + R() * 40, 1.6, 1.6);
    cityCache.set(name, c); return c;
  }

  /** Default app icon: dark rounded square with the brand's first letter in gold. */
  const iconCache = new Map();
  function defaultIcon(brand, gold) {
    const key = brand + gold; if (iconCache.has(key)) return iconCache.get(key);
    const s = 256, c = mk(s, s), g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, s); bg.addColorStop(0, '#26262a'); bg.addColorStop(1, '#0e0e10');
    g.fillStyle = bg; g.fillRect(0, 0, s, s);
    const gg = g.createLinearGradient(0, s * 0.25, 0, s * 0.8); gg.addColorStop(0, lighten(gold, 0.25)); gg.addColorStop(1, gold);
    g.fillStyle = gg; g.font = `700 ${s * 0.56}px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText((brand || '•').trim().charAt(0).toUpperCase(), s / 2, s * 0.53);
    iconCache.set(key, c); return c;
  }
  function lighten(hex, k) {
    const n = parseInt(hex.slice(1), 16); const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (v) => Math.round(v + (255 - v) * k);
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }

  // ---------- project preparation ----------
  /** Resolve words + timeline. quran(surah) -> [[arabic, translation], ...] or null. */
  function prepare(p, quran) {
    const ayat = quran ? quran(p.surah) : null;
    const segs = (p.segments || []).map((s, i) => {
      let words;
      if (s.text) words = s.text.trim().split(/\s+/);
      else if (ayat && ayat[s.ayah - 1]) words = ayat[s.ayah - 1][0].split(' ').slice((s.from || 1) - 1, s.to || undefined);
      else words = [];
      const ayahLen = ayat && ayat[s.ayah - 1] ? ayat[s.ayah - 1][0].split(' ').length : null;
      const end = s.end != null ? s.end : (ayahLen != null && (s.to || ayahLen) >= ayahLen);
      const times = words.map((_, k) => (s.times && s.times[k] != null ? +s.times[k] : null));
      const first = times.find((x) => x != null);
      let start = s.start != null ? +s.start : (first != null ? first - T.segLead : null);
      return { i, words, times, end, ayah: s.ayah, tr: s.tr || '', start };
    });
    // fill unknown starts so the timeline is monotonic
    let lastT = 0;
    segs.forEach((s, i) => {
      if (i === 0) s.start = 0;
      else if (s.start == null) s.start = lastT + 1.5;
      s.start = Math.max(s.start, segs[i - 1] ? segs[i - 1].start + 0.25 : 0);
      const tl = s.times.filter((x) => x != null); lastT = tl.length ? tl[tl.length - 1] : s.start;
    });
    const v = p.video || {};
    const lastWord = segs.length ? Math.max(...segs.map((s) => Math.max(s.start, ...s.times.filter((x) => x != null)))) : 0;
    const mainEnd = v.out != null && v.in != null ? Math.max(1, v.out - v.in) : lastWord + 2.5;
    const o = p.outro || {};
    const phone = !!o.phone && !!(p.brand && p.brand.name); // the phone outro promotes the brand: no brand, no phone
    const endStart = mainEnd + (phone ? 2.8 : 0.3);
    const duration = endStart + (o.endHold != null ? +o.endHold : 2.5);
    return { p, segs, mainEnd, phone, endStart, duration, ayat };
  }

  /** Audio gain for the recitation at time t (fades out as the outro starts). */
  function audioGain(P, t) { return 1 - clamp((t - P.mainEnd) / T.audioFade); }

  // ---------- text helpers ----------
  function font(ctx, f) { if (ctx.font !== f) ctx.font = f; }
  function wrap(ctx, text, maxW) {
    const words = String(text).split(/\s+/).filter(Boolean), lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (cur && ctx.measureText(test).width > maxW) { lines.push(cur); cur = w; } else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  /** Draw centred rich text: parts = [{text, color}] */
  function richCenter(ctx, parts, cx, y) {
    const widths = parts.map((pt) => ctx.measureText(pt.text).width);
    let x = cx - widths.reduce((a, b) => a + b, 0) / 2;
    ctx.textAlign = 'left';
    parts.forEach((pt, i) => { ctx.fillStyle = pt.color; ctx.fillText(pt.text, x, y); x += widths[i]; });
  }
  function fill(str, P) {
    const p = P.p;
    return String(str || '')
      .replace(/\{reciter\}/g, (p.reciter && p.reciter.name) || '')
      .replace(/\{city\}/g, (p.city && p.city.name) || '');
  }
  function brandParts(str, P, base) {
    const b = (P.p.brand && P.p.brand.name) || '';
    const gold = (P.p.brand && P.p.brand.color) || C.gold;
    return fill(str, P).split(/(\{brand\})/).filter((s) => s !== '').map((s) => (s === '{brand}' ? { text: b, color: gold } : { text: s, color: base }));
  }

  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function cover(ctx, img, x, y, w, h, zoom = 1, fx = 0.5, fy = 0.5) {
    const iw = img.videoWidth || img.naturalWidth || img.width, ih = img.videoHeight || img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const s = Math.max(w / iw, h / ih) * zoom, dw = iw * s, dh = ih * s;
    const dx = x + (w - dw) * clamp(fx), dy = y + (h - dh) * clamp(fy);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  // ---------- Arabic line ----------
  function arabicLine(ctx, P, seg, cx, cy, alpha, colorFor, size = L.arabicSize) {
    if (!seg || !seg.words.length || alpha <= 0) return;
    let fs = size;
    font(ctx, `${fs}px ${QURAN}`);
    const sp = ctx.measureText(' ').width * 1.05;
    const marker = seg.end && seg.ayah ? toArabicDigits(seg.ayah) : null;
    const measure = () => {
      const ws = seg.words.map((w) => ctx.measureText(w).width);
      const mw = marker ? ctx.measureText(marker).width : 0;
      return { ws, mw, total: ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1) + (marker ? sp + mw : 0) };
    };
    let m = measure();
    if (m.total > L.arabicMaxW) { fs = fs * L.arabicMaxW / m.total; font(ctx, `${fs}px ${QURAN}`); m = measure(); }
    ctx.save();
    ctx.globalAlpha *= alpha; ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    let x = cx + m.total / 2;
    const base = cy + fs * 0.08;
    seg.words.forEach((w, k) => {
      ctx.fillStyle = colorFor(k);
      ctx.fillText(w, x, base);
      x -= m.ws[k] + sp;
    });
    if (marker) { ctx.fillStyle = C.marker; ctx.fillText(marker, x, base); }
    ctx.restore();
  }

  function mixColor(a, b, k) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = (s) => Math.round(((pa >> s) & 255) + ((((pb >> s) & 255) - ((pa >> s) & 255)) * k));
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
  }

  // ---------- scenes ----------
  function drawMain(ctx, P, t, media, alpha) {
    if (alpha <= 0) return;
    const p = P.p;
    ctx.save(); ctx.globalAlpha = alpha; ctx.textBaseline = 'middle';

    // title
    font(ctx, `700 ${L.titleSize}px ${DISPLAY}`); ctx.fillStyle = C.ink; ctx.textAlign = 'center';
    const title = p.title || ['One good recitation from', 'a different city.'];
    ctx.fillText(title[0] || '', W / 2, L.titleY[0]); ctx.fillText(title[1] || '', W / 2, L.titleY[1]);

    // city chip
    const city = p.city || {};
    font(ctx, `700 ${L.citySize}px ${SANS}`); const cw = ctx.measureText(city.name || '').width;
    font(ctx, `600 ${L.countrySize}px ${SANS}`); const kw = ctx.measureText(city.country || '').width;
    const tw = Math.max(cw, kw);
    const gw = L.photoW + L.chipGap1 + tw + L.chipGap2 + L.flagW;
    let x0 = W / 2 - gw / 2;
    const photo = media.city || cityTile(city.name || 'city');
    ctx.save(); ctx.shadowColor = 'rgba(30,30,50,0.20)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
    rrect(ctx, x0, L.chipY - L.photoH / 2, L.photoW, L.photoH, L.photoR); ctx.fillStyle = '#ddd'; ctx.fill(); ctx.restore();
    ctx.save(); rrect(ctx, x0, L.chipY - L.photoH / 2, L.photoW, L.photoH, L.photoR); ctx.clip();
    cover(ctx, photo, x0, L.chipY - L.photoH / 2, L.photoW, L.photoH, 1, city.photoFx ?? 0.5, city.photoFy ?? 0.5); ctx.restore();
    const tx = x0 + L.photoW + L.chipGap1;
    ctx.textAlign = 'left';
    font(ctx, `700 ${L.citySize}px ${SANS}`); ctx.fillStyle = C.ink; ctx.fillText(city.name || '', tx, L.cityY);
    font(ctx, `600 ${L.countrySize}px ${SANS}`); ctx.fillStyle = C.country; ctx.fillText(city.country || '', tx, L.countryY);
    const fx = tx + tw + L.chipGap2, fy = L.chipY - L.flagH / 2;
    if (media.flag) {
      ctx.save(); ctx.shadowColor = 'rgba(30,30,50,0.22)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
      rrect(ctx, fx, fy, L.flagW, L.flagH, L.flagR); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
      ctx.save(); rrect(ctx, fx, fy, L.flagW, L.flagH, L.flagR); ctx.clip(); cover(ctx, media.flag, fx, fy, L.flagW, L.flagH); ctx.restore();
      ctx.save(); rrect(ctx, fx + 0.5, fy + 0.5, L.flagW - 1, L.flagH - 1, L.flagR); ctx.strokeStyle = 'rgba(0,0,0,0.08)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    }

    // video card with blue glow
    const cd = L.card, v = p.video || {};
    ctx.save(); ctx.shadowColor = C.shadow; ctx.shadowBlur = 90; ctx.shadowOffsetY = 34;
    rrect(ctx, cd.x + 14, cd.y + 10, cd.w - 28, cd.h - 14, cd.r); ctx.fillStyle = '#c9d3e6'; ctx.fill(); ctx.restore();
    ctx.save(); rrect(ctx, cd.x, cd.y, cd.w, cd.h, cd.r); ctx.clip();
    ctx.fillStyle = '#1b1d22'; ctx.fillRect(cd.x, cd.y, cd.w, cd.h);
    if (media.frame) cover(ctx, media.frame, cd.x, cd.y, cd.w, cd.h, v.zoom || 1, v.fx ?? 0.5, v.fy ?? 0.5);
    else {
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.textAlign = 'center';
      font(ctx, `600 30px ${SANS}`); ctx.fillText('Add your recitation video', W / 2, cd.y + cd.h / 2);
    }
    ctx.restore();

    // reciter · riwayah
    const riw = (window.REEL_RIWAYAT || {})[p.riwayah] || null;
    const meta = [p.reciter && p.reciter.name, p.metaLine || (riw && riw.display)].filter(Boolean).join('  ·  ');
    font(ctx, `600 ${L.metaSize}px ${SANS}`); ctx.fillStyle = C.meta; ctx.textAlign = 'center';
    ctx.fillText(meta, W / 2, L.metaY);

    // arabic + translation (segment crossfade)
    let k = -1;
    for (let i = 0; i < P.segs.length; i++) if (P.segs[i].start <= t + T.segFade / 2) k = i;
    const show = [];
    if (k >= 0) {
      const s = P.segs[k], a = clamp((t - (s.start - T.segFade / 2)) / T.segFade);
      if (k > 0 && a < 1) show.push([P.segs[k - 1], 1 - a]);
      show.push([s, k === 0 ? 1 : a]);
    }
    for (const [s, a] of show) {
      arabicLine(ctx, P, s, W / 2, L.arabicY, a, (j) => {
        const tj = s.times[j];
        const h = tj == null ? 0 : clamp((t - tj) / T.wordFade);
        return h >= 1 ? C.ink : h <= 0 ? C.gray : mixColor(C.gray, C.ink, h);
      });
      ctx.save(); ctx.globalAlpha *= a;
      let ts = L.trSize; font(ctx, `700 ${ts}px ${DISPLAY}`);
      let lines = wrap(ctx, s.tr, L.trMaxW);
      if (lines.length > 3) { ts = ts * 0.86; font(ctx, `700 ${ts}px ${DISPLAY}`); lines = wrap(ctx, s.tr, L.trMaxW); }
      ctx.fillStyle = C.ink; ctx.textAlign = 'center';
      lines.forEach((ln, i) => ctx.fillText(ln, W / 2, L.trY + i * L.trLine * (ts / L.trSize)));
      ctx.restore();
    }

    // reference + brand
    const sur = (window.REEL_SURAHS || [])[(p.surah || 1) - 1];
    const ref = p.refLine || (sur ? `${sur[2]} ${p.ayahFrom}${p.ayahTo && p.ayahTo !== p.ayahFrom ? '–' + p.ayahTo : ''}` : '');
    font(ctx, `600 ${L.refSize}px ${SANS}`); ctx.fillStyle = C.ref; ctx.textAlign = 'center'; ctx.fillText(ref, W / 2, L.refY);
    drawBrandRow(ctx, P, media, L.brandY, 1);
    ctx.restore();
  }

  function drawBrandRow(ctx, P, media, y, alpha) {
    const b = P.p.brand || {}; if (!b.name) return;
    font(ctx, `700 ${L.brandSize}px ${SANS}`);
    const nw = ctx.measureText(b.name).width, gap = 12, s = L.brandIcon;
    const x0 = W / 2 - (s + gap + nw) / 2;
    ctx.save(); ctx.globalAlpha *= alpha;
    rrect(ctx, x0, y - s / 2, s, s, 9); ctx.save(); ctx.clip();
    ctx.drawImage(media.icon || defaultIcon(b.name, b.color || C.gold), x0, y - s / 2, s, s); ctx.restore();
    ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.fillText(b.name, x0 + s + gap, y + 1);
    ctx.restore();
  }

  function drawPhone(ctx, P, t, media) {
    const T0 = P.mainEnd;
    const aIn = prog(t, T0 + 0.25, T0 + 0.6), aOut = 1 - prog(t, T0 + 2.55, T0 + 2.85);
    const a = Math.min(aIn, aOut); if (a <= 0) return;
    const o = P.p.outro || {};
    ctx.save(); ctx.globalAlpha = a; ctx.textBaseline = 'middle';
    // title
    const ta = prog(t, T0 + 0.4, T0 + 0.75);
    ctx.save(); ctx.globalAlpha *= ta; font(ctx, `700 ${L.pTitleSize}px ${DISPLAY}`);
    const lines = o.phoneTitle || ['Find Qari {reciter}', 'and more reciters like him on {brand}.'];
    lines.slice(0, 2).forEach((ln, i) => richCenter(ctx, brandParts(ln, P, C.ink), W / 2, L.pTitleY[i]));
    ctx.restore();
    // device
    const ph = L.phone, sc = 0.94 + 0.06 * aIn;
    ctx.save(); ctx.translate(ph.x + ph.w / 2, ph.y + ph.h / 2); ctx.scale(sc, sc); ctx.translate(-(ph.x + ph.w / 2), -(ph.y + ph.h / 2));
    ctx.save(); ctx.shadowColor = 'rgba(20,20,30,0.28)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 30;
    rrect(ctx, ph.x, ph.y, ph.w, ph.h, 84); ctx.fillStyle = '#9fa0a6'; ctx.fill(); ctx.restore();
    const rim = ctx.createLinearGradient(ph.x, 0, ph.x + ph.w, 0);
    rim.addColorStop(0, '#8d8e93'); rim.addColorStop(0.08, '#e4e4e8'); rim.addColorStop(0.5, '#c9c9ce'); rim.addColorStop(0.92, '#e6e6ea'); rim.addColorStop(1, '#8a8b90');
    rrect(ctx, ph.x, ph.y, ph.w, ph.h, 84); ctx.fillStyle = rim; ctx.fill();
    // side buttons
    ctx.fillStyle = '#a6a7ac';
    [[ph.y + 200, 34], [ph.y + 270, 70], [ph.y + 355, 70]].forEach(([yy, hh]) => { rrect(ctx, ph.x - 4, yy, 6, hh, 3); ctx.fill(); });
    rrect(ctx, ph.x + ph.w - 2, ph.y + 300, 6, 110, 3); ctx.fill();
    rrect(ctx, ph.x + 7, ph.y + 7, ph.w - 14, ph.h - 14, 78); ctx.fillStyle = '#050506'; ctx.fill();
    const sx = ph.x + 19, sy = ph.y + 19, sw = ph.w - 38, sh = ph.h - 38;
    ctx.save(); rrect(ctx, sx, sy, sw, sh, 66); ctx.clip();
    ctx.fillStyle = '#0b0b0c'; ctx.fillRect(sx, sy, sw, sh);
    if (media.phone) {
      const img = media.phone, iw = img.videoWidth || img.naturalWidth || img.width, ih = img.videoHeight || img.naturalHeight || img.height;
      if (iw && ih) {
        const s = sw / iw, dh = ih * s, maxScroll = Math.max(0, dh - sh);
        const scroll = maxScroll * Math.min(o.phoneScroll ?? 0.12, 1) * prog(t, T0 + 1.2, T0 + 2.5);
        ctx.drawImage(img, sx, sy - scroll, sw, dh);
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.textAlign = 'center'; font(ctx, `600 26px ${SANS}`);
      ctx.fillText('Add an app screenshot', W / 2, sy + sh / 2);
    }
    ctx.restore();
    // dynamic island
    rrect(ctx, W / 2 - 75, ph.y + 37, 150, 44, 22); ctx.fillStyle = '#000'; ctx.fill();
    ctx.beginPath(); ctx.arc(W / 2 + 46, ph.y + 59, 9, 0, Math.PI * 2); ctx.fillStyle = '#121622'; ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawEnd(ctx, P, t, media) {
    const E = P.endStart; if (t < E - 0.05) return;
    const p = P.p, b = p.brand || {}, gold = b.color || C.gold;
    // no brand name: a plain verse card (no icon, button or store line)
    const plain = !b.name, arY = plain ? L.plainArY : L.eArY, trY = plain ? L.plainTrY : L.eTrY;
    ctx.save(); ctx.textBaseline = 'middle';
    // icon
    const ai = plain ? 0 : prog(t, E, E + 0.35);
    if (ai > 0) {
      const s = L.iconSize * (0.86 + 0.14 * ai), x = W / 2 - s / 2, y = L.iconY - s / 2, r = s * 0.235;
      ctx.save(); ctx.globalAlpha = ai;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.28)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 14;
      rrect(ctx, x, y, s, s, r); ctx.fillStyle = '#151517'; ctx.fill(); ctx.restore();
      rrect(ctx, x, y, s, s, r); ctx.clip(); ctx.drawImage(media.icon || defaultIcon(b.name || '', gold), x, y, s, s);
      ctx.restore();
    }
    // brand name
    const an = prog(t, E + 0.12, E + 0.47);
    if (an > 0 && b.name) {
      ctx.save(); ctx.globalAlpha = an; font(ctx, `700 ${L.nameSize}px ${SANS}`); ctx.fillStyle = C.ink; ctx.textAlign = 'center';
      ctx.fillText(b.name, W / 2, L.nameY + (1 - an) * 14); ctx.restore();
    }
    // verse + translation
    const ev = (p.outro && p.outro.endVerse) || {};
    const seg = P.segs[ev.seg != null ? ev.seg : P.segs.length - 1];
    const av = prog(t, E + 0.25, E + 0.6);
    if (seg && av > 0) {
      const hl = ev.highlight;
      arabicLine(ctx, P, { ...seg, end: ev.marker ? seg.end : false }, W / 2, arY, av, (j) => (j === hl ? gold : C.ink));
      const at = prog(t, E + 0.3, E + 0.65);
      ctx.save(); ctx.globalAlpha = at; font(ctx, `700 ${L.trSize}px ${DISPLAY}`); ctx.fillStyle = C.ink; ctx.textAlign = 'center';
      const lines = wrap(ctx, ev.tr || seg.tr, L.trMaxW).slice(0, 3);
      lines.forEach((ln, i) => ctx.fillText(ln, W / 2, trY + i * L.eTrLine));
      ctx.restore();
      if (plain) {
        const ar = prog(t, E + 0.45, E + 0.8), sur = (window.REEL_SURAHS || [])[(p.surah || 1) - 1];
        const ref = ev.ref || [p.reciter && p.reciter.name, sur ? `${sur[2]} ${p.surah}:${seg.ayah}` : ''].filter(Boolean).join('  ·  ');
        ctx.save(); ctx.globalAlpha = ar; font(ctx, `600 ${L.refSize * 1.25}px ${SANS}`); ctx.fillStyle = C.ref; ctx.textAlign = 'center';
        ctx.fillText(ref, W / 2, trY + (lines.length - 1) * L.eTrLine + L.plainRefGap); ctx.restore();
      }
    }
    if (plain) { ctx.restore(); return; }
    // button
    const ab = prog(t, E + 0.4, E + 0.75);
    if (ab > 0) {
      ctx.save(); ctx.globalAlpha = ab;
      font(ctx, `700 ${L.btnSize}px ${SANS}`);
      const parts = brandParts(b.cta || 'Try {brand} today', P, '#ffffff');
      const tw = parts.reduce((a, pt) => a + ctx.measureText(pt.text).width, 0);
      const bw = Math.max(L.btnW, tw + 96), bx = W / 2 - bw / 2, by = L.btnY - L.btnH / 2;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
      rrect(ctx, bx, by, bw, L.btnH, L.btnH / 2); ctx.fillStyle = C.btn; ctx.fill(); ctx.restore();
      richCenter(ctx, parts, W / 2, L.btnY + 1);
      ctx.restore();
    }
    const ap = prog(t, E + 0.5, E + 0.85);
    if (ap > 0 && b.platforms !== '') {
      ctx.save(); ctx.globalAlpha = ap; font(ctx, `600 ${L.platSize}px ${SANS}`); ctx.fillStyle = C.plat; ctx.textAlign = 'center';
      ctx.fillText((b.platforms || 'Free on iOS · Android · Web').replace(/\s*·\s*/g, '  ·  '), W / 2, L.platY); ctx.restore();
    }
    ctx.restore();
  }

  /** Draw the frame at time t (seconds from reel start). media: {frame, city, flag, icon, phone} */
  function draw(ctx, P, t, media = {}) {
    ctx.save();
    ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(background(), 0, 0);
    const mainA = 1 - prog(t, P.mainEnd, P.mainEnd + 0.3);
    drawMain(ctx, P, t, media, mainA);
    if (P.phone) drawPhone(ctx, P, t, media);
    drawEnd(ctx, P, t, media);
    ctx.restore();
  }

  window.ReelEngine = { W, H, L, C, T, loadFonts, prepare, draw, audioGain, cityTile, defaultIcon, toArabicDigits };
})();
