// Deterministic renderer for the full vídeo video: serves motion/ on localhost, calls window.seek(t) per frame.
// Presenter frames (cache/pv/NNNNN.jpg, 1920x1080) are cut from renders/presenter.mp4 on demand, 10 s at a time.
//
//   stills   node src/render.mjs --times 12.5,40,401.2 [--out qa/stills/x]
//            node src/render.mjs --section <id> --stills 16          (evenly spaced + contact sheet)
//   clip     node src/render.mjs --section <id>                      (card + section, with the voice → qa/preview/NN-id.mp4)
//            node src/render.mjs --from 420 --to 440 --out qa/preview/x.mp4 [--audio voice|master|none]
//   frames   node src/render.mjs --from 10 --to 12 --frames qa/frames/x
//   QA       --check 0.5   text overflow (CUT / OUTSIDE BOX) every 0.5 s in the range (or the whole video)
//            --static      the 12 s rule: longest stretches without a visual change, per section
//            --errors      section errors only (a broken section falls back to presenter + captions)
//            --sfx out.json  every sound cue registered by the modules (the mixer reads cache/sfx.json)
//   final    --from 0 --to END --out renders/x.mp4 --segments   (used by final.py: 10 s segments in parallel, resumable)
//   options  --workers N (default 4) · --inject path/to/draft.js (load an extra script before boot, for drafts)
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn, spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const MOT = path.resolve(here, '..'), JOB = path.resolve(MOT, '..'), ROOT = path.resolve(JOB, '../../..');
const CFG = JSON.parse(fs.readFileSync(path.join(MOT, 'config.json'), 'utf8'));
let chromium;
for (const base of [process.env.PLAYWRIGHT_FROM, MOT, JOB, path.join(ROOT, '99 - Sistema')].filter(Boolean)) {
  try { ({ chromium } = createRequire(path.join(base, 'package.json'))('playwright')); break; } catch {}
}
if (!chromium) { console.error('playwright não encontrado: instale na pasta motion/ ou aponte PLAYWRIGHT_FROM para uma pasta que o tenha'); process.exit(2); }
const PY = fs.existsSync(path.join(ROOT, '.venv/bin/python')) ? path.join(ROOT, '.venv/bin/python') : 'python3';

const argv = process.argv.slice(2), args = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2), v = argv[i + 1]; if (v === undefined || v.startsWith('--')) args[k] = true; else { args[k] = v; i++; } }
const FPS = 30, W = +(args.workers || 4);
const DATA = (() => { const w = {}; new Function('window', fs.readFileSync(path.join(MOT, 'comp/data.js'), 'utf8'))(w); return w.DATA; })();
const rel = p => path.relative(process.cwd(), p) || '.';
const r3 = x => Math.round(x * 1000) / 1000;

/* ---------------- presenter frames on demand ---------------- */
const PRES = path.join(JOB, CFG.presenter || 'renders/presenter.mp4'), PV = path.join(MOT, 'cache/pv'), BLK = 300;
fs.mkdirSync(PV, { recursive: true });
const pvFile = f => path.join(PV, String(f).padStart(5, '0') + '.jpg');
const blocks = new Map(); let running = 0; const waiting = [];
const slot = () => new Promise(r => { if (running < 3) { running++; r(); } else waiting.push(r); });
const free = () => { running--; const n = waiting.shift(); if (n) { running++; n(); } };
function ensureBlock(b) {
  if (b < 0 || b * BLK >= DATA.PV_FRAMES) return Promise.resolve();
  if (blocks.has(b)) return blocks.get(b);
  const p = (async () => {
    const f0 = b * BLK, f1 = Math.min(DATA.PV_FRAMES, f0 + BLK);
    let ok = true; for (let f = f0; f < f1; f += 37) if (!fs.existsSync(pvFile(f))) { ok = false; break; }
    if (ok && fs.existsSync(pvFile(f1 - 1))) return;
    await slot();
    try {
      const tmp = fs.mkdtempSync(path.join(PV, '.tmp-'));
      await new Promise((res, rej) => {
        const c = spawn('ffmpeg', ['-v', 'error', '-ss', String(f0 / FPS), '-i', PRES, '-an', '-frames:v', String(f1 - f0), '-vf', 'scale=1920:1080:flags=lanczos',
          '-q:v', '3', '-start_number', String(f0), path.join(tmp, '%05d.jpg')], { stdio: ['ignore', 'ignore', 'inherit'] });
        c.on('exit', code => code === 0 ? res() : rej(new Error('ffmpeg presenter block ' + b)));
      });
      for (const n of fs.readdirSync(tmp)) fs.renameSync(path.join(tmp, n), path.join(PV, n));
      fs.rmSync(tmp, { recursive: true, force: true });
    } finally { free(); }
  })();
  blocks.set(b, p); return p;
}

