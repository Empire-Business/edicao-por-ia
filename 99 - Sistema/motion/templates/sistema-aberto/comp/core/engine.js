/* Sistema Aberto — motor determinístico window.seek(t): apresentador (cheio, janela, escondido), janela do produto com
   câmera e lente de foco, etiqueta de capítulo, contador de passos e legendas. Todo quadro é função de t. */
(function () {
  const D = window.DATA;
  const $ = (s, r = document) => r.querySelector(s);
  function E(tag, cls, parent, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const EZ = {
    io: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
    o: p => 1 - Math.pow(1 - p, 3), o5: p => 1 - Math.pow(1 - p, 5), i: p => p * p * p, lin: p => p,
    back: p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
    back2: p => { const c1 = 2.6, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
    expo: p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p), sine: p => -(Math.cos(Math.PI * p) - 1) / 2,
  };
  const P = (t, a, d, e = EZ.io) => e(clamp((t - a) / d));
  const ENV = (t, a, b, din = .4, dout = .35, ei = EZ.o, eo = EZ.io) => (t < a || t > b) ? 0 : Math.min(ei(clamp((t - a) / din)), 1 - eo(clamp((t - (b - dout)) / dout)));
  const norm = w => w.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const css = (el, o) => { for (const k in o) el.style[k] = o[k]; };
  const bsearch = (arr, t, key) => { let lo = 0, hi = arr.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (key(arr[m]) <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; };
  D.WORDS.forEach(w => { w.n0 = norm(w.w); });

  /* ---------------- registries (each entry remembers the section that created it) ---------------- */
  let OWNER = null;
  const SC = [];             // scenes {a,b,el,up,own}
  const SFX = [];            // audio cues for the mixer {t,k,g}
  const PTRACK = [];         // presenter states [t,name,d,own,prio]
  const DIMS = [];           // presenter darkening [a,b,amt]
  const CAPX = [];           // caption centre overrides [a,b,x]
  const CHAPS = [];          // lower thirds [a,b,kicker,title]
  const EVENTS = [];         // visual changes, for the 12 s QA [t, what]
  const ERR = [];            // section build errors
  const tag = arr => { const x = arr[arr.length - 1]; if (x && typeof x === 'object') x.own = OWNER; };
  const ev = (t, what) => { EVENTS.push({ t: +t, what, own: OWNER }); };
  const sfx = (t, k, g = 0) => { SFX.push({ t: +(+t).toFixed(3), k, g, own: OWNER }); };
  const pstate = (t, name, d = .75, prio = 0) => { PTRACK.push({ t, name, d, own: OWNER, prio }); ev(t, 'presenter ' + name); };
  const pdim = (a, b, amt = .45) => { DIMS.push([a, b, amt]); tag(DIMS); };
  const chap = (a, b, k, t) => { CHAPS.push([a, b, k, t]); tag(CHAPS); };
  const capX = (a, b, x) => { CAPX.push([a, b, x]); tag(CAPX); };

  // lazy images: <img data-src> inside a scene get their src only while the scene is on screen
  function lazy(el) { return [...el.querySelectorAll('img[data-src]')]; }
  function scene(layer, a, b, build, up, clock) {
    const el = E('div', 'sc', typeof layer === 'string' ? $(layer) : layer);
    el.style.display = 'none';
    let ctx;
    try { ctx = build ? (build(el) || {}) : {}; } catch (e) { el.remove(); throw e; }
    const inv = clock ? clock.inv : (t => t);
    SC.push({ a, b, el, own: OWNER, imgs: null, up: t => up(inv(t), ctx, el) });
    ev(a, 'scene in'); ev(b, 'scene out');
    return ctx;
  }

  /* ---------------- stage background (always drifting) ---------------- */
  function stageUp(t) {
    $('#grid').style.transform = `translate(${-(t * 7) % 48}px, ${-(t * 4) % 48}px)`;
    $('#grid2').style.transform = `translate(${-(t * 7) % 192}px, ${-(t * 4) % 192}px)`;
    $('#glow').style.transform = `translate(${Math.sin(t * .11) * 160}px, ${Math.cos(t * .08) * 90}px)`;
  }

  /* ---------------- presenter: 'full' (punch-in alternates per cut), 'win' (corner window), 'hide' ---------------- */
  const WIN = { x: 1492, y: 616, w: 380, h: 416, r: 30 };
  const pieceIdx = t => Math.max(0, bsearch(D.PIECES, t + 1e-4, p => p.a));
  const faceAt = t => D.FACES[pieceIdx(t)] || { fx: 990, fy: 300 };
  function geom(name, t) {
    const f = faceAt(t), fx = f.fx, fy = f.fy;
    if (name === 'full') {
      const k = pieceIdx(t), pc = D.PIECES[k], a = pc.a, b = pc.b;
      const z = (pc.z ? 1.12 : 1.0) + 0.025 * clamp((t - a) / Math.max(1.5, b - a));
      let ix = fx - fx * z + (960 - fx) * (z - 1) * 0.8, iy = fy - fy * z;
      ix = clamp(ix, 1920 - 1920 * z, 0); iy = clamp(iy, 1080 - 1080 * z, 0);
      return { x: 0, y: 0, w: 1920, h: 1080, r: 0, s: z, ix, iy, o: 1, fr: 0 };
    }
    const s = .56, g = { x: WIN.x, y: WIN.y, w: WIN.w, h: WIN.h, r: WIN.r, s, ix: WIN.w / 2 - fx * s, iy: WIN.h * .40 - fy * s, o: 1, fr: 1 };
    if (name === 'hide') return { ...g, x: g.x + g.w * .5, y: g.y + g.h * .5, w: 0, h: 0, ix: g.ix - g.w * .5, iy: g.iy - g.h * .5, r: 0, o: 0, fr: 1 };
    return g;
  }
  let PIP = 0;
  function pvUp(t) {
    let cur = 'full', prev = 'full', t0 = -10, d = .75;
    for (const s of PTRACK) { if (s.t > t) break; prev = cur; cur = s.name; t0 = s.t; d = s.d; }
    const p = EZ.io(clamp((t - t0) / d)), A = geom(prev, t), B = geom(cur, t), g = {};
    for (const k in B) g[k] = lerp(A[k], B[k], p);
    PIP = g.fr;
    const el = $('#pv'), img = $('#pvimg');
    css(el, { left: g.x + 'px', top: g.y + 'px', width: g.w + 'px', height: g.h + 'px', borderRadius: g.r + 'px', opacity: g.o,
      boxShadow: `0 30px 70px rgba(0,0,0,${.6 * g.fr}), 0 0 0 ${3 * g.fr}px rgba(var(--lil-rgb),${.6 * g.fr})`, display: g.o < .01 || g.w < 2 ? 'none' : '' });
    img.style.transform = `translate(${g.ix}px,${g.iy}px) scale(${g.s})`;
    let dim = 0; for (const [a, b, amt] of DIMS) dim = Math.max(dim, amt * ENV(t, a, b, .5, .5));
    img.style.filter = dim > .005 ? `brightness(${1 - dim})` : '';
    const f = clamp(Math.round(t * 30), 0, D.PV_FRAMES - 1);
    const src = '../cache/pv/' + String(f).padStart(5, '0') + '.jpg';
    if (img.dataset.f !== src && g.o > .01) { img.dataset.f = src; img.src = src; return img; }
    return null;
  }

  /* ---------------- produto screen window with camera + focus lens (approved V2 behaviour) ---------------- */
  const IW = 3840, IH = 2160;
  function camFor(box, vpW, pad = 1.25, zmax = 3) {
    if (!box) return { x: 0, y: 0, w: IW };
    let w = Math.max(box[2] * pad, box[3] * pad * 16 / 9);
    w = clamp(w, IW / zmax, IW);
    const h = w * 9 / 16; let x = box[0] + box[2] / 2 - w / 2, y = box[1] + box[3] / 2 - h / 2;
    x = clamp(x, 0, IW - w); y = clamp(y, 0, IH - h);
    return { x, y, w };
  }
  function track(kfs, t, init, target, mix) {           // keyframe interpolation that survives interruptions
    let from = init, tgt = init, t0 = -1e9, d = 1, e = EZ.io;
    for (const k of kfs) { if (k.t > t) break; from = mix(from, tgt, e(clamp((k.t - t0) / d))); tgt = target(k, from); t0 = k.t; d = k.d || .8; e = k.e || EZ.io; }
    return mix(from, tgt, e(clamp((t - t0) / d)));
  }
  const mixObj = (a, b, p) => { const o = {}; for (const k in b) o[k] = typeof b[k] === 'number' ? lerp(a[k] ?? b[k], b[k], p) : (p < .5 ? a[k] : b[k]); return o; };
  /* SW(o): o.a/o.b window life; o.rect [x,y,w] or o.rects [{t,x,y,w,d}]; o.shots [{t, src | clip:{dir,n,f0,rate}, title, fade, kick}];
     o.cam [{t, box:[x,y,w,h]|null, view, spot, pad, zmax, d, tag, tagDelay, tagEnd, tagSide}]; o.dims [[a,b]]; o.filter(t); o.up(t,ctx,info);
     o.layer '#back'|'#front'; o.title; o.bare; o.fadeIn/o.fadeOut; o.clock (excerpt clock, ported sections only) */
  function SW(o) {
    const clock = o.clock, inv = clock ? clock.inv : (t => t);
    const wrap = E('div', 'sc', $(o.layer || '#back')); wrap.style.display = 'none';
    const glow = E('div', 'sw-glow', wrap);
    const el = E('div', 'sw' + (o.bare ? ' bare' : ''), wrap);
    if (!o.bare) E('div', 'sw-bar', el, `<i></i><i></i><i></i><span>${o.title || ''}</span>`);
    const vp = E('div', 'sw-vp', el), cam = E('div', 'sw-cam', vp);
    const imgs = o.shots.map(s => { const i = E('img', 'sw-img', cam); i.style.opacity = 0; return i; });
    const extra = E('div', 'sw-extra', cam), spot = E('div', 'sw-spot', cam), dim = E('div', 'sw-dim', vp);
    const tagEl = E('div', 'sw-tag', el);
    const barH = o.bare ? 0 : 40;
    const rects = o.rects || [{ t: -1e9, x: o.rect[0], y: o.rect[1], w: o.rect[2] }];
    const cams = (o.cam || []).slice().sort((a, b) => a.t - b.t);
    const ctx = { el, vp, cam, extra, imgs, tag: tagEl, wrap };
    const ga = clock ? clock.fwd(o.a) : o.a, gb = clock ? clock.clampB(clock.fwd(o.b)) : o.b;
    o.shots.forEach(s => ev(clock ? clock.fwd(s.t) : s.t, 'screen shot'));
    cams.forEach(c => ev(clock ? clock.fwd(c.t) : c.t, 'screen camera'));
    SC.push({ a: ga, b: gb, el: wrap, own: OWNER, release: () => imgs.forEach(i => { if (i.getAttribute('src')) { i.removeAttribute('src'); delete i.dataset.f; } }), up: (tg) => {
      const t = inv(tg);
      const R = track(rects, t, rects[0], k => ({ x: k.x, y: k.y, w: k.w }), mixObj);
      const vpW = R.w, vpH = R.w * 9 / 16;
      const pin = P(t, o.a, o.fadeIn ? .5 : .65, EZ.o5), pout = P(t, o.b - .45, .45, EZ.i), mv = o.fadeIn ? 0 : 1, mo = o.fadeOut ? 0 : 1;
      const ry = (o.ry ?? -3) + .7 * Math.sin(t * .42 + (o.ph || 0)), rx = (o.rx ?? 1.5) + .4 * Math.cos(t * .37);
      css(el, { left: R.x + 'px', top: R.y + 'px', width: vpW + 'px', height: (vpH + barH) + 'px', opacity: pin * (1 - pout),
        transform: `perspective(2600px) translateY(${mv * 80 * (1 - pin) + mo * 50 * pout}px) rotateX(${rx + mv * 9 * (1 - pin)}deg) rotateY(${ry}deg) scale(${1 - mv * .07 * (1 - pin) - mo * .05 * pout})` });
      css(vp, { width: vpW + 'px', height: vpH + 'px' });
      css(glow, { left: (R.x + vpW * .1) + 'px', top: (R.y + vpH * .72) + 'px', width: vpW * .8 + 'px', height: vpH * .5 + 'px', opacity: .9 * pin * (1 - pout) });
      let act = 0; o.shots.forEach((s, i) => { if (t >= s.t) act = i; });
      const bs = el.querySelector('.sw-bar span'), st = o.shots[act].title || o.title || '';
      if (bs && bs.textContent !== st) bs.textContent = st;
      const changed = [];
      o.shots.forEach((s, i) => {
        let op = 0;
        const fd = o.shots[act].fade ?? .4;
        if (i === act) op = P(t, s.t, fd, EZ.o);
        else if (i === act - 1 && t < o.shots[act].t + fd + .05) op = 1;
        imgs[i].style.opacity = op; imgs[i].style.display = op > 0 ? '' : 'none';
        imgs[i].style.transform = i === act ? `scale(${1 + (s.kick ?? .03) * (1 - P(t, s.t, .6, EZ.o))})` : '';
        imgs[i].style.transformOrigin = '50% 50%';
        if (op > 0) {
          let src = s.src;
          if (s.clip) { const fi = clamp(Math.floor((t - s.t) * 30 * (s.clip.rate || 1) + (s.clip.f0 || 0)), 0, s.clip.n - 1); src = s.clip.dir + String(fi).padStart(4, '0') + '.jpg'; }
          if (imgs[i].dataset.f !== src) { imgs[i].dataset.f = src; imgs[i].src = src; changed.push(imgs[i]); }
        }
      });
      if (o.filter) { const fv = o.filter(t); cam.style.filter = fv || ''; }
      const V = track(cams, t, { x: 0, y: 0, w: IW, sx: 0, sy: 0, sw: IW, sh: IH, so: 0 }, (k, from) => {
        const v = camFor(k.view || k.box, vpW, k.pad || 1.3, k.zmax || 3);
        const sb = k.spot ? k.box : null;
        if (sb && from.so < .05) Object.assign(from, { sx: sb[0] - 18, sy: sb[1] - 18, sw: sb[2] + 36, sh: sb[3] + 36 });  // an invisible lens appears in place, never flies in
        return sb ? { ...v, sx: sb[0] - 18, sy: sb[1] - 18, sw: sb[2] + 36, sh: sb[3] + 36, so: 1 } : { ...v, sx: from.sx, sy: from.sy, sw: from.sw, sh: from.sh, so: 0 };
      }, mixObj);
      const k = vpW / V.w;
      cam.style.transform = `translate(${-V.x * k}px,${-V.y * k}px) scale(${k})`;
      css(spot, { left: V.sx + 'px', top: V.sy + 'px', width: V.sw + 'px', height: V.sh + 'px', opacity: V.so, borderWidth: (4 / k) + 'px', borderRadius: (16 / k) + 'px', display: V.so > .01 ? '' : 'none' });
      let kf = null; for (const c of cams) if (c.t <= t) kf = c;
      if (kf && kf.tag && kf.box) {
        const ta = kf.t + (kf.tagDelay ?? .35), tb = kf.tagEnd ?? ((cams[cams.indexOf(kf) + 1] || { t: o.b }).t);
        const a = ENV(t, ta, tb, .3, .2, EZ.back);
        if (tagEl.dataset.txt !== kf.tag) { tagEl.dataset.txt = kf.tag; tagEl.textContent = kf.tag; }
        const bx = (kf.box[0] + kf.box[2] / 2 - V.x) * k, byT = (kf.box[1] - 18 - V.y) * k + barH, byB = (kf.box[1] + kf.box[3] + 18 - V.y) * k + barH;
        const below = kf.tagSide ? kf.tagSide === 'dn' : (byB + 90 < vpH + barH);
        tagEl.className = 'sw-tag ' + (below ? 'dn' : 'up');
        const tw = tagEl.offsetWidth || 300;
        css(tagEl, { left: clamp(bx - tw / 2, 16, vpW - tw - 16) + 'px', top: (below ? byB + 22 : byT - 22 - 54) + 'px', opacity: a, transform: `scale(${.85 + .15 * a})` });
      } else tagEl.style.opacity = 0;
      let dv = 0; for (const [a, b] of (o.dims || [])) dv = Math.max(dv, ENV(t, a, b, .45, .35));
      dim.style.opacity = dv;
      if (o.up) o.up(t, ctx, { V, k, vpW, vpH, barH });
      return changed;
    } });
    return ctx;
  }

  /* ---------------- HUD: chapter lower third + TERMOS X/8 ---------------- */
  let chapEl, termEl;
  const PIECE = 'M0,0 L36,0 C36,0 38,13 50,13 C62,13 64,0 64,0 L100,0 L100,36 C100,36 113,38 113,50 C113,62 100,64 100,64 L100,100 L64,100 C64,100 62,113 50,113 C38,113 36,100 36,100 L0,100 L0,64 C0,64 13,62 13,50 C13,38 0,36 0,36 Z';
  const SERIES_N = () => (D.SERIES || {}).total || ((D.CHAPTERS || {}).steps || []).length || 8;
  function puzzleMap(size, cls, gap = 0) {
    const s = size / 100, n = SERIES_N(), rows = Math.ceil(n / 4); let h = `<svg class="pz ${cls}" width="${4 * size + 3 * gap + 14 * s}" height="${rows * size + (rows - 1) * gap + 14 * s}" viewBox="-2 -2 ${(4 * 100 + 3 * gap / s) + 16} ${(rows * 100 + (rows - 1) * gap / s) + 16}">`;
    for (let i = 0; i < n; i++) { const cx = (i % 4) * (100 + gap / s), cy = Math.floor(i / 4) * (100 + gap / s); h += `<path class="pc" data-i="${i}" transform="translate(${cx},${cy})" d="${PIECE}" stroke-width="2" vector-effect="non-scaling-stroke"/>`; }
    return h + '</svg>';
  }
  const TERM = [];   // [{a, b, n}] TERMOS n/8 visible between a and b
  function hudBuild() {
    chapEl = E('div', '', $('#hud')); chapEl.id = 'chap'; chapEl.innerHTML = '<div class="k"></div><div class="t"></div>';
    termEl = E('div', '', $('#hud')); termEl.id = 'termos';
    termEl.innerHTML = `<div class="lb">${(D.SERIES || {}).label || 'PASSOS'}<b></b></div>` + puzzleMap(22, 'mini');
  }
  function hudUp(t) {
    let c = null; for (const x of CHAPS) if (t >= x[0] && t <= x[1]) c = x;
    if (!c) chapEl.style.opacity = 0;
    else {
      if (chapEl.dataset.k !== c[2] + c[3]) { chapEl.dataset.k = c[2] + c[3]; chapEl.querySelector('.k').textContent = c[2]; chapEl.querySelector('.t').textContent = c[3]; }
      const a = ENV(t, c[0], c[1], .6, .3, EZ.o5);
      css(chapEl, { opacity: Math.min(1, a * 1.6), clipPath: `inset(0 ${100 - 100 * a}% 0 0 round 12px)`, transform: `translateX(${-30 * (1 - a)}px)` });
    }
    let tm = null; for (const x of TERM) if (t >= x.a && t <= x.b) tm = x;
    const ta = tm ? ENV(t, tm.a, tm.b, .3, .3) : 0;
    css(termEl, { opacity: ta, display: ta > 0 ? '' : 'none' });
    if (ta > 0) {
      const lb = termEl.querySelector('.lb b'); const lbl = tm.n + '/' + SERIES_N(); if (lb.textContent !== lbl) lb.textContent = lbl;
      const ps = termEl.querySelectorAll('.pc'), pulse = .5 + .5 * Math.sin(t * 3);
      ps.forEach((p, i) => {
        const done = i < tm.n - 1, cur = i === tm.n - 1;
        p.style.fill = cur ? 'var(--pri)' : done ? 'rgba(var(--pri-rgb),.55)' : 'rgba(var(--lil-rgb),.08)';
        p.style.stroke = cur || done ? 'var(--lil)' : 'rgba(var(--lil-rgb),.4)';
        p.style.filter = cur ? `drop-shadow(0 0 ${3 + 4 * pulse}px rgba(var(--lil-rgb),.8))` : '';
      });
    }
  }

  /* ---------------- captions (short phrases, key word in lilac) ---------------- */
  const capBox = $('#capbox'); let capIdx = -1;
  function capUp(t) {
    let idx = bsearch(D.CAPS, t, c => c.a);
    if (idx >= 0 && !(t < D.CAPS[idx].b)) idx = -1;
    if (idx < 0) { capBox.style.opacity = 0; return; }
    const c = D.CAPS[idx];
    if (idx !== capIdx) { capIdx = idx; capBox.innerHTML = c.w.map((w, j) => `<span class="${j === c.k ? 'k' : ''}">${w}</span>`).join(''); }
    const sp = capBox.children;
    for (let j = 0; j < sp.length; j++) sp[j].style.opacity = t >= c.ws[j] - .04 ? 1 : .42;
    const p = P(t, c.a, .2, EZ.o);
    let cx = lerp(960, 744, PIP);
    for (const [a, b, x] of CAPX) if (t >= a && t < b) cx = x;
    const w = capBox.offsetWidth;
    css(capBox, { left: (cx - w / 2) + 'px', opacity: Math.min(1, p * 1.4), transform: `translateY(${10 * (1 - p)}px)` });
  }

  /* ---------------- words: find spoken phrases ---------------- */
  // find(phrase, from, to): first run of consecutive words matching the phrase (accents/punctuation ignored).
  // Matches the raw transcript word or its caption fix (so 'Banco' finds 'Bancu', 'Assistente' finds 'Assistant').
  function find(phrase, from = 0, to = 1e9) {
    const ns = phrase.split(/\s+/).map(norm).filter(Boolean);
    const W = D.WORDS;
    let i = bsearch(W, from - 1e-6, w => w.s) + 1, raw = null;
    if (i > 0 && W[i - 1].s >= from) i--;
    for (; i < W.length && W[i].s < to; i++) {
      let ok = true;
      for (let k = 0; k < ns.length; k++) { const w = W[i + k]; if (!w || (w.n0 !== ns[k] && w.n !== ns[k])) { ok = false; break; } }
      if (ok) { raw = { a: W[i].s, b: W[i + ns.length - 1].e, i, j: i + ns.length - 1 }; break; }
    }
    // and as the captions show it (the earlier match wins) (fixes applied: 'assistente de código', 'R$ 6 mil', 'assistente de IA')
    for (let k = 0; k < DS.length; k++) {
      const s0 = W[DS[k].i0].s; if (s0 < from) continue; if (s0 >= to || (raw && s0 > raw.a)) break;
      let ok = true;
      for (let m = 0; m < ns.length; m++) if (!DS[k + m] || DS[k + m].n !== ns[m]) { ok = false; break; }
      if (ok) { const e = DS[k + ns.length - 1]; const r = { a: s0, b: W[e.i1].e, i: DS[k].i0, j: e.i1 }; return raw && raw.a <= r.a ? raw : r; }
    }
    return raw;
  }
  // display stream: the caption tokens, each pointing at the raw words it covers
  const DS = [];
  for (let i = 0; i < D.WORDS.length; i++) {
    const w = D.WORDS[i]; if (w.d === '') continue;
    let j = i; while (D.WORDS[j + 1] && D.WORDS[j + 1].d === '') j++;
    (w.d != null ? w.d : w.w).split(/\s+/).map(norm).filter(Boolean).forEach(n => DS.push({ n, i0: i, i1: j }));
  }
  const textBetween = (a, b) => D.WORDS.filter(w => w.s >= a && w.s < b).map(w => w.w).join(' ');

  /* ---------------- excerpt clock (ported V2 sections) ---------------- */
  function excerptClock(id, limitB) {
    const rows = D.PORT[id];
    if (!rows) throw new Error('no excerpt mapping for section ' + id);
    const near = (t, f) => { let best = rows[0], bd = 1e9; for (const r of rows) { const a = f(r, 0), b = f(r, 1); if (t >= a && t < b) return r; const d = Math.min(Math.abs(t - a), Math.abs(t - b)); if (d < bd) { bd = d; best = r; } } return best; };
    const fwd = t => t + near(t, (r, k) => r[k])[2];
    const inv = t => t - near(t, (r, k) => r[k] + r[2])[2];
    return { fwd, inv, clampB: b => Math.min(b, limitB) };
  }

  /* ---------------- sections ---------------- */
  const SECTIONS = {}; D.SECTIONS.forEach((s, k) => { SECTIONS[s.id] = s; s.k = k; });
  const ENTER = {};      // presenter state right after a chapter card
  const OWNCHAP = {};    // sections that declared their own lower thirds
  function makeS(s) {
    const next = D.SECTIONS[s.k + 1];
    const limitB = next ? (next.card ? next.card.in + .45 : s.b + .05) : D.END;
    const S = {
      id: s.id, n: s.n, a: s.a, b: s.b, dur: s.b - s.a, card: s.card, next: next ? next.id : null,
      /** last useful time for a scene of this section: the next chapter card is fully on (or the next section starts) */
      end: limitB,
      /** start time of a spoken phrase inside this section (after `after`, default section start) */
      w(phrase, after) { const r = S.find(phrase, after); return r.a; },
      /** end time of the last word of a spoken phrase */
      we(phrase, after) { const r = S.find(phrase, after); return r.b; },
      find(phrase, after) {
        const from = after != null ? after : s.a - .6;
        const r = find(phrase, from, s.b + .4);
        if (!r) throw new Error(`[${s.id}] phrase not found: "${phrase}"${after != null ? ' after ' + (+after).toFixed(2) : ''} — see transcripts/${String(s.n).padStart(2, '0')}-${s.id}.txt`);
        return r;
      },
      has(phrase, after) { return !!find(phrase, after != null ? after : s.a - .6, s.b + .4); },
      text(a = s.a, b = s.b) { return textBetween(a, b); },
      words() { return D.WORDS.filter(w => w.s >= s.a - .3 && w.s < s.b); },
      scene, SW, sfx, pstate, pdim, capX, puzzleMap,
      /** mark a visual beat inside a long scene (counts for the 12 s rule report: render.mjs --static) */
      beat: (t, what) => ev(t, what || 'beat'),
      present: pstate, dim: pdim,
      chap(a, b, k, t) { OWNCHAP[s.id] = 1; chap(a, b, k, t); },
      enter(state) { ENTER[s.id] = state; },
      box(n, name) { const b = (D.BOX[n] || {})[name]; if (!b) throw new Error(`[${s.id}] no box "${name}" in screen ${n} (see assets/screens/${n}.json)`); return b; },
      scr: n => `assets/screens/${n}.png`,
      /** clocked API for code ported verbatim from the approved excerpt: all times in excerpt (V2) seconds */
      excerpt() {
        const C = excerptClock(s.id, limitB);
        const X = Object.assign({}, window.SA, {
          T: C.fwd, clock: C,
          scene: (layer, a, b, build, up) => scene(layer, C.fwd(a), C.clampB(C.fwd(b)), build, up, C),
          SW: o => SW({ ...o, clock: C }),
          sfx: (t, k, g) => sfx(C.fwd(t), k, g),
          pstate: (t, n, d) => pstate(C.fwd(t), n, d),
          pdim: (a, b, amt) => pdim(C.fwd(a), C.clampB(C.fwd(b)), amt),
          chap: (a, b, k, t) => { OWNCHAP[s.id] = 1; chap(C.fwd(a), Math.min(C.clampB(C.fwd(b)), s.b), k, t); },
          capX: (a, b, x) => capX(C.fwd(a), C.fwd(b), x),
        });
        return X;
      },
    };
    S.K = window.SA.K;
    return S;
  }
  function section(id, fn) {
    const s = SECTIONS[id];
    if (!s) { ERR.push({ id, msg: 'unknown section id' }); console.error('SECTION ' + id + ': unknown id'); return; }
    if (s.built) { ERR.push({ id, msg: 'registered twice' }); return; }
    s.built = true;
    const S = makeS(s), mark = { sc: SC.length, el: [...document.querySelectorAll('.sc')].length };
    OWNER = id;
    try { fn(S); }
    catch (e) {
      // roll back whatever this section registered, so one broken section never breaks the others
      for (const arr of [SC, SFX, PTRACK, DIMS, CAPX, CHAPS, EVENTS]) for (let i = arr.length - 1; i >= 0; i--) if (arr[i].own === id) { if (arr[i].el) arr[i].el.remove(); arr.splice(i, 1); }
      delete ENTER[id]; delete OWNCHAP[id];
      ERR.push({ id, msg: e.message }); console.error('SECTION ' + id + ': ' + e.message);
    }
    OWNER = null;
  }

  /* ---------------- seek ---------------- */
  let built = false;
  async function seek(t) {
    if (!built) { hudBuild(); PTRACK.sort((x, y) => x.t - y.t || x.prio - y.prio); built = true; }
    stageUp(t);
    const pending = [];
    const pi = pvUp(t); if (pi) pending.push(pi);
    for (const s of SC) {
      const vis = t >= s.a && t <= s.b;
      if (!vis) {
        if (s.el.style.display !== 'none') { s.el.style.display = 'none'; if (s.release) s.release(); if (s.imgs) s.imgs.forEach(i => { i.removeAttribute('src'); }); }
        continue;
      }
      if (s.el.style.display === 'none') {
        s.el.style.display = '';
        if (!s.imgs) s.imgs = lazy(s.el);
        s.imgs.forEach(i => { if (!i.getAttribute('src')) { i.src = i.dataset.src; pending.push(i); } });
      }
      const r = s.up(t);
      if (Array.isArray(r)) pending.push(...r);
    }
    hudUp(t); capUp(t);
    await Promise.all(pending.map(i => i.decode().catch(() => {})));
    return true;
  }
  window.SA = { D, $, E, clamp, lerp, EZ, P, ENV, fmt, css, norm, scene, SW, sfx, SFX, pstate, pdim, chap, capX, CAPX, TERM, puzzleMap, PIECE, WIN,
    faceAt, PIPv: () => PIP, find, section, SECTIONS, ENTER, OWNCHAP, ERR, EVENTS, SC, PTRACK, CHAPS, ev, IW, IH, camFor,
    setOwner: o => { OWNER = o; } };
  window.seek = seek;
})();
