/* Fotos de pessoas/agentes citados pelo nome e logos de terceiros, tudo vindo do config.json do trabalho.
   Logos oficiais de terceiros só entram quando o trabalho pede ("brands"); fotos só as que o trabalho forneceu ("people").
     "brands": { "ferramenta": { "name": "Nome", "mark": "assets/logos/x.svg", "ground": "#FFFFFF" } }
     "people": { "agente":     { "name": "Nome", "role": "o que faz", "photo": "assets/pessoas/x.png", "focus": "50% 25%" } }
   Uso numa seção:  const BK = SA.BK;  BK.avatarAt({ a, b, x, y, person: 'agente' });  BK.logos({ a, b, x, y, items: [{ brand: 'ferramenta', t }] }); */
(function () {
  const { D, EZ, P, css, scene, sfx, ev } = window.SA;
  const brand = id => { const b = (D.BRANDS || {})[id]; if (!b) throw new Error(`marca "${id}" não está em "brands" no config.json (logo só quando o trabalho pede)`); return b; };
  const person = id => { const p = (D.PEOPLE || {})[id]; if (!p) throw new Error(`pessoa "${id}" não está em "people" no config.json`); return p; };
  const tile = (id, size = 64) => { const b = brand(id); return `<div style="width:${size}px;height:${size}px;border-radius:${size * .22}px;background:${b.ground || '#fff'};display:flex;align-items:center;justify-content:center;flex:none"><img src="${b.mark}" style="width:${size * .66}px;height:${size * .66}px;object-fit:contain"></div>`; };
  const photo = (id, { size = 120, r = '50%', ring = 4 } = {}) => { const p = person(id); return `<div style="width:${size}px;height:${size}px;border-radius:${r};overflow:hidden;flex:none;box-shadow:0 0 0 ${ring}px var(--lil), 0 20px 50px rgba(0,0,0,.5)"><img src="${p.photo}" style="width:100%;height:100%;object-fit:cover;object-position:${p.focus || '50% 25%'}"></div>`; };

  function avatarAt(o) {
    const p = person(o.person), t = o.t ?? o.a + .1, size = o.size || 160;
    return scene(o.layer || '#back', o.a, o.b, el => {
      el.innerHTML = `<div class="abs bk-a" style="left:${o.x}px;top:${o.y}px;display:flex;align-items:center;gap:28px">${photo(o.person, { size })}
        <div><div style="font-weight:800;font-size:52px;white-space:nowrap">${o.name ?? p.name}</div><div class="kick" style="font-size:22px;white-space:nowrap">${o.role ?? p.role ?? ''}</div></div></div>`;
      sfx(t, 'pop', -9); ev(t, 'avatar');
      return { r: el.querySelector('.bk-a') };
    }, (now, c) => { const a = P(now, t, .5, EZ.back); css(c.r, { opacity: a * (1 - P(now, o.b - .3, .3, EZ.i)), transform: `translateY(${40 * (1 - a)}px)` }); });
  }

  function logos(o) {
    const size = o.size || 72;
    return scene(o.layer || '#back', o.a, o.b, el => {
      el.innerHTML = `<div class="abs" style="left:${o.x}px;top:${o.y}px;display:flex;gap:${o.gap ?? 18}px">${o.items.map(it => `<div class="bk-l">${tile(it.brand, size)}</div>`).join('')}</div>`;
      o.items.forEach(it => { sfx(it.t, 'pop', -11); ev(it.t, 'logo'); });
      return { ls: [...el.querySelectorAll('.bk-l')] };
    }, (now, c) => { const out = P(now, o.b - .3, .3, EZ.i); c.ls.forEach((e, i) => { const a = P(now, o.items[i].t, .4, EZ.back); css(e, { opacity: a * (1 - out), transform: `scale(${.6 + .4 * a})` }); }); });
  }

  window.SA.BK = { tile, photo, avatarAt, logos };
})();