/* ---------------- local server ---------------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ttf': 'font/ttf', '.json': 'application/json' };
const INJECT = args.inject ? path.resolve(args.inject) : null;
const srv = http.createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/__inject.js' && INJECT) { res.writeHead(200, { 'Content-Type': TYPES['.js'] }); return res.end(fs.readFileSync(INJECT)); }
  const p = path.join(MOT, url);
  if (!p.startsWith(MOT)) { res.writeHead(403); return res.end(); }
  const m = url.match(/^\/cache\/pv\/(\d{5})\.jpg$/);
  if (m) { const f = +m[1]; try { await ensureBlock(Math.floor(f / BLK)); } catch (e) { console.error(e.message); } ensureBlock(Math.floor(f / BLK) + 1).catch(() => {}); }
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  if (INJECT && url === '/comp/index.html') {
    res.writeHead(200, { 'Content-Type': TYPES['.html'] });
    // the injected draft replaces the section files of the sections it registers
    const ids = [...fs.readFileSync(INJECT, 'utf8').matchAll(/SA\.section\(\s*['"]([\w-]+)['"]/g)].map(m => m[1]);
    let html = fs.readFileSync(p, 'utf8');
    for (const id of ids) html = html.replace(new RegExp(`<script src="sections/\\d+-${id}\\.js"></script>\\n?`), '');
    return res.end(html.replace('<script src="core/boot.js">', '<script src="/__inject.js"></script>\n<script src="core/boot.js">'));
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'max-age=3600' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-gpu-vsync', '--force-color-profile=srgb'] });
const PAGEERR = [];
async function openPage(quiet) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { PAGEERR.push(e.message); console.error('PAGEERR', e.message); });
  if (!quiet) page.on('console', m => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
  await page.goto(`http://127.0.0.1:${port}/comp/index.html`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const t00 = Date.now();
const finish = async () => { await browser.close(); srv.close(); };

/* ---------------- range ---------------- */
const SEC = args.section ? DATA.SECTIONS.find(s => s.id === args.section || String(s.n).padStart(2, '0') === String(args.section).padStart(2, '0')) : null;
if (args.section && !SEC) { console.error('unknown section ' + args.section + '. Sections: ' + DATA.SECTIONS.map(s => s.id).join(' ')); process.exit(2); }
const tag = SEC ? `${String(SEC.n).padStart(2, '0')}-${SEC.id}` : null;
let FROM = args.from != null ? +args.from : SEC ? (SEC.card ? SEC.card.in : SEC.a) : 0;
let TO = args.to != null ? (args.to === 'END' ? DATA.END : +args.to) : SEC ? Math.min(DATA.END, SEC.b + (SEC.n === DATA.SECTIONS.length ? DATA.END - SEC.b : .5)) : DATA.END;

