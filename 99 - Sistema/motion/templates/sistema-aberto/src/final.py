"""One command for the final render of the vídeo.
  data (build_data.py) -> section errors check -> sfx cues -> audio mix (audio.py) -> parallel 10 s video segments
  (render.mjs --segments) -> join + master audio -> renders/<name>.mp4 (+ qa/final-render.json)
usage: final.py [--name completo-v1] [--workers 6] [--resume] [--skip-data] [--allow-errors]
  --resume keeps the video segments already rendered (only when nothing changed since the interrupted run)."""
import argparse, json, shutil, subprocess, sys, time
from pathlib import Path

MOT = Path(__file__).resolve().parents[1]
F = MOT.parent
ROOT = F.parents[2]
PY = str(ROOT / '.venv/bin/python') if (ROOT / '.venv/bin/python').exists() else sys.executable
ap = argparse.ArgumentParser()
ap.add_argument('--name', default='completo-v1'); ap.add_argument('--workers', type=int, default=6)
ap.add_argument('--resume', action='store_true'); ap.add_argument('--skip-data', action='store_true'); ap.add_argument('--allow-errors', action='store_true')
a = ap.parse_args()
T0 = time.time()


def run(cmd, **kw):
    print('·', ' '.join(str(c) for c in cmd[1:3]), flush=True)
    r = subprocess.run([str(c) for c in cmd], cwd=MOT, **kw)
    if r.returncode != 0:
        sys.exit(f'step failed: {cmd}')
    return r


if not a.skip_data:
    run([PY, 'src/build_data.py'])
err = subprocess.run(['node', 'src/render.mjs', '--errors'], cwd=MOT)
if err.returncode != 0 and not a.allow_errors:
    sys.exit('a section module has errors (listed above); fix it or pass --allow-errors to render those sections as presenter + captions')
run(['node', 'src/render.mjs', '--sfx', 'cache/sfx.json'])
run([PY, 'src/audio.py'])
data = json.loads((MOT / 'comp/data.js').read_text().split('=', 1)[1].rstrip().rstrip(';'))
work = MOT / 'cache/final'; work.mkdir(parents=True, exist_ok=True)
video = work / 'video.mp4'
parts = work / '.parts-video'
if parts.exists() and not a.resume:
    shutil.rmtree(parts)
t1 = time.time()
run(['node', 'src/render.mjs', '--from', '0', '--to', 'END', '--segments', '--workers', a.workers, '--audio', 'none', '--out', video])
t2 = time.time()
out = F / 'renders' / f'{a.name}.mp4'
run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-i', MOT / 'cache/audio/master.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
     '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-shortest', '-movflags', '+faststart', out])
probe = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,size:stream=codec_name,width,height,r_frame_rate,nb_frames',
                                   '-of', 'json', str(out)], capture_output=True, text=True).stdout)
qa = {'output': str(out.relative_to(F)), 'duration_s': float(probe['format']['duration']), 'expected_s': data['END'],
      'streams': probe['streams'], 'video_render_min': round((t2 - t1) / 60, 1), 'total_min': round((time.time() - T0) / 60, 1),
      'audio': json.loads((MOT / 'cache/audio/audio-qa.json').read_text())}
(MOT / 'qa').mkdir(exist_ok=True)
(MOT / 'qa/final-render.json').write_text(json.dumps(qa, indent=1, ensure_ascii=False))
print(f"done: {out}  {qa['duration_s']:.2f} s  (video {qa['video_render_min']} min, total {qa['total_min']} min)")
shutil.rmtree(parts, ignore_errors=True)
