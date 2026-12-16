/* Shared helpers for the studio and the offline renderer. */
(function () {
  'use strict';
  const base = (document.currentScript && document.currentScript.src.replace(/[^/]*$/, '')) || './';

  // ---------- Quran text, loaded per surah on demand ----------
  const store = {}, pending = {};
  window.ReelQuran = {
    add(n, ayat) { store[n] = ayat; if (pending[n]) { pending[n].resolve(ayat); } },
    get(n) { return store[n] || null; },
    load(n) {
      n = +n; if (store[n]) return Promise.resolve(store[n]);
      if (pending[n]) return pending[n].promise;
      let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; });
      pending[n] = { promise, resolve };
      const s = document.createElement('script');
      s.src = base + 'assets/quran/' + String(n).padStart(3, '0') + '.js';
      s.onerror = () => { delete pending[n]; reject(new Error('Could not load surah ' + n)); };
      document.head.appendChild(s);
      return promise;
    },
    words(n, ayah) { const a = store[n] && store[n][ayah - 1]; return a ? a[0].split(' ') : []; },
  };

  // ---------- images ----------
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not load image ' + String(src).slice(0, 80)));
      img.src = src;
    });
  }
  const flagCache = {};
  function flagImage(code) {
    code = String(code || '').toLowerCase();
    const svg = (window.REEL_FLAGS || {})[code];
    if (!svg) return Promise.resolve(null);
    if (!flagCache[code]) {
      // rasterise big so the rounded 108x84 flag stays crisp
      const sized = svg.replace(/<svg([^>]*?)>/, (m, attrs) => '<svg' + attrs.replace(/\s(width|height)="[^"]*"/g, '') + ' width="640" height="480">');
      const url = URL.createObjectURL(new Blob([sized], { type: 'image/svg+xml' }));
      flagCache[code] = loadImage(url);
    }
    return flagCache[code];
  }
  function flagEmoji(code) {
    code = String(code || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(code) || code === 'XK') return '';
    return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
  }

  // ---------- Instagram caption ----------
  const ar = (n) => window.ReelEngine.toArabicDigits(n);
  function caption(p) {
    const sur = (window.REEL_SURAHS || [])[(p.surah || 1) - 1] || [0, '', '', ''];
    const riw = (window.REEL_RIWAYAT || {})[p.riwayah] || { en: '', ar: '' };
    const pr = (window.REEL_PRAYERS || {})[p.prayer] || { en: '', ar: '' };
    const c = p.city || {}, r = p.reciter || {}, b = p.brand || {};
    const flag = flagEmoji(c.flag);
    const range = p.ayahTo && p.ayahTo !== p.ayahFrom ? `${p.ayahFrom}–${p.ayahTo}` : `${p.ayahFrom}`;
    const rangeAr = p.ayahTo && p.ayahTo !== p.ayahFrom ? `${ar(p.ayahFrom)}-${ar(p.ayahTo)}` : `${ar(p.ayahFrom)}`;
    const nameAr = r.nameAr || r.name || '';
    const cityAr = c.nameAr || c.name || '';
    const ev = (p.outro && p.outro.endVerse) || {};
    const seg = (p.segments || [])[ev.seg != null ? ev.seg : (p.segments || []).length - 1] || {};
    const quoteEn = (ev.tr || seg.tr || '').replace(/[,.;:]+$/, '');
    let quoteAr = '';
    if (seg.ayah) {
      // full ayah, with the KFGQPC-specific marks mapped to standard Unicode so it reads right in Instagram's fonts
      const words = seg.text ? seg.text.split(/\s+/) : window.ReelQuran.words(p.surah, seg.ayah);
      quoteAr = words.join(' ').replace(/ٗ/g, 'ً').replace(/ٞ/g, 'ٌ').replace(/ٖ/g, 'ٍ').replace(/ۡ/g, 'ْ');
    }
    // "Qari" by default; reciter.title / titleAr override it, title: false drops it.
    // With city.place (a mosque), say where he leads rather than where he is from.
    const noTitle = r.title === false || String(r.title || '').trim() === '-';
    const title = noTitle ? '' : `${String(r.title || '').trim() || 'Qari'} `;
    const titleAr = noTitle ? '' : `${String(r.titleAr || '').trim() || 'القارئ'} `;
    const where = c.place ? ` at ${c.place}, ${c.name || ''}` : ` from ${c.name || ''}`;
    const whereAr = c.place ? ` في ${c.placeAr || c.place} ب${cityAr}` : ` من ${cityAr}`;
    const lead = pr.en
      ? `${title}${r.name || ''}${c.place ? ` leading ${pr.en} prayer${where},` : `${where}, leading ${pr.en} prayer`} in the reading of ${riw.en}`
      : `${title}${r.name || ''}${where}, reciting in the reading of ${riw.en}`;
    const leadAr = pr.ar
      ? `${titleAr}${nameAr}${c.place ? ` يؤم المصلين في صلاة ${pr.ar}${whereAr}،` : `${whereAr}، يؤم المصلين في صلاة ${pr.ar}،`} برواية ${riw.ar}`
      : `${titleAr}${nameAr}${whereAr}، يتلو برواية ${riw.ar}`;
    const style = r.style ? `, recited in the style of ${r.style}` : '';
    const styleAr = r.styleAr ? `، على طريقة ${r.styleAr}` : '';
    const sumEn = (p.summary && p.summary.en) ? `From Surah ${sur[2]}: ${p.summary.en}` : `From Surah ${sur[2]}, verses ${range}.`;
    const sumAr = (p.summary && p.summary.ar) ? `من سورة ${sur[1]}: ${p.summary.ar}` : `من سورة ${sur[1]}، الآيات ${rangeAr}.`;
    const tag = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, '');
    const tagAr = (s) => String(s || '').trim().replace(/\s+/g, '_');
    const tags = ['#quran', '#' + tag(c.name), '#القرآن_الكريم', '#' + tagAr(cityAr), b.handle ? '#' + tag(b.handle) : '']
      .concat((p.extraTags || '').split(/\s+/).filter(Boolean).map((t) => (t.startsWith('#') ? t : '#' + t)))
      .filter((t, i, all) => t.length > 1 && all.indexOf(t) === i);
    return [
      `One good recitation from a different city: ${c.name || ''} ${flag}`.trim(),
      '',
      `${lead}${style}.`,
      '',
      sumEn,
      '',
      'Know a reciter in your city? Drop their name below and they could be next.',
      '',
      quoteEn ? `"${quoteEn}"` : '',
      '',
      `تلاوة جميلة من مدينة مختلفة: ${cityAr} ${flag}`.trim(),
      '',
      `${leadAr}${styleAr}.`,
      '',
      sumAr,
      '',
      'هل تعرف قارئًا في مدينتك؟ اكتب اسمه في التعليقات، فقد يكون التالي.',
      '',
      quoteAr ? `﴿${quoteAr}﴾` : '',
      '',
      `Recitation: ${r.name || ''}${r.handle ? ' @' + r.handle.replace(/^@/, '') : ''}, Surah ${sur[2]} ${range}`,
      p.translationSource ? `Translation: ${p.translationSource}` : '',
      ...String(p.credits || '').split('\n').filter((l) => l.trim()),
      `التلاوة: ${nameAr}، سورة ${sur[1]} ${rangeAr}`,
      '',
      tags.join(' '),
    ].join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  window.ReelLib = { loadImage, flagImage, flagEmoji, caption, base };
})();