/* ---------------- QA: section errors ---------------- */
{
  const page = await openPage(true);
  const q = await page.evaluate(() => ({ errors: window.QA.errors, missing: window.QA.missing }));
  // a section file with a syntax error never registers: it shows up as "missing" plus a page error
  for (const id of q.missing) q.errors.push({ id, msg: 'section file did not register (syntax error? see PAGEERR above)' });
  for (const m of PAGEERR) q.errors.push({ id: 'page', msg: m });
  if (q.errors.length) console.error('SECTION ERRORS (these sections fell back to presenter + captions):\n' + q.errors.map(e => `  ${e.id}: ${e.msg}`).join('\n'));
  else if (args.errors) console.log('no section errors');
  if (args.errors) { await finish(); process.exit(q.errors.length ? 1 : 0); }
  if (args.sfx) {
    const cues = await page.evaluate(() => window.QA.sfx());
    fs.mkdirSync(path.dirname(path.resolve(args.sfx)), { recursive: true });
    fs.writeFileSync(path.resolve(args.sfx), JSON.stringify(cues));
    console.log(`${cues.length} sfx cues → ${rel(path.resolve(args.sfx))}`);
  }
  if (args.static) {
    const ev = await page.evaluate(() => window.QA.events());
    const cuts = DATA.PIECES.map(p => p.a);
    const report = [];
    for (const s of DATA.SECTIONS) {
      if (s.b <= FROM || s.a >= TO) continue;
      const a = s.card ? s.card.out : s.a, b = s.b;
      const pts = ev.map(e => e.t).filter(t => t > a && t < b).sort((x, y) => x - y);
      const gaps = (list) => { const L = [a, ...list, b]; let best = [0, a, a]; for (let i = 1; i < L.length; i++) if (L[i] - L[i - 1] > best[0]) best = [L[i] - L[i - 1], L[i - 1], L[i]]; return best; };
      const g1 = gaps(pts), g2 = gaps([...pts, ...cuts.filter(t => t > a && t < b)].sort((x, y) => x - y));
      report.push({ id: s.id, graphics: g1, withCuts: g2 });
    }
    console.log('12 s rule — longest stretch without a graphic change / without any change (cuts included):');
    for (const r of report) console.log(`  ${r.id.padEnd(12)} graphics ${r.graphics[0].toFixed(1).padStart(5)} s (${r.graphics[1].toFixed(1)}–${r.graphics[2].toFixed(1)})${r.graphics[0] > 12 ? '  ← over 12 s' : ''}   with cuts ${r.withCuts[0].toFixed(1)} s${r.withCuts[0] > 12 ? '  ← STATIC' : ''}`);
  }
  await page.close();
  if ((args.sfx || args.static) && !args.check && !args.times && !args.stills && !args.frames && !args.out) { await finish(); process.exit(0); }
}

/* ---------------- QA: text overflow ---------------- */
if (args.check) {
  const page = await openPage(true);
  const step = +args.check || .5, hits = new Map();
  for (let t = Math.max(FROM, .25); t < TO; t += step) {
    await page.evaluate(t => window.seek(t), t);
    const r = await page.evaluate(() => {
      const out = [];
      const eff = el => { let o = 1; for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= +cs.opacity; } return o; };
      const boxed = e => { const cs = getComputedStyle(e); return (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') || parseFloat(cs.borderTopWidth) > 0 || cs.backgroundImage !== 'none'; };
      const inter = (a, b) => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });
      const area = q => Math.max(0, q.r - q.l) * Math.max(0, q.b - q.t);
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!n.textContent.trim()) continue;
        const el = n.parentElement; if (!el || el.closest('#cap, #fontwarm, svg, script, style')) continue;
        if (eff(el) < .3) continue;
        const rg = document.createRange(); rg.selectNodeContents(n); const R = rg.getBoundingClientRect();
        if (R.width < 1 || R.height < 1) continue;
        const tr = { l: R.left, t: R.top, r: R.right, b: R.bottom };
        let vis = inter(tr, { l: 0, t: 0, r: 1920, b: 1080 });
        for (let e = el; e && e !== document.body; e = e.parentElement) {
          const cs = getComputedStyle(e);
          if (cs.overflow !== 'visible' || cs.clipPath !== 'none') { const q = e.getBoundingClientRect(); vis = inter(vis, { l: q.left, t: q.top, r: q.right, b: q.bottom }); }
        }
        const fr = area(vis) / area(tr), txt = n.textContent.trim().slice(0, 40);
        if (fr < .03) continue;
        if (fr < .97) out.push(`CUT ${(fr * 100) | 0}% "${txt}"`);
        let b = el; while (b && b !== document.body && !boxed(b)) b = b.parentElement;
        if (b && b !== document.body && !b.id.match(/^(stage|back|front|cards|hud)$/)) {
          const q = b.getBoundingClientRect();
          if (vis.l < q.left + 4 || vis.r > q.right - 4 || vis.t < q.top - 3 || vis.b > q.bottom + 3)
            out.push(`OUTSIDE BOX "${txt}" text[${vis.l | 0}-${vis.r | 0},${vis.t | 0}-${vis.b | 0}] box[${q.left | 0}-${q.right | 0},${q.top | 0}-${q.bottom | 0}] ${b.id || b.className}`);
        }
      }
      const cbx = document.getElementById('capbox'), cb = cbx.getBoundingClientRect();
      if (+getComputedStyle(cbx).opacity > .05 && cbx.textContent.trim() && (cb.left < 40 || cb.right > 1880)) out.push(`CAPTION OUT OF FRAME "${document.getElementById('capbox').textContent.trim().slice(0, 40)}"`);
      return out;
    });
    for (const x of r) { const k = x.replace(/\[.*?\]|\d+%/g, ''); const h = hits.get(k); if (h) { h.n++; h.last = t; } else hits.set(k, { first: t, last: t, n: 1, x }); }
  }
  const rows = [...hits.values()].map(h => `${h.first.toFixed(2)}-${h.last.toFixed(2)}s x${h.n} ${h.x}`);
  console.log(rows.length ? rows.join('\n') : `no text overflow ${FROM.toFixed(1)}–${TO.toFixed(1)} s`);
  await page.close();
  if (!args.times && !args.stills && !args.frames && !args.out) { await finish(); process.exit(rows.length ? 1 : 0); }
}

