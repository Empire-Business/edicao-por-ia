"""Mixagem: voz à frente, trilha ~20 LU abaixo da voz (sobe nos cartões de capítulo e no fim, em loop com fusão),
efeitos sintetizados pedidos pelas seções, master -14 LUFS / TP <= -1.5 dBTP.
uso: audio.py [--raw-voice]   lê cache/sfx.json (render.mjs --sfx), comp/data.js e config.json ("voice", "music")
                              grava cache/audio/{master.wav, audio-qa.json, stems}"""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
MOT = Path(__file__).resolve().parents[1]
F = MOT.parent
CFG = json.loads((MOT / 'config.json').read_text())
OUT = MOT / 'cache' / 'audio'; OUT.mkdir(parents=True, exist_ok=True)
if not CFG.get('music'):
    sys.exit('informe a trilha própria ou licenciada em "music" no config.json')
MUSIC = F / CFG['music']
data = json.loads(re.sub(r'^\s*window\.DATA\s*=\s*', '', (MOT / 'comp/data.js').read_text()).rstrip().rstrip(';'))
END, VOICE_END = data['END'], data['VOICE_END']
N = int(END * SR)
rng = np.random.default_rng(7)


def decode(path, ch):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).copy()


def write(path, x):
    x = np.ascontiguousarray(x, np.float32)
    if x.ndim == 1: x = x[:, None]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', str(x.shape[1]), '-ar', str(SR), '-i', '-', '-c:a', 'pcm_f32le', str(path)], input=x.tobytes(), check=True)


def lufs(path, extra=''):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true' + extra, '-f', 'null', '-'], capture_output=True, text=True).stderr
    summ = r[r.rfind('Summary:'):]
    I = float(re.search(r'I:\s+(-?[\d.]+|-inf) LUFS', summ).group(1))
    m = re.search(r'Peak:\s+(-?[\d.]+|-inf) dBFS', summ)
    return I, (float(m.group(1)) if m else None)


# ---------------- SFX synthesis ----------------
def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=.004, r=None, curve=6.0):
    t = np.arange(n) / SR; d = n / SR
    e = np.minimum(1, t / max(a, 1e-4))
    return e * np.exp(-curve * t / d) if r is None else e * np.clip((d - t) / r, 0, 1)
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)
def sweep(f0, f1, d, shape='exp'):
    t = t_(d); f = f0 * (f1 / f0) ** (t / d) if shape == 'exp' else f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def noise(d): return rng.standard_normal(int(d * SR))
def norm(x, pk=1.0): m = np.max(np.abs(x)); return x * (pk / m) if m > 0 else x

def s_tick(f=2600, d=.035): return norm(np.sin(2 * np.pi * f * t_(d)) * env(int(d * SR), .001, curve=9))
def s_click(): return norm(hp(noise(.014), 2000) * env(int(.014 * SR), .0005, curve=8) + .5 * s_tick(3400, .014))
def s_pop(): x = sweep(900, 260, .09) * env(int(.09 * SR), .002, curve=7); return norm(x + .3 * np.pad(s_click(), (0, len(x) - len(s_click()))))
def s_thump(f0=110, f1=42, d=.38):
    x = sweep(f0, f1, d) * env(int(d * SR), .003, curve=5); n = lp(noise(d), 900) * env(int(d * SR), .001, curve=30)
    return norm(x + .35 * n)
def s_boom(): return norm(s_thump(75, 28, 1.0) + .25 * lp(noise(1.0), 300) * env(int(SR), .02, curve=4))
def s_whoosh(d=.5, lo=300, hi=5000):
    n = noise(d); out = np.zeros_like(n); k = 6
    edges = np.linspace(0, len(n), k + 1).astype(int)
    for i in range(k):  # band rises then falls
        c = lo * (hi / lo) ** (np.sin(np.pi * (i + .5) / k) * .85)
        out[edges[i]:edges[i + 1]] = bp(n, c * .6, min(c * 1.6, 20000))[edges[i]:edges[i + 1]]
    t = t_(d); e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.6
    return norm(lp(out, 9000) * e)
def s_swish(): return s_whoosh(.26, 900, 7000)
def s_swipe(): return s_whoosh(.3, 1500, 9000)
def s_card(): x = s_whoosh(.2, 1800, 6500); return norm(x + .45 * np.pad(s_thump(160, 80, .12), (0, len(x) - int(.12 * SR))))
def s_count(d=.8, n=15):
    out = np.zeros(int(d * SR) + 2000)
    for i in range(n):
        u = i / (n - 1); t0 = d * (1 - (1 - u) ** 1.7); f = 1700 + 1300 * u
        tk = s_tick(f, .022) * (.55 + .45 * u); s = int(t0 * SR); out[s:s + len(tk)] += tk
    return norm(out)
