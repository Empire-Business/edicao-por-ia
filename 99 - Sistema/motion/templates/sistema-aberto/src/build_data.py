"""Gera comp/data.js (e transcripts/, index.html, arquivos de seção que faltarem) para o modelo F51 Sistema Aberto.

Uso, dentro de jobs/<trabalho>/motion/:   python src/build_data.py
Entradas (caminhos em config.json, relativos à pasta do trabalho):
  edl         {"fps":30, "duration":s, "cards":[{"section","in","out"}], "pieces":[{"section","src_in","frames","out_in","out_out"}]}
  words       {"segments":[{"words":[{"word","start","end"}]}]}   (tempos já na linha do tempo da voz cortada)
  screens     pasta com NN.png (3840x2160) e NN.json {"boxes":[{"name","x","y","w","h"}]}
  presenter   vídeo do apresentador já cortado, 16:9
"""
import json, re, shutil, subprocess, unicodedata
from pathlib import Path

MOT = Path(__file__).resolve().parents[1]
J = MOT.parent
COMP = MOT / 'comp'
FPS = 30
CFG = json.loads((MOT / 'config.json').read_text(encoding='utf-8'))


def job_path(key, default):
    return J / (CFG.get(key) or default)


def copy_asset(rel, folder='assets/brand'):
    """Copia um arquivo do trabalho para dentro de comp/ e devolve o caminho que a página usa."""
    src = J / rel
    if not src.is_file():
        raise SystemExit(f'arquivo não encontrado: {rel}')
    dst = COMP / folder / src.name
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dst)
    return f'{folder}/{src.name}'


def norm(x):
    x = unicodedata.normalize('NFD', x.lower())
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in x if unicodedata.category(c) != 'Mn'))


# ---------------------------------------------------------------- EDL, seções
edl = json.loads(job_path('edl', 'edit/edl.json').read_text())
VOICE_END = edl['duration']
LOGO = copy_asset(CFG['logo']) if CFG.get('logo') else None     # só quando o trabalho pede logo
OUTRO = 2.5 if LOGO else 1.2
END = round(VOICE_END + OUTRO, 3)
pieces = edl['pieces']
cards = {c['section']: c for c in edl.get('cards', [])}
order = []
for p in pieces:
    if not order or order[-1]['id'] != p['section']:
        order.append({'id': p['section'], 'speech_a': p['out_in'], 'speech_b': p['out_out']})
    order[-1]['speech_b'] = p['out_out']
SECTIONS = []
for i, s in enumerate(order):
    c = cards.get(s['id'])
    a = c['out'] if c else (order[i - 1]['speech_b'] if i else 0.0)
    if i + 1 < len(order):
        nc = cards.get(order[i + 1]['id'])
        b = nc['in'] if nc else order[i + 1]['speech_a']
    else:
        b = END
    SECTIONS.append({'id': s['id'], 'n': i + 1, 'a': round(a, 4), 'b': round(b, 4),
                     'card': {'in': c['in'], 'out': c['out']} if c else None})

