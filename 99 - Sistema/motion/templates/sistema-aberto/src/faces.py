"""Centro aproximado do rosto em cada pedaço do corte do apresentador (coordenadas 1920x1080), para centralizar a
aproximação e a janela do canto. Grava src/faces.json; rode build_data.py depois. Confira alguns quadros: o método é por
tom de pele e pode errar com fundo parecido (edite o json à mão se precisar)."""
import json, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

MOT = Path(__file__).resolve().parents[1]
J = MOT.parent
CFG = json.loads((MOT / 'config.json').read_text())
PRES = J / (CFG.get('presenter') or 'renders/presenter.mp4')
W, H = 384, 216


def sample(t):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t:.3f}', '-i', str(PRES), '-frames:v', '1',
                          '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    if len(raw) < W * H * 3:
        return None
    im = np.frombuffer(raw[:W * H * 3], np.uint8).reshape(H, W, 3).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    y = 0.299 * r + 0.587 * g + 0.114 * b
    cr = (r - y) * 0.713 + 128; cb = (b - y) * 0.564 + 128
    m = (cr > 138) & (cr < 175) & (cb > 85) & (cb < 125) & (y > 60)
    m[:, :int(W * .22)] = False; m[:, int(W * .78):] = False; m[int(H * .5):, :] = False
    if m.sum() < 30:
        return None
    cols, rows = m.sum(0), m.sum(1)
    return (np.average(np.arange(W), weights=cols ** 2) * 1920 / W, np.average(np.arange(H), weights=rows ** 2) * 1080 / H)


def piece(p):
    pts = [s for s in (sample(p['out_in'] + (p['out_out'] - p['out_in']) * f) for f in (.3, .5, .7)) if s]
    fx = float(np.median([s[0] for s in pts])) if pts else 960.0
    fy = float(np.median([s[1] for s in pts])) if pts else 300.0
    return {'a': p['out_in'], 'b': p['out_out'], 'fx': round(fx), 'fy': round(fy)}


edl = json.loads((J / (CFG.get('edl') or 'edit/edl.json')).read_text())
with ThreadPoolExecutor(6) as ex:
    out = list(ex.map(piece, edl['pieces']))
(MOT / 'src/faces.json').write_text(json.dumps(out, indent=0))
fx = [o['fx'] for o in out]
print(f'{len(out)} pedaços; fx mediana {np.median(fx):.0f}, de {min(fx)} a {max(fx)}')
