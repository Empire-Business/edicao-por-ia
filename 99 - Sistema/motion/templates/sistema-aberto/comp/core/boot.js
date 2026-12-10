/* Boot: after every section registered itself, add the chapter structure and expose QA data. SHARED FILE. */
(function () {
  SA.boot();
  const D = SA.D;
  // sections without a module file still render (presenter + captions); list them for QA
  const missing = D.SECTIONS.filter(s => !s.built).map(s => s.id);
  window.QA = {
    errors: SA.ERR, missing,
    sfx: () => SA.SFX.map(({ t, k, g }) => ({ t, k, g })),
    events: () => SA.EVENTS.map(({ t, what, own }) => ({ t, what, own })),
    sections: () => D.SECTIONS.map(s => ({ id: s.id, n: s.n, a: s.a, b: s.b, card: s.card, built: !!s.built, scenes: SA.SC.filter(x => x.own === s.id).length })),
  };
  if (SA.ERR.length) console.error('SECTION ERRORS: ' + SA.ERR.map(e => `${e.id}: ${e.msg}`).join(' | '));
})();
