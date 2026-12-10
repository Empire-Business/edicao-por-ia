"""Transforma uma gravação de tela do trabalho em sequência de JPG que a janela do produto toca:
  {clip: {dir: 'assets/clips/c07/', n: <quadros>, f0: 0, rate: 1}}
Uso:  python src/clip.py 07 [--from 2.0] [--dur 6.0] [--name c07]
Procura "07*.mp4" na pasta "recordings" do config.json."""
import argparse, json, subprocess, sys
from pathlib import Path

MOT = Path(__file__).resolve().parents[1]
J = MOT.parent
CFG = json.loads((MOT / 'config.json').read_text())
SRC = J / (CFG.get('recordings') or 'assets/recordings')
ap = argparse.ArgumentParser()
ap.add_argument('n'); ap.add_argument('--from', dest='start', type=float, default=0); ap.add_argument('--dur', type=float); ap.add_argument('--name')
a = ap.parse_args()
nn = a.n.zfill(2)
mp4 = sorted(SRC.glob(f'{nn}*.mp4'))
if not mp4:
    sys.exit(f'nenhuma gravação {nn}*.mp4 em {SRC}')
name = a.name or f'c{nn}' + (f'-{int(a.start)}' if a.start else '')
out = MOT / 'comp/assets/clips' / name
if out.exists() and any(out.iterdir()):
    print(f"já existe: assets/clips/{name}/  n={len(list(out.glob('*.jpg')))}"); sys.exit(0)
out.mkdir(parents=True)
subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a.start), '-i', str(mp4[0])] + (['-t', str(a.dur)] if a.dur else []) +
               ['-an', '-vf', 'fps=30,scale=2880:1620:flags=lanczos', '-q:v', '3', '-start_number', '0', str(out / '%04d.jpg')], check=True)
n = len(list(out.glob('*.jpg')))
print(f"shot: {{ t: ..., clip: {{ dir: 'assets/clips/{name}/', n: {n}, f0: 0 }} }}")