# ---------------------------------------------------------------- pedaços (aproximação alternada) e rosto
faces_path = MOT / 'src/faces.json'
faces = {round(f['a'], 3): f for f in json.loads(faces_path.read_text())} if faces_path.exists() else {}
PIECES = [{'a': p['out_in'], 'b': p['out_out'], 'src': p['src_in'], 'z': i % 2, 'sec': p['section']} for i, p in enumerate(pieces)]
raw_fx = [faces.get(round(p['a'], 3), {}).get('fx', 960) for p in PIECES]
FACES = []
for i, p in enumerate(PIECES):
    win = sorted(raw_fx[max(0, i - 1):i + 2])
    FACES.append({'a': p['a'], 'b': p['b'], 'fx': win[len(win) // 2], 'fy': faces.get(round(p['a'], 3), {}).get('fy', 300)})

# ---------------------------------------------------------------- palavras + correções de grafia
segs = json.loads(job_path('words', 'analysis/voice-words.json').read_text())['segments']
words = []
for s in segs:
    for w in s.get('words', []):
        if w['start'] >= VOICE_END or not w['word'].strip():
            continue
        words.append({'w': w['word'].strip(), 's': round(w['start'], 3), 'e': round(max(w['end'], w['start'] + 0.04), 3)})
N = [norm(w['w']) for w in words]
D = [w['w'] for w in words]          # texto da legenda ('' = juntado ao anterior)
ALT = [None] * len(words)


def trail(raw):
    m = re.search(r'[.,!?;:…]+$', raw)
    return m.group(0) if m else ''


def apply(pattern, repl):
    n = len(pattern)
    for i in range(len(words) - n + 1):
        if N[i:i + n] != pattern or any(D[i + k] != words[i + k]['w'] for k in range(n)):
            continue
        tp = trail(words[i + n - 1]['w'])
        out = list(repl) + [''] * (n - len(repl))
        last = max(k for k in range(n) if out[k])
        out[last] += tp
        for k in range(n):
            D[i + k] = out[k]
            if out[k] and len(out[k].split()) == 1:
                ALT[i + k] = norm(out[k])


for wrong, right in CFG.get('caption_fixes', []):   # ["como a transcrição ouviu", "Como se escreve"]
    apply([norm(x) for x in wrong.split()], [right])
CUR = {'reais': 'R$', 'real': 'R$', 'dolares': 'US$', 'dolar': 'US$'}
for i in range(len(words)):
    if not N[i].isdigit() or D[i] != words[i]['w']:
        continue
    for pat in (['#', 'a', '#', 'mil', 'C'], ['#', 'a', '#', 'C'], ['#', 'mil', 'C'], ['#', 'C']):
        seq = N[i:i + len(pat)]
        if len(seq) < len(pat) or not all((p == '#' and x.isdigit()) or (p == 'C' and x in CUR) or p == x for p, x in zip(pat, seq)):
            continue
        nums = ' '.join(words[i + k]['w'].rstrip('.,') for k in range(len(pat) - 1))
        D[i] = f'{CUR[seq[-1]]} {nums}' + trail(words[i + len(pat) - 1]['w'])
        for k in range(1, len(pat)):
            D[i + k] = ''
        break
for i in range(1, len(words)):
    if (D[i].startswith('-') or re.match(r'^\.\d', D[i])) and D[i - 1]:
        D[i - 1] += D[i]
        D[i] = ''
for i, w in enumerate(words):
    w['i'] = i
    if D[i] != w['w']:
        w['d'] = D[i]
    if ALT[i] and ALT[i] != N[i]:
        w['n'] = ALT[i]


# ---------------------------------------------------------------- legendas (uma linha, palavra principal destacada)
def sec_of(t):
    for s in SECTIONS:
        if s['a'] <= t < s['b']:
            return s['id']
    return min(SECTIONS, key=lambda s: min(abs(t - s['a']), abs(t - s['b'])))['id']


KEYS = {norm(x) for x in CFG.get('keywords', [])}
STOP = {norm(x) for x in '''a o e de do da dos das que em no na nos nas um uma uns umas para pra por com se ele ela eles elas
eu voce voces nos isso esse essa esses essas este esta aqui ali la mas ou como mais muito ja tem ter vai vou ser e foi sao
seu sua seus suas nosso nossa nossos nossas meu minha te me lhe ao aos entao quando onde qual quais porque tambem so ate
sem sobre entre depois antes ainda bem todo toda todos todas cada outra outro outros outras pode podem precisa vale faz
fazer fica ficar dar deu dele dela tudo nada coisa coisas vez forma jeito hoje agora'''.split()}
WEAK = {norm(x) for x in 'a o as os e de do da dos das que em no na nos nas um uma para pra por com se ao aos ou mas como sua seu'.split()}
MAXC, HARDC = 27, 32
UNITS = {'mil', 'milhoes', 'horas', 'hora', 'segundos', 'minutos', 'dias', 'meses', 'anos', 'reais', 'dolares', 'coisas', 'partes', 'pecas', 'itens'}


def toks(i0, i1):
    return [(D[i], i) for i in range(i0, i1) if D[i]]


def length(i0, i1):
    return len(' '.join(t for t, _ in toks(i0, i1)))


def auto_chunks(idx):
    out, cur = [], []
    for i in idx:
        if cur:
            j = cur[-1]
            gap = words[i]['s'] - words[j]['e']
            L = length(cur[0], j + 1)
            Lw = length(cur[0], i + 1)
            end_sent = re.search(r'[.?!…]$', D[j] or words[j]['w'])
            comma = re.search(r'[,;:]$', D[j] or words[j]['w'])
            brk = (end_sent or (comma and L >= 10) or (gap >= 0.28 and L >= 8) or Lw > MAXC or len(cur) >= 6)
            if brk and not end_sent and N[i] in UNITS and N[j].isdigit():
                if Lw <= HARDC:
                    brk = False
                elif len(cur) >= 3:
                    m = len(cur) - 1
                    while m > 1 and N[cur[m - 1]] in WEAK:
                        m -= 1
                    out.append(cur[:m]); cur = cur[m:] + [i]; continue
            if brk and Lw > MAXC and not (end_sent or comma):
                m = len(cur)
                while m > 1 and N[cur[m - 1]] in WEAK and length(cur[0], cur[m - 1]) >= 6:
                    m -= 1
                if m < len(cur):
                    out.append(cur[:m]); cur = cur[m:] + [i]; continue
            if brk:
                out.append(cur); cur = []
        cur.append(i)
    if cur:
        out.append(cur)
    for k in range(1, len(out)):
        c, pv = out[k], out[k - 1]
        if len(c) == 1 and re.search(r'[.?!]$', D[c[0]] or '') and len(D[c[0]]) <= 8 and len(pv) >= 3 \
                and not re.search(r'[.,?!;:]$', D[pv[-1]] or '') and N[pv[-2]] not in WEAK and length(pv[-1], c[0] + 1) <= MAXC:
            out[k] = [pv[-1]] + c; out[k - 1] = pv[:-1]
    res = []
    for c in out:
        txt = ' '.join(t for t, _ in toks(c[0], c[-1] + 1))
        if res and len(txt) <= 4 and not re.search(r'[.?!]$', D[res[-1][-1]] or '') and length(res[-1][0], c[-1] + 1) <= HARDC \
                and words[c[0]]['s'] - words[res[-1][-1]]['e'] < 0.3:
            res[-1] = res[-1] + c
        else:
            res.append(c)
    return [(c[0], c[-1] + 1) for c in res]


def pick_key(tk):
    best, bs = -1, 0
    for j, (t, i) in enumerate(tk):
        n = norm(t)
        if t.startswith(('R$', 'US$')) or re.match(r'^\d', t):
            s = 4
        elif n in KEYS or norm(words[i]['w']) in KEYS:
            s = 3
        elif n not in STOP and len(n) >= 6:
            s = 1 + len(n) / 100
        else:
            s = 0
        if s >= bs and s > 0:
            best, bs = j, s
    return best


caps = []


def flush(run):
    for i0, i1 in auto_chunks(run):
        tk = toks(i0, i1)
        if tk:
            caps.append({'a': words[i0]['s'], 'b': words[i1 - 1]['e'], 'w': [t for t, _ in tk], 'k': pick_key(tk), 'ws': [words[x]['s'] for _, x in tk]})


run = []
for i, w in enumerate(words):
    if run and w['s'] - words[run[-1]]['e'] > 1.5:
        flush(run); run = []
    run.append(i)
if run:
    flush(run)
for c in caps:
    c['a'] = round(max(0, c['a'] - 0.06), 3)
caps.sort(key=lambda c: c['a'])
card_ranges = [(c['in'], c['out']) for c in edl.get('cards', [])]
for k, c in enumerate(caps):
    nxt = caps[k + 1]['a'] if k + 1 < len(caps) else 1e9
    c['b'] = round(min(nxt, c['b'] + 0.45), 3)
    if 0 < nxt - c['b'] < 0.3:
        c['b'] = nxt
    for a, b in card_ranges:                       # nunca sob um cartão de capítulo
        if a - 0.05 < c['b'] <= b:
            c['b'] = round(a - 0.02, 3)
    c['b'] = max(c['b'], round(c['a'] + 0.2, 3))
for k in range(len(caps) - 1):
    if caps[k]['b'] > caps[k + 1]['a']:
        caps[k]['b'] = caps[k + 1]['a']

# ---------------------------------------------------------------- telas do produto
BOX, SCREENS = {}, {}
screens = job_path('screens', 'assets/screens')
for f in sorted(screens.glob('*.json')):
    d = json.loads(f.read_text())
    BOX[f.stem] = {b['name']: [b['x'], b['y'], b['w'], b['h']] for b in d.get('boxes', [])}
    SCREENS[f.stem] = f.stem
    png = screens / f'{f.stem}.png'
    if png.is_file():
        (COMP / 'assets/screens').mkdir(parents=True, exist_ok=True)
        shutil.copyfile(png, COMP / 'assets/screens' / png.name)

# ---------------------------------------------------------------- marcas pedidas e pessoas
BRANDS = {k: {**v, 'mark': copy_asset(v['mark'])} for k, v in CFG.get('brands', {}).items()}
PEOPLE = {k: {**v, 'photo': copy_asset(v['photo'])} for k, v in CFG.get('people', {}).items()}

# ---------------------------------------------------------------- apresentador
PV = job_path('presenter', 'renders/presenter.mp4')
try:
    pv_end = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(PV)],
                                  capture_output=True, text=True).stdout)
