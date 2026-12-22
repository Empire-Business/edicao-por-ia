#!/usr/bin/env python3
"""F50 Lente Cultural — master da pessoa: fala sem respiros, cor natural da câmera.

Entrada: fonte, trechos [[a,b],...] em segundos da fonte e a transcrição com palavras.
Saída: master.mp4 (1080x1920, 30 fps, pessoa em cor natural + voz) e words.json retemporizado.
O corte é feito pela energia do áudio (não pelo fim estimado da ASR), na grade de quadros,
removendo toda lacuna > GAP e mantendo PAD de cada lado, como pede a receita f50-lente-cultural-v1.
"""
import argparse, json, subprocess, numpy as np
from pathlib import Path

FPS = 30
WARM_GRADE = (  # rejeitado pelo usuário em 15/12/2026; só com --grade warm
"curves=all='0/0.04 0.22/0.17 0.55/0.55 1/0.95',"
         "colorbalance=rs=0.10:gs=0.01:bs=-0.11:rm=0.08:gm=0.01:bm=-0.09:rh=0.05:gh=0.01:bh=-0.07,"
         "eq=saturation=1.02:contrast=1.06,vignette=angle=0.6")


def audio(src, a, b, sr=16000):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", str(src),
                          "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def keep_intervals(x, sr, gap, pad, rel_db=30.0, floor_db=-46.0):
    hop = sr // 100
    n = len(x) // hop
    db = 20 * np.log10(np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-9)
    thr = max(np.percentile(db, 98) - rel_db, floor_db)
    sp = db > thr
    runs, i = [], 0
    while i < n:
        if sp[i]:
            j = i
            while j < n and sp[j]: j += 1
            runs.append([i / 100, j / 100]); i = j
        else:
            i += 1
    runs = [r for r in runs if r[1] - r[0] >= 0.04]
    merged = []
    for r in runs:
        if merged and r[0] - merged[-1][1] <= gap: merged[-1][1] = r[1]
        else: merged.append(r)
    # stretch each edge over soft onsets/offsets (fricatives, "s", "f") up to 0.15 s
    soft = db > thr - 14
    out = []
    for a, b in merged:
        i, j = int(a * 100), int(b * 100)
        k = 0
        while i > 0 and soft[i - 1] and k < 15: i -= 1; k += 1
        k = 0
        while j < n and soft[j] and k < 15: j += 1; k += 1
        out.append([max(0.0, i / 100 - pad), min(n / 100, j / 100 + pad)])
    for k in range(len(out) - 1, 0, -1):
        if out[k][0] <= out[k - 1][1]: out[k - 1][1] = out[k][1]; out.pop(k)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", required=True)
    ap.add_argument("--segments", required=True, help='JSON: [[a,b],...] em segundos da fonte')
    ap.add_argument("--transcript", required=True)
    ap.add_argument("--vf-pre", default="transpose=2", help="filtro antes de escalar (rotação da câmera)")
    ap.add_argument("--grade", choices=["none", "warm"], default="none", help="cor da pessoa: none (natural, padrão) ou warm")
    ap.add_argument("--gap", type=float, default=0.12)
    ap.add_argument("--pad", type=float, default=0.04)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    segs = json.loads(a.segments)
    T = json.load(open(a.transcript, encoding="utf-8"))
    W = [w for s in T["segments"] for w in s.get("words", [])]
    pieces, words, tl = [], [], 0.0
    for (sa, sb) in segs:
        x = audio(a.source, sa, sb)
        for (ka, kb) in keep_intervals(x, 16000, a.gap, a.pad):
            fa = round((sa + ka) * FPS) / FPS; fb = round((sa + kb) * FPS) / FPS
            if fb - fa < 2 / FPS: continue
            pieces.append((fa, fb, tl)); tl += fb - fa
    # retime words: a word belongs to the piece containing its midpoint (or nearest)
    for w in W:
        mid = (w["start"] + w["end"]) / 2
        if not any(sa - 0.05 <= mid <= sb + 0.05 for sa, sb in segs): continue
        best = min(pieces, key=lambda p: 0 if p[0] <= mid <= p[1] else min(abs(mid - p[0]), abs(mid - p[1])))
        fa, fb, off = best
        s = off + min(max(w["start"], fa), fb) - fa; e = off + min(max(w["end"], fa), fb) - fa
        words.append({"w": w["word"].strip(), "s": round(s, 3), "e": round(max(e, s + 0.05), 3)})
    words.sort(key=lambda w: w["s"])
    # first word always at frame 0 (gancho no primeiro quadro)
    # render: one input per piece (fast seek), concat
    cmd = ["ffmpeg", "-v", "error", "-y"]
    fc = []
    grade = ("," + WARM_GRADE) if a.grade == "warm" else ""
    for k, (fa, fb, _) in enumerate(pieces):
        cmd += ["-ss", f"{fa:.4f}", "-t", f"{fb - fa:.4f}", "-i", a.source]
        nfr = round((fb - fa) * FPS)
        fc.append(f"[{k}:v]{a.vf_pre},scale=1080:1920:flags=lanczos,fps={FPS},trim=end_frame={nfr},setpts=PTS-STARTPTS{grade},format=yuv420p[v{k}]")
        dur = nfr / FPS
        fc.append(f"[{k}:a]aresample=48000,atrim=0:{dur:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.006,afade=t=out:st={max(0, dur - 0.008):.4f}:d=0.008,apad=whole_dur={dur:.4f}[a{k}]")
    fc.append("".join(f"[v{k}][a{k}]" for k in range(len(pieces))) + f"concat=n={len(pieces)}:v=1:a=1[v][a]")
    cmd += ["-filter_complex", ";".join(fc), "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "16",
            "-preset", "medium", "-c:a", "pcm_s16le", str(out / "master.mov")]
    subprocess.run(cmd, check=True)
    json.dump(words, open(out / "words.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump({"pieces": [{"src_a": p[0], "src_b": p[1], "out": round(p[2], 4)} for p in pieces], "duration": round(tl, 4)},
              open(out / "master_edl.json", "w"), indent=1)
    print(json.dumps({"pieces": len(pieces), "duration": round(tl, 3), "words": len(words)}))


if __name__ == "__main__":
    main()
