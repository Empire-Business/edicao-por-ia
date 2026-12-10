/* Kit: the approved V2 building blocks as reusable components. SHARED FILE: section authors do not edit.
   All times are absolute seconds on the full timeline — get them from the speech with S.w('frase') / S.we('frase').
   Every component returns its ctx; layer defaults to '#back' (under the presenter window) unless noted.
   '#back' is HIDDEN behind the presenter while he is full screen: put him in the window first (S.present(t, 'win'))
   or pass layer: '#front' for an overlay on top of the full presenter.
   Components fit their text to their box; render.mjs --check verifies. */
(function () {
  const { $, E, clamp, lerp, EZ, P, ENV, fmt, css, scene, SW, sfx, pdim, D, ev } = window.SA;
  const K = {};
  const PERSON = `<svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="32" r="19"/><path d="M14 94 C14 66 31 56 50 56 C69 56 86 66 86 94 Z"/></svg>`;
  window.SA.PERSON = PERSON;
  const esc = s => String(s).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
  // shrink an element's font until its content fits (measured once, on the first visible frame, fonts loaded)
  function fitText(el, maxW, maxH, minPx = 14) {
    let fs = parseFloat(getComputedStyle(el).fontSize);
    // single-line fits are measured shrink-to-fit (a block is as wide as its parent, whatever its text)
    const inl = maxH == null && getComputedStyle(el).display === 'block', d0 = el.style.display;
    if (inl) el.style.display = 'inline-block';
    for (let i = 0; i < 40 && fs > minPx; i++) {
      const okW = maxW == null || el.scrollWidth <= maxW + .5, okH = maxH == null || el.scrollHeight <= maxH + .5;
      if (okW && okH) break;
      fs = Math.max(minPx, fs * .95); el.style.fontSize = fs + 'px';
    }
    if (inl) el.style.display = d0;
    return fs;
  }
  K.fitText = fitText;

  /* ---------- títulos das janelas: "screen_titles" no config.json ---------- */
  const TITLES = D.TITLES || {};
  K.TITLES = TITLES;

  /* =====================================================================================================
     K.screen — real produto screen in the floating window, camera + focus lens + tag (approved V2).
     shots: [{t, n:'05'} | {t, src:'assets/..png'} | {t, clip:{dir:'assets/clips/c06/', n:120, f0:0, rate:1}}, title?, fade?, kick?]
     cam:   [{t, box:'fila de conversas' | [x,y,w,h] | null, n?, spot?, tag?, pad?, zmax?, d?, tagDelay?, tagEnd?, tagSide?}]
            named boxes come from assets/screens/NN.json of the shot on screen at t (or of `n`).
     rect [x,y,w] (default [80,120,1320], beside the presenter window) or rects [{t,x,y,w,d}]; dims [[a,b]]; sfx:false to mute.
     ===================================================================================================== */
  K.screen = function (o) {
    const shots = o.shots.map(s => {
      const r = { ...s };
      if (s.n) { r.src = `assets/screens/${s.n}.png`; r.title = s.title || TITLES[s.n] || o.title; }
      return r;
    });
    const shotAt = t => { let k = 0; shots.forEach((s, i) => { if (t >= s.t) k = i; }); return o.shots[k]; };
    const cam = (o.cam || []).map(c => {
      const r = { ...c };
      if (typeof c.box === 'string') {
        const n = c.n || shotAt(c.t + 1e-3).n;
        const b = (D.BOX[n] || {})[c.box];
        if (!b) throw new Error(`K.screen: no box "${c.box}" in screen ${n} (assets/screens/${n}.json)`);
        r.box = b;
      }
      return r;
    });
    const ctx = SW({ ...o, rect: o.rect || (o.rects ? undefined : [80, 120, 1320]), shots, cam });
    if (o.sfx !== false) {
      sfx(o.a + .05, 'whoosh', -8);
      shots.slice(1).forEach(s => sfx(s.t + .02, 'swish', -12));
      cam.filter(c => c.spot && c.t > o.a + .2).forEach(c => sfx(c.t + .05, 'tick', -11));
    }
    return ctx;
  };

  /* =====================================================================================================
     K.number — giant counting number (counts up from `from` to `value` starting at `at`).
     {a, b, value, at?, from=0, dur=.8, prefix:'R$'?, suffix:' mil'?, unit:'/mês'?, label:'contatos', x=80, y=178, w=1320,
      size=236, color='var(--paper)', decimals=0, layer}
     ===================================================================================================== */
  K.number = function (o) {
    const at = o.at ?? o.a + .1, dur = o.dur ?? .8, size = o.size || 236, dec = o.decimals || 0;
    const show = v => dec ? v.toFixed(dec).replace('.', ',') : fmt(v);
    return scene(o.layer || '#back', o.a, o.b, el => {
      el.innerHTML = `<div class="abs kn" style="left:${o.x ?? 80}px;width:${o.w || 1320}px;top:${o.y ?? 178}px;text-align:center;transform-origin:50% 50%">
        <div class="knr" style="white-space:nowrap;font-weight:800;font-size:${size}px;line-height:.92;letter-spacing:-.045em;color:${o.color || 'var(--paper)'}">
          ${o.prefix ? `<span style="font-size:${size * .36}px;color:var(--lil);vertical-align:top;line-height:1.5;letter-spacing:0;margin-right:.08em">${o.prefix}</span>` : ''}<span class="knv">${show(o.from || 0)}</span>${o.suffix ? `<span>${o.suffix}</span>` : ''}${o.unit ? `<span class="mono" style="font-size:${size * .22}px;color:var(--lil);font-weight:700;margin-left:.2em;letter-spacing:.05em">${o.unit}</span>` : ''}</div>
        ${o.label ? `<div class="kick" style="font-size:34px;margin-top:6px;${o.labelColor ? 'color:' + o.labelColor : ''}">${o.label}</div>` : ''}</div>`;
      sfx(at, 'count', -8); sfx(at + dur * .9, 'thump', -7); ev(at, 'number');
      return { g: el.querySelector('.kn'), r: el.querySelector('.knr'), v: el.querySelector('.knv') };
    }, (t, c) => {
      if (!c.fit) { c.fit = 1; fitText(c.r, (o.w || 1320) - 20); }
      const out = P(t, o.b - .3, .3, EZ.i), a = P(t, at - .1, .45, EZ.back2);
      css(c.g, { opacity: a * (1 - out), transform: `scale(${.85 + .15 * a})` });
      const v = (o.from || 0) + (o.value - (o.from || 0)) * P(t, at, dur, EZ.o5);
      c.v.textContent = show(dec ? v : Math.round(v));
    });
  };

  /* =====================================================================================================
     K.term — dictionary term card (paper), like "banco de dados · a memória" / "fila priorizada".
     {a, b, kicker:'termo 2/8 · …', word:'entrada do lead', syl:'en·tra·da do lead', cls:'s.m.', def:'onde o lead nasce.', def2:'…',
      at:{word, syl, def, def2} (times; defaults spread after a), art:'db'|'queue'|'doors'|'html string'|null, x=110, y=176, w=1320, h=560}
     ===================================================================================================== */
  const ART = {
    db: `<svg class="abs" style="left:60px;top:110px;overflow:visible" width="300" height="340" viewBox="0 0 300 340">
        <path d="M30,60 L30,270 A120,40 0 0 0 270,270 L270,60" fill="#FFFFFF" stroke="var(--ink)" stroke-width="5"/>
        <rect class="kt-lvl" x="34" y="200" width="232" height="72" fill="var(--lil)"/>
        <path d="M30,130 A120,40 0 0 0 270,130" fill="none" stroke="var(--ink)" stroke-width="3" opacity=".35"/>
        <path d="M30,200 A120,40 0 0 0 270,200" fill="none" stroke="var(--ink)" stroke-width="3" opacity=".35"/>
        <ellipse cx="150" cy="60" rx="120" ry="40" fill="var(--paper)" stroke="var(--ink)" stroke-width="5"/></svg>`,
    queue: `<div class="abs" style="left:50px;top:90px;width:280px;height:300px">${[0, 1, 2, 3].map(i => `<div class="abs kt-b" style="left:40px;top:${i * 72}px;width:240px;height:58px;border-radius:16px 16px 16px 4px;background:#FFFFFF;box-shadow:0 6px 14px rgba(var(--ink-rgb),.12);display:flex;align-items:center;gap:12px;padding-left:16px">
          <i style="width:30px;height:30px;border-radius:50%;background:var(--line);flex:none"></i><i style="width:${110 - i * 14}px;height:9px;border-radius:5px;background:var(--line)"></i></div>
          <div class="abs" style="left:-8px;top:${i * 72 + 9}px;width:40px;height:40px;border-radius:50%;background:var(--pri);color:var(--paper);font-weight:800;font-size:22px;display:flex;align-items:center;justify-content:center">${i + 1}</div>`).join('')}</div>`,
    doors: `<svg class="abs" style="left:40px;top:120px;overflow:visible" width="340" height="320" viewBox="0 0 340 320">
        ${[0, 1, 2, 3].map(i => `<rect x="${10 + i * 82}" y="10" width="62" height="90" rx="10" fill="#FFFFFF" stroke="var(--ink)" stroke-width="4"/><path class="kt-dl" d="M${41 + i * 82} 104 C ${41 + i * 82} 180, 170 170, 170 236" fill="none" stroke="var(--pri)" stroke-width="5" stroke-linecap="round" pathLength="1" stroke-dasharray="1"/>`).join('')}
        <rect x="110" y="236" width="120" height="74" rx="14" fill="var(--pri)"/><circle cx="148" cy="262" r="12" fill="var(--paper)"/><rect x="168" y="254" width="44" height="8" rx="4" fill="var(--paper)"/><rect x="168" y="270" width="30" height="8" rx="4" fill="var(--lil)"/></svg>`,
  };
  K.term = function (o) {
    const x = o.x ?? 110, y = o.y ?? 176, w = o.w || 1320, h = o.h || 560, artW = o.art ? 420 : 0, tw = w - artW - 116;
    const at = Object.assign({ word: o.a + .25, syl: o.a + .55, def: o.a + 1.0, def2: o.a + 1.6 }, o.at || {});
    return scene(o.layer || '#back', o.a, o.b, el => {
      el.innerHTML = `<div class="abs paper kt" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;overflow:hidden">
        <div class="abs" style="left:58px;top:52px;width:${tw}px">
          <div class="mono" style="font-size:19px;color:var(--pri);font-weight:700;white-space:nowrap">${o.kicker || ''}</div>
          <div class="kt-w" style="font-weight:800;font-size:${o.size || 104}px;line-height:1.05;letter-spacing:-.035em;margin-top:16px;white-space:nowrap">${o.word}</div>
          ${o.syl ? `<div class="mono kt-s" style="font-size:22px;color:var(--ink-soft);margin-top:16px;letter-spacing:.08em;text-transform:none;white-space:nowrap">${o.syl}${o.cls ? ` <i style="font-family:VFMain;font-style:italic;letter-spacing:0">${o.cls}</i>` : ''}</div>` : ''}
          ${o.def ? `<div class="kt-d1" style="font-weight:800;font-size:66px;line-height:1.05;margin-top:36px;color:var(--pri)">${o.def}</div>` : ''}
          ${o.def2 ? `<div class="kt-d2" style="font-weight:600;font-size:46px;line-height:1.18;margin-top:10px">${o.def2}</div>` : ''}
        </div>
        ${o.art ? `<div class="abs" style="left:${w - artW}px;top:0;width:${artW}px;height:${h}px;background:var(--paper2)">${ART[o.art] || o.art}</div>` : ''}</div>`;
      sfx(o.a + .15, 'card', -5); ev(at.def, 'term def'); if (o.def2) ev(at.def2, 'term def2');
      return { c: el.querySelector('.kt'), w: el.querySelector('.kt-w'), s: el.querySelector('.kt-s'), d1: el.querySelector('.kt-d1'), d2: el.querySelector('.kt-d2'),
        lvl: el.querySelector('.kt-lvl'), qb: [...el.querySelectorAll('.kt-b')], dl: [...el.querySelectorAll('.kt-dl')] };
    }, (t, c) => {
      if (!c.fit) {
        c.fit = 1; fitText(c.w, tw);
        const box = c.c.querySelector('.abs'); const avail = h - 52 - 40;
        for (const d of [c.d2, c.d1]) if (d && box.scrollHeight > avail) fitText(d, tw, Math.max(30, d.scrollHeight - (box.scrollHeight - avail)), 26);
      }
      const a = P(t, o.a + .15, .6, EZ.o5), out = P(t, o.b - .5, .3, EZ.i);
      css(c.c, { opacity: a * (1 - out), transform: `translateY(${60 * (1 - a) - 40 * out}px) rotate(${-1 * (1 - a)}deg) scale(${1 - .04 * out})` });
      const wa = P(t, at.word, .5, EZ.o5);
      css(c.w, { opacity: .25 + .75 * wa, transform: `translateX(${-24 * (1 - wa)}px)` });
      if (c.s) c.s.style.opacity = P(t, at.syl, .4);
      if (c.d1) { const d1 = P(t, at.def, .45, EZ.back); css(c.d1, { opacity: P(t, at.def, .2), transform: `scale(${.9 + .1 * d1})`, transformOrigin: '0 50%' }); }
      if (c.d2) { const d2 = P(t, at.def2, .6, EZ.o); css(c.d2, { opacity: d2, clipPath: `inset(0 ${100 - 100 * d2}% 0 0)` }); }
      if (c.lvl) { const l = P(t, o.a + .4, 3, EZ.io); c.lvl.setAttribute('y', 270 - 200 * l); c.lvl.setAttribute('height', 2 + 200 * l); }
      if (c.qb.length) { const sh = [2, 0, 3, 1], s = P(t, at.def, .9, EZ.io); c.qb.forEach((b, i) => css(b, { top: lerp(sh[i] * 72, i * 72, s) + 'px' })); }
      c.dl.forEach((p, i) => { p.style.strokeDashoffset = 1 - P(t, at.def + i * .12, .5, EZ.o); });
    });
  };

  /* =====================================================================================================
     K.chips — numbered list, each item lights up when it is named (the "5 itens principais" column).
     {a, b, items:[{text, t}], kicker?, x=1452, y=156, w=420, numbered=true, layer}
     ===================================================================================================== */
  K.chips = function (o) {
    const x = o.x ?? 1452, y = o.y ?? 156, w = o.w || 420;
    return scene(o.layer || '#back', o.a, o.b, el => {
      el.innerHTML = `<div class="abs kc" style="left:${x}px;top:${y}px;width:${w}px">
        ${o.kicker ? `<div class="kick" style="font-size:20px;margin-bottom:14px;white-space:nowrap">${o.kicker}</div>` : ''}
        ${o.items.map((it, i) => `<div class="k-chip">${o.numbered === false ? '' : `<b>${i + 1}</b>`}<span>${it.text}</span></div>`).join('')}</div>`;
      sfx(o.a + .15, 'tick', -12); o.items.forEach(it => { sfx(it.t, 'pop', -12); ev(it.t, 'chip'); });
      return { r: el.querySelector('.kc'), cs: [...el.querySelectorAll('.k-chip')] };
    }, (t, c) => {
      if (!c.fit) { c.fit = 1; c.cs.forEach(ch => { const sp = ch.querySelector('span'); fitText(sp, w - (o.numbered === false ? 40 : 96)); }); }
      const out = P(t, o.b - .35, .3, EZ.i);
      c.r.style.opacity = 1 - out;
      const curI = o.items.reduce((k, it, i) => (it.t - .05 <= t ? i : k), -1);
      c.cs.forEach((ch, i) => {
        const a = P(t, o.a + .15 + i * .09, .35, EZ.back), lit = P(t, o.items[i].t - .05, .2, EZ.o), cur = i === curI ? 1 : 0;
        css(ch, { opacity: a, transform: `translateX(${60 * (1 - a) - 10 * cur}px) scale(${1 + .04 * cur})`, background: cur ? 'var(--pri)' : lit ? 'rgba(var(--pri-rgb),.35)' : 'rgba(var(--ink-rgb),.85)',
          borderColor: lit ? 'var(--lil)' : 'rgba(var(--lil-rgb),.4)' });
        const b = ch.querySelector('b'); if (b) { b.style.background = lit ? 'var(--lil)' : 'var(--ink3)'; b.style.color = lit ? 'var(--ink)' : 'var(--lil)'; }
      });
    });
  };

  /* =====================================================================================================
     K.prompt — prompt terminal card with "PAUSE PARA COPIAR" (approved banco design). Text is written, not read.
     {a, b, label:'DICA DE PROMPT 2/8 · ENTRADA DO LEAD', text:[paragraphs], hl:[words in lilac], strong:[phrases in white],
      note:'cole no <b>assistente de código</b> · numa <b>pasta de projeto vazia</b>', marks:[t0, t1] (light each <b> of the note at t),
      reveal=2.1 (s to type in), pauseAt (default a + .5 + reveal), size (max font px, default 40; long prompts shrink to fit), layer}
     The ring fills from pauseAt to the end. Keep the card on until the chapter card covers it (b: S.end).
     The pause panel sits top-right above the presenter corner window, so the presenter can stay in 'win'.
     ===================================================================================================== */
  K.prompt = function (o) {
    const reveal = o.reveal ?? 2.1, t0 = o.a + .5, pauseAt = o.pauseAt ?? t0 + reveal + .3;
    const words = (o.hl || []).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const strong = (o.strong || []).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const hl = p => { let s = esc(p); if (words.length) s = s.replace(new RegExp(`\\b(${words.join('|')})\\b`, 'g'), '<b style="color:var(--lil)">$&</b>');
      if (strong.length) s = s.replace(new RegExp(`(${strong.join('|')})`, 'g'), '<b style="color:#FFFFFF">$&</b>'); return s; };
    const note = o.note ?? (D.PROMPT_NOTE || 'cole no <b>seu assistente de código</b>');
    return scene(o.layer || '#back', o.a, o.b, el => {
      el.innerHTML = `
      <div class="abs kq" style="left:78px;top:112px;width:1364px;height:808px;border-radius:24px;background:var(--ink);border:1.5px solid rgba(var(--lil-rgb),.35);box-shadow:0 60px 130px rgba(0,0,0,.65);overflow:hidden">
        <div style="height:70px;display:flex;align-items:center;gap:18px;padding:0 26px;background:var(--ink2);border-bottom:1px solid rgba(var(--lil-rgb),.2)">
          <span class="kq-l" style="padding:8px 16px;border-radius:10px;background:var(--lil);color:var(--ink);font-weight:800;font-size:24px;letter-spacing:.02em;white-space:nowrap">${o.label}</span>
          <span class="mono kq-n" style="margin-left:auto;font-size:17px;color:var(--mut);font-weight:600;letter-spacing:.1em;text-transform:none;white-space:nowrap">${note.replace(/<b>/g, '<b style="color:var(--paper);padding:2px 8px;border-radius:6px">')}</span></div>
        <div class="kq-b k-prompt-body" style="position:absolute;left:44px;right:44px;top:100px;bottom:24px;font-family:VFMono;font-size:${o.size || 40}px;line-height:1.5;color:var(--paper2);font-weight:450">
          ${o.text.map(p => `<p>${hl(p)}</p>`).join('')}</div>
        <div class="abs kq-s" style="left:0;right:0;height:3px;background:var(--lil);box-shadow:0 0 24px 6px rgba(var(--lil-rgb),.6)"></div>
      </div>
      <div class="abs kq-p" style="left:1476px;top:120px;width:400px;text-align:center">
        <svg width="250" height="250" viewBox="0 0 250 250" style="display:block;margin:0 auto">
          <circle cx="125" cy="125" r="104" fill="var(--ink2)" stroke="rgba(var(--lil-rgb),.2)" stroke-width="12"/>
          <circle class="kq-r" cx="125" cy="125" r="104" fill="none" stroke="var(--lil)" stroke-width="12" stroke-linecap="round" pathLength="1" stroke-dasharray="1" transform="rotate(-90 125 125)"/>
          <rect x="88" y="78" width="24" height="94" rx="6" fill="var(--paper)"/><rect x="138" y="78" width="24" height="94" rx="6" fill="var(--paper)"/></svg>
        <div style="font-weight:800;font-size:50px;line-height:1.05;margin-top:30px">PAUSE PARA<br><span style="color:var(--lil)">COPIAR</span></div>
        <div class="mono" style="font-size:18px;color:var(--mut);font-weight:600;margin-top:18px;letter-spacing:.12em;text-transform:none">o prompt completo está na tela</div></div>`;
      sfx(o.a + .17, 'whoosh', -7); sfx(t0 + .05, 'type', -14); sfx(pauseAt + .05, 'chime', -6);
      (o.marks || []).forEach(m => sfx(m, 'tick', -10)); ev(t0 + reveal, 'prompt written'); ev(pauseAt, 'pause panel');
      return { c: el.querySelector('.kq'), body: el.querySelector('.kq-b'), scan: el.querySelector('.kq-s'), n: el.querySelector('.kq-n'), l: el.querySelector('.kq-l'),
        bs: [...el.querySelectorAll('.kq-n b')], p: el.querySelector('.kq-p'), ring: el.querySelector('.kq-r') };
    }, (t, c) => {
      if (!c.fit) { c.fit = 1; fitText(c.body, null, c.body.clientHeight, 16); const room = 1364 - 52 - c.l.offsetWidth - 18; if (c.n.offsetWidth > room) fitText(c.n, room, null, 11); }
      const a = P(t, o.a + .17, .65, EZ.o5), out = P(t, o.b - .35, .35, EZ.i);
      css(c.c, { opacity: a * (1 - out), transform: `translateY(${70 * (1 - a)}px) scale(${.96 + .04 * a - .03 * out})` });
      const rv = P(t, t0, reveal, EZ.io);
      c.body.style.clipPath = `inset(0 0 ${100 - 100 * rv}% 0)`;
      css(c.scan, { top: (100 + c.body.clientHeight * rv) + 'px', opacity: rv > 0 && rv < 1 ? 1 : 0 });
      (o.marks || []).forEach((m, i) => { if (c.bs[i]) c.bs[i].style.background = `rgba(var(--pri-rgb),${ENV(t, m, m + 2.6, .2, .4)})`; });
      const pa = P(t, pauseAt, .55, EZ.back);
      css(c.p, { opacity: pa * (1 - out), transform: `scale(${(.7 + .3 * pa) * (1 + .02 * Math.sin(t * 3.2) * pa)})` });
      c.ring.style.strokeDashoffset = 1 - P(t, pauseAt + .1, Math.max(1, o.b - .5 - pauseAt), EZ.lin);
    });
  };

  /* =====================================================================================================
     K.price — price / comparison cards entering one by one.
     {a, b, items:[{name, price, unit, note, t, tone:'bad'|'good'|null}], kicker?, foot:'preços de tabela em DD/MM/AAAA · …',
      mark:{t, text:'POR USUÁRIO'} (stamp over the units), x=100, y=230, w=430 per card (320 if 4+), gap=30, layer}
     Up to 3 cards fit beside the presenter window (x < 1450); 4 cards need the presenter full-hidden or layer '#front'.
     ===================================================================================================== */
  K.price = function (o) {
    const x = o.x ?? 100, y = o.y ?? 230, cw = o.w || (o.items.length > 3 ? 320 : 430), gap = o.gap ?? 30, n = o.items.length;
    const totalW = n * cw + (n - 1) * gap;
    return scene(o.layer || '#back', o.a, o.b, el => {
      el.innerHTML = (o.kicker ? `<div class="abs kick" style="left:${x}px;top:${y - 52}px;font-size:22px;white-space:nowrap">${o.kicker}</div>` : '') +
        o.items.map((it, i) => {
          const bad = it.tone === 'bad', good = it.tone === 'good';
          return `<div class="abs kp ${good ? 'inkcard' : 'paper'}" style="left:${x + i * (cw + gap)}px;top:${y}px;width:${cw}px;padding:30px 34px 32px;${good ? 'border-color:var(--lil)' : ''}">
          <div class="kp-n" style="font-weight:800;font-size:46px;line-height:1.05;white-space:nowrap;color:${good ? 'var(--paper)' : 'var(--ink)'}">${it.name}</div>
          <div style="height:3px;background:${good ? 'var(--pri)' : 'var(--paper2)'};margin:18px 0 20px"></div>
          <div class="kp-p" style="font-weight:800;font-size:96px;line-height:1;letter-spacing:-.03em;white-space:nowrap;color:${bad ? 'var(--bad)' : good ? 'var(--lil)' : 'var(--pri)'}">${it.price}</div>
          ${it.unit ? `<div class="kp-u mono" style="display:inline-block;margin-top:18px;font-size:22px;font-weight:700;letter-spacing:.08em;padding:6px 10px;border-radius:8px;white-space:nowrap;color:${good ? 'var(--paper)' : 'var(--ink-soft)'}">${it.unit}</div>` : ''}
          ${it.note ? `<div class="kp-o" style="margin-top:12px;font-weight:600;font-size:28px;line-height:1.2;color:${good ? 'var(--mut)' : 'var(--ink-soft)'}">${it.note}</div>` : ''}</div>`;
        }).join('') +
        (o.foot ? `<div class="abs mono kp-f" style="left:${x}px;top:${y + 470}px;width:${totalW}px;font-size:19px;color:var(--mut);font-weight:600;letter-spacing:.08em;text-transform:none">${o.foot}</div>` : '') +
        (o.mark ? `<div class="abs k-stamp kp-m" style="left:${x + totalW / 2 - 260}px;top:${y + 250}px;font-size:58px;transform:rotate(-6deg)">${o.mark.text}</div>` : '');
      o.items.forEach(it => { sfx(it.t, 'card', -7); ev(it.t, 'price card'); }); if (o.mark) { sfx(o.mark.t, 'stamp', -5); ev(o.mark.t, 'stamp'); }
      return { cs: [...el.querySelectorAll('.kp')], f: el.querySelector('.kp-f'), m: el.querySelector('.kp-m'), us: [...el.querySelectorAll('.kp-u')] };
    }, (t, c) => {
      if (!c.fit) { c.fit = 1; c.cs.forEach(cd => ['.kp-n', '.kp-p', '.kp-u'].forEach(s => { const e = cd.querySelector(s); if (e) fitText(e, cw - 68); })); if (c.m) c.m.style.left = (x + totalW / 2 - c.m.offsetWidth / 2) + 'px'; }
      const out = P(t, o.b - .35, .3, EZ.i);
      c.cs.forEach((cd, i) => { const a = P(t, o.items[i].t, .5, EZ.back); css(cd, { opacity: a * (1 - out), transform: `translateY(${50 * (1 - a)}px) rotate(${(i % 2 ? 1 : -1) * (1 - a)}deg)` }); });
      if (c.f) c.f.style.opacity = P(t, o.items[0].t + .6, .4) * (1 - out);
      if (o.mark) {
        const s = P(t, o.mark.t, .3, EZ.back2);
        css(c.m, { opacity: s * (1 - out), transform: `rotate(-6deg) scale(${1.6 - .6 * s})` });
        c.us.forEach(u => { u.style.background = `rgba(var(--red-rgb),${.25 * ENV(t, o.mark.t, o.b, .2, .3)})`; });
      }
    });
  };

  /* =====================================================================================================
     K.split — side by side (BAGUNÇA x FILA EM ORDEM). Each side: {label, n:'05', box:[x,y,w,h] (crop of the 4K screen)
     | html:'…', stamp:{text, t, tone:'red'|'lil'}, t (enter)}. {a, b, left, right, x=120, y=170, w=550, h=717, gap=72, layer}
     ===================================================================================================== */
  K.split = function (o) {
    const x = o.x ?? 120, y = o.y ?? 170, w = o.w || 550, h = o.h || 717, gap = o.gap ?? 72;
    const side = (sd, i) => {
      const left = x + i * (w + gap);
      let inner = sd.html || '';
      if (sd.n) { const b = sd.box || [0, 0, 3840, 2160], k = w / b[2]; inner = `<img data-src="assets/screens/${sd.n}.png" class="abs" style="width:${3840 * k}px;left:${-b[0] * k}px;top:${-b[1] * k}px">`; }
      const st = sd.stamp ? `<div class="abs k-stamp ksp-st" style="z-index:20;left:${w / 2}px;top:${h * .3}px;transform:translateX(-50%) rotate(-8deg);${sd.stamp.tone === 'lil' ? 'border-color:var(--pri);color:var(--ink);background:var(--lil);font-size:44px' : ''}">${sd.stamp.text}</div>` : '';
      return `<div class="abs ksp" style="left:${left}px;top:${y}px;width:${w}px">
        ${sd.label ? `<div class="abs kick" style="left:0;top:-46px;font-size:22px;white-space:nowrap;${i ? '' : 'color:var(--mut)'}">${sd.label}</div>` : ''}
        <div class="k-split-panel" style="width:${w}px;height:${h}px;background:${sd.bg || '#fff'};${i ? 'box-shadow:0 50px 110px rgba(0,0,0,.55), 0 0 0 2px rgba(var(--lil-rgb),.45)' : ''}">${inner}</div>${st}</div>`;
    };
    return scene(o.layer || '#back', o.a, o.b, el => {
      el.innerHTML = side(o.left, 0) + side(o.right, 1);
      const sides = [o.left, o.right];
      sides.forEach((sd, i) => { sfx(sd.t ?? (o.a + .1 + i * .4), 'whoosh', -9); ev(sd.t ?? (o.a + .1 + i * .4), 'split side'); if (sd.stamp) { sfx(sd.stamp.t, 'stamp', -5); ev(sd.stamp.t, 'stamp'); } });
      return { s: [...el.querySelectorAll('.ksp')], st: [...el.querySelectorAll('.ksp')].map(e => e.querySelector('.ksp-st')), sides };
    }, (t, c) => {
      const out = P(t, o.b - .45, .45, EZ.i);
      c.s.forEach((e, i) => {
        const sd = c.sides[i], a = P(t, sd.t ?? (o.a + .1 + i * .4), .65, EZ.o5);
        css(e, { opacity: a * (1 - out), transform: `translate(${(i ? 160 : -160) * (1 - a)}px, 0)` });
        if (c.st[i]) { const s = P(t, sd.stamp.t, .35, EZ.back2); css(c.st[i], { opacity: s, transform: `translateX(-50%) rotate(-8deg) scale(${1.6 - .6 * s})` }); }
      });
    });
  };

  /* =====================================================================================================
     K.headline — big words over the presenter (darkens him a little): "A organização / das conversas".
     {a, b, lines:[{text, t, color?}], x=110, y=330, size=96, side:'left'|'right', dim=.38, layer='#front'}
     ===================================================================================================== */
  K.headline = function (o) {
    const right = o.side === 'right', size = o.size || 96;
    if (o.dim !== 0) pdim(o.a, o.b, o.dim ?? .38);
    return scene(o.layer || '#front', o.a, o.b, el => {
      el.innerHTML = `<div class="abs kh-s" style="${right ? 'left:1020px' : 'left:0'};top:0;width:900px;height:1080px;background:linear-gradient(${right ? 270 : 90}deg, rgba(var(--night-rgb),.7), transparent)"></div>
        <div class="abs kh" style="${right ? `right:${o.x ?? 110}px;text-align:right` : `left:${o.x ?? 110}px`};top:${o.y ?? 330}px;max-width:${o.w || 1100}px;font-weight:800;font-size:${size}px;line-height:1.02;letter-spacing:-.02em">
        ${o.lines.map(l => `<div class="khl" style="white-space:nowrap;padding-bottom:.14em;margin-bottom:-.14em;${l.color ? 'color:' + l.color : ''}">${l.text}</div>`).join('')}</div>`;
      o.lines.forEach(l => { sfx(l.t, 'pop', -9); ev(l.t, 'headline line'); });
      return { s: el.querySelector('.kh-s'), box: el.querySelector('.kh'), w: [...el.querySelectorAll('.khl')] };
    }, (t, c) => {
      if (!c.fit) { c.fit = 1; c.w.forEach(l => fitText(l, o.w || 1100)); }
      const out = P(t, o.b - .35, .3, EZ.i);
      c.s.style.opacity = ENV(t, o.a, o.b, .4, .3);
      o.lines.forEach((l, i) => { const a = P(t, l.t, .45, EZ.o5); css(c.w[i], { opacity: a * (1 - out), transform: `translateY(${40 * (1 - a)}px)`, clipPath: `inset(0 0 ${100 - 100 * a}% 0)` }); });
    });
  };

  /* =====================================================================================================
     K.side — side ink card with stacked rows (kicker + big title): "o sistema PRIORIZA SOZINHO · e a ORDEM CONFIGURÁVEL".
     {a, b, rows:[{kicker, title (html ok), t}], x=1352, y=170, w=500, size=60, layer}
     ===================================================================================================== */
  K.side = function (o) {
    const w = o.w || 500;
    return scene(o.layer || '#back', o.a, o.b, el => {
      el.innerHTML = `<div class="abs inkcard ks" style="left:${o.x ?? 1352}px;top:${o.y ?? 170}px;width:${w}px;padding:34px 38px 38px">
        ${o.rows.map((r, i) => `${i ? '<div class="ks-l" style="height:3px;background:var(--pri);margin:26px 0;transform-origin:0 50%"></div>' : ''}<div class="ks-r">
          ${r.kicker ? `<div class="kick" style="font-size:20px;white-space:nowrap">${r.kicker}</div>` : ''}<div class="ks-t" style="font-weight:800;font-size:${o.size || 60}px;line-height:1.02;margin-top:6px;white-space:nowrap">${r.title}</div></div>`).join('')}</div>`;
      o.rows.forEach(r => { sfx(r.t, 'tick', -8); ev(r.t, 'side row'); });
      return { c: el.querySelector('.ks'), r: [...el.querySelectorAll('.ks-r')], l: [...el.querySelectorAll('.ks-l')], ts: [...el.querySelectorAll('.ks-t')] };
    }, (t, c) => {
      if (!c.fit) { c.fit = 1; c.ts.forEach(e => fitText(e, w - 76)); }
      const a = P(t, o.rows[0].t, .5, EZ.o5), out = P(t, o.b - .4, .35, EZ.i);
      css(c.c, { opacity: a * (1 - out), transform: `translateY(${50 * (1 - a)}px)` });
      c.r.forEach((r, i) => { if (!i) return; const b = P(t, o.rows[i].t, .45, EZ.o5); css(r, { opacity: b, transform: `translateY(${24 * (1 - b)}px)` }); c.l[i - 1].style.transform = `scaleX(${P(t, o.rows[i].t - .15, .4, EZ.o)})`; });
    });
  };

  /* =====================================================================================================
     K.cards — numbered quick cards stacked on the right (the gancho promise "01 produto inteiro · 02 Quanto custa · 03 Como montar").
     {a, b, items:[{n:'01', text, t}], sub:{text, t}?, x=1270, y=232, w=560, layer='#front'}
     ===================================================================================================== */
  K.cards = function (o) {
    const x = o.x ?? 1270, w = o.w || 560;
    return scene(o.layer || '#front', o.a, o.b, el => {
      el.innerHTML = `<div class="abs kcs" style="left:1060px;top:0;width:860px;height:1080px;background:linear-gradient(270deg, rgba(var(--night-rgb),.7), rgba(var(--night-rgb),.35) 60%, transparent)"></div>` +
        o.items.map((it, i) => `<div class="abs inkcard kcc" style="left:${x}px;top:${(o.y ?? 232) + i * 150}px;width:${w}px;height:124px;display:flex;align-items:center;overflow:hidden">
          <div class="mono" style="width:104px;height:100%;background:var(--pri);display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:700;letter-spacing:.05em;flex:none">${it.n || String(i + 1).padStart(2, '0')}</div>
          <div class="kcc-t" style="padding-left:30px;font-weight:800;font-size:54px;letter-spacing:-.01em;white-space:nowrap">${it.text}</div></div>`).join('') +
        (o.sub ? `<div class="abs mono kcc-s" style="left:${x + 2}px;top:${(o.y ?? 232) + o.items.length * 150 + 22}px;font-size:22px;color:var(--lil);font-weight:700;white-space:nowrap">${o.sub.text}</div>` : '');
      o.items.forEach(it => { sfx(it.t, 'pop', -7); ev(it.t, 'quick card'); });
      return { cs: [...el.querySelectorAll('.kcc')], ts: [...el.querySelectorAll('.kcc-t')], sub: el.querySelector('.kcc-s'), s: el.querySelector('.kcs') };
    }, (t, c) => {
      if (!c.fit) { c.fit = 1; c.ts.forEach(e => fitText(e, w - 104 - 50)); }
      const out = P(t, o.b - .4, .35, EZ.i);
      c.s.style.opacity = ENV(t, o.a, o.b, .5, .4);
      c.cs.forEach((el, i) => {
        const a = P(t, o.items[i].t, .5, EZ.back), nx = o.items[i + 1], hot = !nx ? 1 : ENV(t, o.items[i].t, nx.t, .2, .3);
        css(el, { opacity: a * (1 - out), transform: `translateX(${(1 - a) * 160 + out * 120}px)`, boxShadow: `0 30px 70px rgba(0,0,0,.5), 0 0 0 ${3 * hot}px rgba(var(--lil-rgb),${.8 * hot})` });
      });
      if (c.sub) css(c.sub, { opacity: P(t, o.sub.t, .35) * (1 - out) });
    });
  };

  /* =====================================================================================================
     K.stamp — rubber stamp word ("BAGUNÇA", "UMA FICHA SÓ"). {t, b, text, x, y, rot=-6, tone:'red'|'pri', size=58, layer}
     ===================================================================================================== */
  K.stamp = function (o) {
    const pri = o.tone === 'pri';
    return scene(o.layer || '#front', o.t - .05, o.b, el => {
      el.innerHTML = `<div class="abs k-stamp kst" style="left:${o.x}px;top:${o.y}px;font-size:${o.size || 58}px;${pri ? 'border-color:var(--pri);color:var(--pri);background:rgba(var(--paper-rgb),.95);box-shadow:0 20px 50px rgba(0,0,0,.35)' : ''}">${o.text}</div>`;
      sfx(o.t + .05, 'stamp', -5); ev(o.t, 'stamp');
      return { s: el.querySelector('.kst') };
    }, (t, c) => { const s = P(t, o.t, .3, EZ.back2); css(c.s, { opacity: s * (1 - P(t, o.b - .3, .25, EZ.i)), transform: `rotate(${o.rot ?? -6}deg) scale(${1.7 - .7 * s})` }); });
  };

  /* =====================================================================================================
     K.flow — connector diagram: boxes in a row joined by arrows, a light dot travels along (A ⇄ B ⇄ C,
     passo 1 → passo 2 → passo 3). Use only as a connector next to real screens.
     {a, b, nodes:[{text, sub?, t}], both=false (arrows both ways), x=110, y=380, w=1320, h=150, layer}
     ===================================================================================================== */
  K.flow = function (o) {
    const n = o.nodes.length, x = o.x ?? 100, y = o.y ?? 380, W = o.w || 1340, h = o.h || 180, gap = 80, bw = (W - gap * (n - 1)) / n;
    return scene(o.layer || '#back', o.a, o.b, el => {
      el.innerHTML = o.nodes.map((nd, i) => `<div class="abs inkcard kf" style="left:${x + i * (bw + gap)}px;top:${y}px;width:${bw}px;height:${h}px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 16px">
          <div class="kf-t" style="font-weight:800;font-size:52px;white-space:nowrap">${nd.text}</div>${nd.sub ? `<div class="mono kf-s" style="font-size:19px;color:var(--mut);font-weight:600;margin-top:8px;white-space:nowrap;letter-spacing:.1em">${nd.sub}</div>` : ''}</div>`).join('') +
        `<svg class="abs" style="left:0;top:0;overflow:visible" width="1920" height="1080">${o.nodes.slice(1).map((_, i) => {
          const x0 = x + (i + 1) * bw + i * gap + 10, x1 = x0 + gap - 20, cy = y + h / 2;
          return `<path class="kf-a" d="M${x0} ${cy} L${x1} ${cy} M${x1 - 14} ${cy - 12} L${x1} ${cy} L${x1 - 14} ${cy + 12}${o.both ? ` M${x0 + 14} ${cy - 12} L${x0} ${cy} L${x0 + 14} ${cy + 12}` : ''}" stroke="var(--lil)" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; }).join('')}
          <circle class="kf-d" r="10" fill="var(--paper)" style="filter:drop-shadow(0 0 10px var(--lil))"/></svg>`;
      o.nodes.forEach(nd => { sfx(nd.t, 'pop', -9); ev(nd.t, 'flow node'); });
      return { ns: [...el.querySelectorAll('.kf')], ts: [...el.querySelectorAll('.kf-t')], ar: [...el.querySelectorAll('.kf-a')], d: el.querySelector('.kf-d') };
    }, (t, c) => {
      if (!c.fit) { c.fit = 1; c.ts.forEach(e => fitText(e, bw - 32)); c.ns.forEach(e => { const s = e.querySelector('.kf-s'); if (s) fitText(s, bw - 32, null, 10); }); }
      const out = P(t, o.b - .35, .3, EZ.i);
      c.ns.forEach((e, i) => { const a = P(t, o.nodes[i].t, .45, EZ.back); css(e, { opacity: a * (1 - out), transform: `translateY(${40 * (1 - a)}px) scale(${.9 + .1 * a})` }); });
      c.ar.forEach((e, i) => { e.style.opacity = P(t, o.nodes[i + 1].t - .1, .3) * (1 - out); });
      const last = o.nodes[n - 1].t + .5, per = 1.6, ph = t < last ? -1 : ((t - last) % per) / per;
      const span = (W - bw), cy = y + h / 2, dir = o.both && Math.floor((t - last) / per) % 2 ? -1 : 1, f = dir > 0 ? ph : 1 - ph;
      c.d.setAttribute('cx', x + bw / 2 + span * Math.max(0, f)); c.d.setAttribute('cy', cy);
      c.d.style.opacity = ph < 0 ? 0 : Math.sin(Math.PI * ph) * (1 - out);
    });
  };

  window.SA.K = K;
})();
