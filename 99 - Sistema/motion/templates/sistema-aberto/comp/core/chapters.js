/* Estrutura de capítulos: cartões de transição (os intervalos sem fala do EDL), etiqueta de cada seção, contador dos
   passos e encerramento com logo (só quando o trabalho pede). Tudo vem de "chapters" no config.json. Uma seção pode
   trocar a própria etiqueta com S.chap(...) e o estado do apresentador depois do cartão com S.enter('win'). */
(function () {
  const { $, E, clamp, lerp, EZ, P, ENV, css, scene, sfx, pstate, chap, puzzleMap, D } = window.SA;

  const CARDS = D.CHAPTERS.cards || {};          // seção -> {k, t, sub?, step?, extra?}
  const LT = D.CHAPTERS.lower_thirds || {};      // seção -> [[frase âncora ou null, chamada, título]]
  const STEPS = D.CHAPTERS.steps || [];          // seções que formam o passo a passo, em ordem (até 8)

  /* ---------- transition card  ---------- */
  function tcard(a, b, kicker, title, extraHTML, extraUp, sub) {
    const hasX = !!(extraHTML || sub);
    return scene('#cards', a, b, el => {
      el.innerHTML = `<div class="abs tcw" style="inset:0;overflow:hidden">
        <div class="abs tcb" style="inset:0;background:var(--night)">
          <div class="abs" style="inset:0;background:radial-gradient(900px 600px at 50% 55%, rgba(var(--pri-rgb),.42), transparent 70%)"></div>
          <div class="abs tcg" style="left:-100px;top:-100px;width:2120px;height:1280px;background-image:linear-gradient(rgba(var(--lil-rgb),.07) 1px, transparent 1px), linear-gradient(90deg, rgba(var(--lil-rgb),.07) 1px, transparent 1px);background-size:48px 48px"></div>
          ${D.LOGO ? '<img class="abs tcl" src="' + D.LOGO + '" style="left:760px;top:132px;width:400px;max-height:150px;object-fit:contain">' : '<i class="tcl"></i>'}
          <div class="abs kick tck" style="left:0;width:1920px;text-align:center;top:${hasX ? 318 : 380}px;font-size:32px;letter-spacing:.34em">${kicker}</div>
          <div class="abs tct" style="left:0;width:1920px;text-align:center;top:${hasX ? 368 : 430}px;font-weight:800;font-size:${title.length > 10 ? 150 : 190}px;line-height:1;letter-spacing:-.03em"><span class="tcs" style="white-space:nowrap">${title}</span></div>
          <div class="abs tcline" style="left:760px;width:400px;top:${hasX ? 560 : 660}px;height:4px;background:var(--pri);transform-origin:50% 50%"></div>
          ${sub ? `<div class="abs mono tcsub" style="left:0;width:1920px;text-align:center;top:612px;font-size:24px;color:var(--mut);font-weight:700;letter-spacing:.16em">${sub}</div>` : ''}
          ${extraHTML || ''}
        </div>
        <div class="abs tcband" style="top:-100px;bottom:-100px;width:260px;background:linear-gradient(90deg, transparent, var(--pri) 30%, var(--lil) 50%, var(--pri) 70%, transparent);transform:skewX(-14deg)"></div></div>`;
      sfx(a, 'whoosh', -4); sfx(a + .28, 'boom', -6); sfx(b - .38, 'whoosh', -8);
      return { b: el.querySelector('.tcb'), band: el.querySelector('.tcband'), l: el.querySelector('.tcl'), k: el.querySelector('.tck'), t: el.querySelector('.tct'), ts: el.querySelector('.tcs'),
        line: el.querySelector('.tcline'), g: el.querySelector('.tcg'), sub: el.querySelector('.tcsub'), el };
    }, (t, c, el) => {
      if (!c.fit) { c.fit = 1; const w = c.ts.offsetWidth; if (w > 1720) c.t.style.fontSize = (parseFloat(c.t.style.fontSize) * 1720 / w) + 'px'; }
      const pin = P(t, a, .42, EZ.o5), pout = P(t, b - .4, .4, EZ.i);
      c.b.style.clipPath = `inset(0 0 0 ${100 - 100 * pin + 0}%)`;
      if (pout > 0) c.b.style.clipPath = `inset(0 ${100 * pout}% 0 0)`;
      const bx = pout > 0 ? lerp(1920, -300, pout) : lerp(1920, -300, pin);
      c.band.style.left = bx + 'px'; c.band.style.opacity = (pin > 0 && pin < 1) || (pout > 0 && pout < 1) ? 1 : 0;
      const la = P(t, a + .25, .5, EZ.o5);
      css(c.l, { opacity: la, transform: `translateY(${-20 * (1 - la)}px)` });
      css(c.k, { opacity: P(t, a + .3, .4), letterSpacing: (.5 - .16 * P(t, a + .3, .8, EZ.o5)) + 'em' });
      const ta = P(t, a + .38, .55, EZ.back);
      css(c.t, { opacity: P(t, a + .38, .2), transform: `scale(${1.12 - .12 * ta})` });
      c.line.style.transform = `scaleX(${P(t, a + .6, .6, EZ.o5)})`;
      if (c.sub) css(c.sub, { opacity: P(t, a + .7, .4), transform: `translateY(${12 * (1 - P(t, a + .7, .5, EZ.o5))}px)` });
      c.g.style.transform = `translate(${-(t * 20) % 48}px, 0)`;
      if (extraUp) extraUp(t, el);
    });
  }

  // 'queue': five rows reorder into priority 
  function queueExtra(a) {
    const bars = [3, 1, 4, 0, 2];
    const html = `<div class="abs" style="left:760px;top:712px;width:400px;height:250px">${[0, 1, 2, 3, 4].map(i => `<div class="abs tq" style="left:0;width:400px;height:38px;border-radius:10px;background:rgba(var(--lil-rgb),.14);border:1.5px solid rgba(var(--lil-rgb),.35);display:flex;align-items:center">
      <b class="abs" style="left:-56px;width:38px;height:38px;border-radius:50%;background:var(--pri);color:var(--paper);font-size:20px;display:flex;align-items:center;justify-content:center">${i + 1}</b>
      <i class="abs" style="left:16px;width:${120 + (i * 53) % 160}px;height:8px;border-radius:4px;background:rgba(var(--paper-rgb),.55)"></i></div>`).join('')}</div>`;
    const up = (t, el) => {
      const s = P(t, a + .88, .55, EZ.io);
      el.querySelectorAll('.tq').forEach((q, i) => {
        const y0 = bars.indexOf(i) * 48, y1 = i * 48;
        css(q, { top: lerp(y0, y1, s) + 'px', opacity: P(t, a + .43 + i * .05, .3), background: s > .9 && i === 0 ? 'rgba(var(--pri-rgb),.55)' : 'rgba(var(--lil-rgb),.14)' });
        q.querySelector('b').style.opacity = s;
      });
    };
    return [html, up];
  }
  // 'puzzle': the system map in 8 pieces; piece n snaps in, then the map flies to the TERMOS counter 
  function puzzleExtra(a, n) {
    const html = `<div class="abs tcm" style="left:${960 - (4 * 118 + 18 + 16) / 2}px;top:640px;transform-origin:50% 0">${puzzleMap(118, 'big', 6)}</div>
     <div class="abs mono tcm2" style="left:0;width:1920px;text-align:center;top:930px;font-size:20px;color:var(--mut);font-weight:700">${n === 1 ? `o caminho inteiro em ${STEPS.length} peças` : `peça ${n} de ${STEPS.length}`}</div>`;
    const cur = n - 1;
    const up = (t, el) => {
      el.querySelectorAll('.tcm .pc').forEach((p, i) => {
        const done = i < cur, now = i === cur;
        p.style.fill = now ? 'var(--pri)' : done ? 'rgba(var(--pri-rgb),.55)' : 'rgba(var(--lil-rgb),.06)';
        p.style.stroke = now || done ? 'var(--lil)' : 'rgba(var(--lil-rgb),.45)';
        p.style.strokeDasharray = now || done ? '' : '6 6';
        const sn = now ? P(t, a + .65, .4, EZ.back2) : 1;
        const tr = p.getAttribute('transform').replace(/ translate\(0,-?[\d.]+\)| scale\([\d.]+\)/g, '');
        p.setAttribute('transform', tr + (now ? ` translate(0,${-140 * (1 - sn)})` : ''));
        p.style.opacity = now ? P(t, a + .6, .15) : P(t, a + .35 + i * .04, .3);
      });
      // shrink in place, then go right first and up last so it never crosses the title
      const m = el.querySelector('.tcm'), sh = P(t, a + 1.5, .3, EZ.io), fx = P(t, a + 1.65, .4, EZ.o5), fy = P(t, a + 1.65, .4, EZ.i);
      css(m, { transform: `translate(${lerp(0, 1645 - 960 + 4 * 118 / 2 - 60, fx)}px, ${lerp(0, 50 - 640, fy)}px) scale(${lerp(1, .2, sh)})`, opacity: 1 - P(t, a + 1.95, .15) });
      el.querySelector('.tcm2').style.opacity = ENV(t, a + .7, a + 1.6, .3, .2);
    };
    sfx(a + .7, 'snap', -4);
    return [html, up];
  }

  /* ---------- logo ending (after the last word; the video runs OUTRO s past the voice) ---------- */
  function outro(a, b) {
    scene('#cards', a, b, el => {
      el.innerHTML = `<div class="abs" id="z_b" style="inset:0;background:var(--night)"><div class="abs" style="inset:0;background:radial-gradient(800px 500px at 50% 50%, rgba(var(--pri-rgb),.35), transparent 70%)"></div></div>
        <div class="abs" id="z_l" style="left:560px;top:497px;width:800px;overflow:hidden"><img src="${D.LOGO}" style="width:800px;display:block">
          <div class="abs" id="z_sw" style="top:-20px;bottom:-20px;width:120px;background:linear-gradient(90deg, transparent, rgba(255,255,255,.65), transparent);transform:skewX(-18deg)"></div></div>
        <div class="abs" id="z_f" style="inset:0;background:#000"></div>`;
      sfx(a + .1, 'boom', -8);
      return { b: $('#z_b'), l: $('#z_l'), sw: $('#z_sw'), f: $('#z_f') };
    }, (t, c) => {
      c.b.style.opacity = P(t, a, .35);
      const la = P(t, a + .2, .6, EZ.o5);
      css(c.l, { opacity: la, transform: `scale(${1.08 - .08 * la})` });
      c.sw.style.left = lerp(-200, 900, P(t, a + .6, .7, EZ.io)) + 'px';
      c.f.style.opacity = P(t, b - .5, .45);
    });
    pstate(a + .3, 'hide', .3, -1);
  }

  /* ---------- registration (runs after every section module is loaded) ---------- */
  window.SA.boot = function () {
    SA.setOwner('chapters');
    for (const s of D.SECTIONS) {
      const c = s.card, def = CARDS[s.id];
      if (c && def) {
        let ex = [null, null];
        if (def.extra === 'queue') ex = queueExtra(c.in);
        if (def.step) ex = puzzleExtra(c.in, def.step);
        tcard(c.in, c.out, def.k, def.t, ex[0], ex[1], def.sub);
        pstate(c.in, 'hide', .3, -1);
        pstate(c.out - .3, SA.ENTER[s.id] || 'full', .01, -1);
      }
      if (!SA.OWNCHAP[s.id] && LT[s.id]) {
        const rows = LT[s.id];
        rows.forEach((r, i) => {
          const a = r[0] ? (SA.find(r[0], s.a, s.b) || { a: s.a }).a - .1 : (c ? c.out + .12 : s.a + .2);
          const nx = rows[i + 1], b = nx ? (SA.find(nx[0], s.a, s.b) || { a: s.b }).a - .15 : s.b - .05;
          chap(a, b, r[1], r[2]);
        });
      }
      const st = STEPS.indexOf(s.id);
      if (st >= 0) SA.TERM.push({ a: (c ? c.out : s.a) - .15, b: s.b + .4, n: st + 1 });
    }
    if (D.LOGO) outro(D.VOICE_END + .15, D.END);
    SA.setOwner(null);
  };
  window.SA.CHAPTER_CARDS = CARDS;
  window.SA.LOWER_THIRDS = LT;
})();