/* ---------------- stills ---------------- */
if (args.times || args.stills) {
  let times;
  if (args.times) times = String(args.times).split(',').map(Number);
  else { const n = +args.stills || 12; times = Array.from({ length: n }, (_, i) => r3(FROM + .3 + (TO - FROM - .6) * i / (n - 1))); }
  const OUT = path.resolve(args.out || path.join(MOT, 'qa/stills', tag || 'stills'));
  fs.mkdirSync(OUT, { recursive: true });
  const files = [];
  const queue = times.map(t => ({ t, file: path.join(OUT, 't' + t.toFixed(2).padStart(7, '0') + '.jpg') }));
  await Promise.all(Array.from({ length: Math.min(W, queue.length) }, async () => {
    const page = await openPage();
    for (let j; (j = queue.shift());) {
      await page.evaluate(t => window.seek(t), j.t);
      await page.screenshot({ path: j.file, type: 'jpeg', quality: 92 }); files.push(j.file);
    }
    await page.close();
  }));
  files.sort();
  console.log(`${files.length} stills → ${rel(OUT)}`);
  if (files.length > 3) {
    const sheet = path.join(OUT, '_sheet.jpg');
    spawnSync(PY, [path.join(here, 'sheet.py'), sheet, '4', '480', ...files], { stdio: 'inherit' });
    console.log('contact sheet → ' + rel(sheet));
  }
}