except ValueError:
    pv_end = VOICE_END
if abs(pv_end - VOICE_END) > 0.2:
    print(f'AVISO: apresentador tem {pv_end:.2f}s e a voz {VOICE_END:.2f}s')

chapters = CFG.get('chapters', {})
data = {'FPS': FPS, 'END': END, 'VOICE_END': VOICE_END, 'PV_END': round(pv_end, 3), 'PV_FRAMES': int(round(pv_end * FPS)),
        'WORDS': words, 'SECTIONS': SECTIONS, 'PIECES': PIECES, 'CUTS': [p['a'] for p in PIECES], 'FACES': FACES, 'PORT': {},
        'CAPS': caps, 'CARDS': edl.get('cards', []), 'BOX': BOX, 'SCREENS': SCREENS,
        'TITLES': CFG.get('screen_titles', {}), 'SERIES': CFG.get('series', {}), 'PROMPT_NOTE': CFG.get('prompt_note'),
        'CHAPTERS': {'cards': chapters.get('cards', {}), 'lower_thirds': chapters.get('lower_thirds', {}), 'steps': chapters.get('steps', [])},
        'LOGO': LOGO, 'BRANDS': BRANDS, 'PEOPLE': PEOPLE}
(COMP / 'data.js').write_text('window.DATA = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')