def s_roll(): return s_count(.42, 9)
def s_blip(f=1320): t = t_(.12); x = np.sin(2 * np.pi * f * t) * (t < .05) + np.sin(2 * np.pi * f * 1.5 * t) * (t >= .05); return norm(x * env(len(t), .002, curve=5))
def s_blip2(): return s_blip(1760)
def s_chime():
    t = t_(1.1); x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * dcy) for f, a, dcy in [(880, 1, 3.2), (1320, .6, 4), (1760, .3, 5.5), (2640, .15, 7)])
    return norm(x * np.minimum(1, t / .004))
def s_stamp(): x = s_thump(190, 70, .22); return norm(x + .6 * bp(noise(.22), 300, 2500) * env(int(.22 * SR), .001, curve=22))
def s_slam(): x = s_thump(130, 45, .4); return norm(x + .5 * bp(noise(.4), 150, 1800) * env(int(.4 * SR), .001, curve=18))
def s_bonk(): t = t_(.18); return norm((np.sin(2 * np.pi * 320 * t) + .4 * np.sin(2 * np.pi * 760 * t)) * env(len(t), .001, curve=14))
def s_drop(): return norm(sweep(760, 230, .16) * env(int(.16 * SR), .002, curve=5))
def s_draw(d=.4):
    n = bp(noise(d), 2200, 5200); t = t_(d); jit = .6 + .4 * np.sin(2 * np.pi * 23 * t) * np.sin(2 * np.pi * 7 * t)
    return norm(n * jit * np.sin(np.pi * t / d) ** .7)
def s_snap(): x = s_click(); y = s_pop(); return norm(np.pad(x, (0, len(y) - len(x))) + .8 * y)
def s_unplug():
    p = s_thump(240, 90, .16); d = .45; cr = np.zeros(int(d * SR))
    for _ in range(26):
        s = int(rng.uniform(.03, d - .02) * SR); c = hp(noise(.006), 2500) * env(int(.006 * SR), .0003, curve=10)
        cr[s:s + len(c)] += c * rng.uniform(.3, 1) * (1 - s / len(cr))
    out = np.zeros(len(cr)); out[:len(p)] += p; return norm(out + .55 * cr)
def s_type(d=1.8):
    out = np.zeros(int(d * SR) + 2000); t = .0
    while t < d:
        k = hp(noise(.012), 1500) * env(int(.012 * SR), .0004, curve=10) + .25 * s_tick(rng.uniform(1800, 2600), .012)
        s = int(t * SR); out[s:s + len(k)] += k * rng.uniform(.5, 1); t += rng.uniform(.055, .13)
    return norm(out)


SYN = {k[2:]: v for k, v in globals().items() if k.startswith('s_')}

# ---------------- stems ----------------
words = [w for w in data['WORDS'] if w['e'] - w['s'] > .01 and w['s'] < VOICE_END]
cues = json.loads((MOT / 'cache/sfx.json').read_text())

# voice: the voice chain (lift + smooth RMS compression + gentle de-peak); --raw-voice keeps voice.wav untouched
VCH = 'loudnorm=I=-19:LRA=9:TP=-3,acompressor=threshold=0.1:ratio=3:attack=6:release=140:knee=4:detection=rms:makeup=1,acompressor=threshold=0.35:ratio=8:attack=1:release=60:knee=2:detection=peak'
cmd = ['ffmpeg', '-v', 'error', '-i', str(F / (CFG.get('voice') or 'renders/voice.wav'))] + ([] if '--raw-voice' in sys.argv else ['-af', VCH]) + ['-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']
voice = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32)
v = np.zeros(N, np.float32); v[:min(N, len(voice))] = voice[:N]
del voice
write(OUT / 'voice_stem.wav', v)
Lv, _ = lufs(OUT / 'voice_stem.wav')

# music: loop the bed with 4 s equal-power crossfades
music = decode(MUSIC, 2)
XF = int(4 * SR)
m = np.zeros((N, 2), np.float32); pos = 0; first = True
ramp = np.sin(np.linspace(0, np.pi / 2, XF, dtype=np.float32))[:, None]
while pos < N:
    seg = music.copy()
    if not first: seg[:XF] *= ramp
    seg[-XF:] *= ramp[::-1]
    n = min(len(seg), N - pos); m[pos:pos + n] += seg[:n]
    pos += len(seg) - XF; first = False