/* ---------------- frames / video ---------------- */
function encoder(file, audio) {
  // one ffmpeg per worker: JPEG screenshots in, H.264 out (identical settings so parts can be joined with -c copy)
  const a = ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-'];
  if (audio) a.push(...audio.inputs);
  a.push('-map', '0:v');
  if (audio) a.push('-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-shortest');
  a.push('-c:v', 'libx264', '-preset', args.preset || 'fast', '-crf', String(args.crf || 17), '-pix_fmt', 'yuv420p', '-g', '60', '-threads', '2',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', file);
  const c = spawn('ffmpeg', a, { stdio: ['pipe', 'ignore', 'inherit'] });
  const done = new Promise((res, rej) => c.on('exit', code => code === 0 ? res() : rej(new Error('ffmpeg encode failed: ' + file))));
  return { c, done, write: buf => new Promise(r => { if (c.stdin.write(buf)) r(); else c.stdin.once('drain', r); }), end: () => { c.stdin.end(); return done; } };
}
async function renderFrames(page, f0, f1, sink) {
  for (let f = f0; f < f1; f++) {
    await page.evaluate(t => window.seek(t), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 93 });
    await sink(buf, f);
  }
}
if (args.frames || args.out && /\.mp4$/i.test(args.out) || (SEC && !args.times && !args.stills && !args.check)) {
  const f0 = Math.round(FROM * FPS), f1 = Math.round(TO * FPS), total = f1 - f0;
  let done = 0; const tick = () => { if (++done % 150 === 0) { const r = done / ((Date.now() - t00) / 1000); console.log(`${done}/${total}  ${r.toFixed(1)} fps  eta ${((total - done) / r / 60).toFixed(1)} min`); } };
  if (args.frames) {
    const OUT = path.resolve(args.frames); fs.mkdirSync(OUT, { recursive: true });
    const per = Math.ceil(total / W);
    await Promise.all(Array.from({ length: W }, async (_, i) => {
      const a = f0 + i * per, b = Math.min(f1, a + per); if (a >= b) return;
      const page = await openPage();
      await renderFrames(page, a, b, (buf, f) => { fs.writeFileSync(path.join(OUT, String(f).padStart(5, '0') + '.jpg'), buf); tick(); });
      await page.close();
    }));
    console.log(`${total} frames → ${rel(OUT)}`);
  } else {
    const OUT = path.resolve(args.out || path.join(MOT, 'qa/preview', tag + '.mp4'));
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    const PARTS = path.join(path.dirname(OUT), '.parts-' + path.basename(OUT, '.mp4'));
    fs.mkdirSync(PARTS, { recursive: true });
    // segments: 10 s each in final mode (resumable, one presenter block each), otherwise one per worker
    const segLen = args.segments ? BLK : Math.max(30, Math.ceil(total / W));
    const segs = []; for (let a = f0; a < f1; a += segLen) segs.push({ a, b: Math.min(f1, a + segLen), file: path.join(PARTS, `s${String(a).padStart(6, '0')}-${String(Math.min(f1, a + segLen)).padStart(6, '0')}.mp4`) });
    const todo = segs.filter(s => !(args.segments && fs.existsSync(s.file) && fs.statSync(s.file).size > 1000));
    if (todo.length < segs.length) { console.log(`resuming: ${segs.length - todo.length} of ${segs.length} segments already rendered`); done += (segs.length - todo.length) * 0; }
    const queue = todo.slice();
    await Promise.all(Array.from({ length: Math.min(W, queue.length) }, async () => {
      const page = await openPage();
      for (let s; (s = queue.shift());) {
        if (queue[0]) ensureBlock(Math.floor(queue[0].a / BLK)).catch(() => {});
        const tmp = s.file.replace(/\.mp4$/, '.tmp.mp4');
        const enc = encoder(tmp);
        await renderFrames(page, s.a, s.b, async buf => { await enc.write(buf); tick(); });
        await enc.end(); fs.renameSync(tmp, s.file);
      }
      await page.close();
    }));
    // join + audio
    const list = path.join(PARTS, 'list.txt');
    fs.writeFileSync(list, segs.map(s => `file '${s.file.replace(/'/g, "'\\''")}'`).join('\n') + '\n');
    const au = args.audio || (args.segments ? 'none' : 'voice');
    const ain = au === 'none' ? [] : au === 'master' ? ['-ss', String(FROM), '-t', String(TO - FROM), '-i', path.join(MOT, 'cache/audio/master.wav')]
      : ['-ss', String(FROM), '-t', String(TO - FROM), '-i', path.join(JOB, CFG.voice || 'renders/voice.wav')];
    const cmd = ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, ...ain, '-map', '0:v', ...(ain.length ? ['-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-af', 'apad', '-shortest'] : []),
      '-c:v', 'copy', '-movflags', '+faststart', OUT];
    const r = spawnSync('ffmpeg', cmd, { stdio: 'inherit' });
    if (r.status !== 0) { console.error('join failed'); process.exit(1); }
    if (!args.segments) fs.rmSync(PARTS, { recursive: true, force: true });
    console.log(`${total} frames ${FROM.toFixed(2)}–${TO.toFixed(2)} s → ${rel(OUT)}  (${((Date.now() - t00) / 1000).toFixed(1)} s, ${(total / ((Date.now() - t00) / 1000)).toFixed(1)} fps)`);
  }
}
await finish();