# ---------------------------------------------------------------- transcrições, seções que faltam e index.html
tdir = MOT / 'transcripts'; tdir.mkdir(exist_ok=True)
sdir = COMP / 'sections'; sdir.mkdir(exist_ok=True)
for s in SECTIONS:
    ws = [w for w in words if s['a'] - 0.3 <= w['s'] < s['b']]
    out = [f"# {s['n']:02d} {s['id']}  {s['a']:.2f}-{s['b']:.2f} s", '# use as palavras em S.w("...")', '']
    line, t0 = [], None
    for w in ws:
        t0 = w['s'] if t0 is None else t0
        line.append(w['w'] + (f"[{w['d']}]" if w.get('d') else ''))
        if re.search(r'[.?!]$', w['w']) or len(line) >= 14:
            out.append(f'{t0:8.2f}  ' + ' '.join(line)); line, t0 = [], None
    if line:
        out.append(f'{t0:8.2f}  ' + ' '.join(line))
    (tdir / f"{s['n']:02d}-{s['id']}.txt").write_text('\n'.join(out) + '\n', encoding='utf-8')
registered = set()
for f in sdir.glob('*.js'):
    text = f.read_text(encoding='utf-8')
    registered.update(re.findall(r"SA\.section\(\s*['\"]([\w-]+)['\"]", text))
    if 'SA.section(SA.D.SECTIONS[0].id' in text:
        registered.add(SECTIONS[0]['id'])
for s in SECTIONS:
    if s['id'] not in registered:
        (sdir / f"{s['n']:02d}-{s['id']}.js").write_text(
            f"/* Seção ainda sem animação: apresentador + legenda. Veja transcripts/{s['n']:02d}-{s['id']}.txt */\n"
            f"SA.section('{s['id']}', S => {{}});\n", encoding='utf-8')
index = COMP / 'index.html'
tags = '\n'.join(f'<script src="sections/{f.name}"></script>' for f in sorted(sdir.glob('*.js')))
html = re.sub(r'<!-- sections -->.*?<!-- /sections -->', lambda m: f'<!-- sections -->\n{tags}\n<!-- /sections -->',
              index.read_text(encoding='utf-8'), flags=re.S)
index.write_text(html, encoding='utf-8')
(MOT / 'cache').mkdir(exist_ok=True)
print(f'{len(words)} palavras, {len(caps)} legendas, {len(SECTIONS)} seções, {len(BOX)} telas, fim {END}s')
long = [c for c in caps if len(' '.join(c['w'])) > HARDC]
for c in long:
    print('  LEGENDA LONGA', c['a'], ' '.join(c['w']))