del music
write(OUT / 'music_raw.wav', m)
Lm, _ = lufs(OUT / 'music_raw.wav')
print(f'voice {Lv:.1f} LUFS, music raw {Lm:.1f} LUFS, {END:.1f} s')

# speech mask (merged words; short pauses stay ducked so the bed never pumps)
CR = 100; nT = int(END * CR) + 1
sp = np.zeros(nT, bool)
for w in words: sp[int(max(0, w['s'] - .3) * CR):int((w['e'] + .35) * CR) + 1] = True
idx = np.flatnonzero(sp)  # fill gaps < 1.1 s
for a, b in zip(idx[:-1], idx[1:]):
    if 1 < b - a < 1.1 * CR: sp[a:b] = True
UNDER = -20.0  # music this many LU under the voice while he speaks
tgt = np.where(sp, 0.0, 7.0)
tt = np.arange(nT) / CR
for a, b in [(c['in'], c['out']) for c in data['CARDS']]: tgt[(tt >= a) & (tt < b)] = 11.0  # chapter cards: music rises
tgt[tt >= VOICE_END + .2] = 10.0  # logo ending
tgt[:int(.1 * CR)] = 0
# slew: duck fast (35 dB/s), release slower (12 dB/s)
g = np.empty(nT); g[0] = tgt[0]
for i in range(1, nT):
    d = tgt[i] - g[i - 1]; g[i] = g[i - 1] + np.clip(d, -35 / CR, 12 / CR)
base = (Lv + UNDER) - Lm
fade = np.clip((END - .15 - tt) / 1.35, 0, 1) ** 1.5  # fade out over the logo
fadein = np.clip(tt / .6, 0, 1)
lin = 10 ** ((base + g) / 20) * fade * fadein
mg = np.interp(np.arange(N) / SR, tt, lin).astype(np.float32)
m *= mg[:, None]
del mg
write(OUT / 'music_stem.wav', m)

# verification: bed under speech vs voice
spS = (np.interp(np.arange(N) / SR, tt, sp.astype(np.float32)) > .5)
write(OUT / 'music_under_speech.wav', m * spS[:, None])
del spS
Lmu, _ = lufs(OUT / 'music_under_speech.wav')
print(f'music under speech {Lmu:.1f} LUFS -> {Lv - Lmu:.1f} LU below voice')

# SFX bus
sx = np.zeros(N + 2 * SR, np.float32)
vpk = np.max(np.abs(v)); ref = vpk * 10 ** (-9 / 20)  # g=0 cue peaks 9 dB under the voice peak
miss = {}
for c in cues:
    f = SYN.get(c['k'])
    if f is None: miss[c['k']] = miss.get(c['k'], 0) + 1; continue
    s = int(c['t'] * SR)
    if s < 0 or s >= N: continue
    x = f() * ref * 10 ** (c['g'] / 20)
    sx[s:s + len(x)] += x[:len(sx) - s]
if miss: print('unknown sfx kinds (skipped):', miss)
sx = sx[:N]
write(OUT / 'sfx_stem.wav', sx)
print(f'{len(cues)} sfx cues')

mix = m; mix += (v + sx)[:, None]
del sx
write(OUT / 'mix_pre.wav', mix)
del mix, m
Lmix, _ = lufs(OUT / 'mix_pre.wav')
G = -14.0 - Lmix
for it in range(3):
    chain = f'volume={G:.2f}dB,aresample=192000,alimiter=limit={10 ** (-2.0 / 20):.4f}:attack=3:release=60:level=false:latency=1,aresample=48000'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(OUT / 'mix_pre.wav'), '-af', chain, '-c:a', 'pcm_s24le', str(OUT / 'master.wav')], check=True)
    I, TP = lufs(OUT / 'master.wav')
    print(f'master pass {it}: {I:.2f} LUFS, TP {TP:.2f} dBTP')
    if abs(I + 14) <= .2 and TP <= -1.5: break
    G += (-14.0 - I)
for k in ('music_raw.wav', 'music_under_speech.wav', 'mix_pre.wav'): (OUT / k).unlink(missing_ok=True)
json.dump({'voice_lufs': Lv, 'music_under_speech_lufs': Lmu, 'bed_below_voice_lu': round(Lv - Lmu, 1), 'master_lufs': I, 'master_tp': TP, 'sfx_cues': len(cues),
           'duration_s': END, 'voice_chain': 'raw' if '--raw-voice' in sys.argv else 'padrão',
           'music': MUSIC.name + ' (em loop, fusão de 4 s)'}, open(OUT / 'audio-qa.json', 'w'), indent=1)
