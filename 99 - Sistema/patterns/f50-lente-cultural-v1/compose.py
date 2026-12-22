#!/usr/bin/env python3
"""F50 Lente Cultural — compositor.

plan.json (caminhos relativos ao arquivo do plano):
{
 "master": "master/master.mov", "words": "master/words_final.json",
 "identity": {"text":"#FFFFFF","accent":"#DA5F9C","muted":"#E9DCC8",
              "sans":"<ttf>", "sans_weight":700, "script":"<ttf>"},
 "caption_y": 0.60,
 "events": [{"w": 0, "kind": "presenter", "zoom": 1.0}, {"w": 5, "kind": "card", "src": "...", "ss": 13.7, "cy": 0.4,
            "shape": "square|portrait"}, {"w": 8, "kind": "print", "src": "x.png", "angle": -1.5},
            {"w": 35, "kind": "strobe", "frames": [["src", ss], ...], "each": 3}, {"w":..,"kind":"full"|"letterbox"}],
 "phrases": [{"w": [0,1,2]}, {"w": [8,9,10,11], "hl": {"type": "script_below", "key": [12]}}, ...],
 "music": {"file": "...", "under_voice_db": 14, "fade_out": 1.0}, "tail_black": 0.0,
 "out": "renders/draft.mp4"
}
Eventos começam no início da palavra "w" (ou em "t" segundos) e vão até o próximo evento.
"""
import json
import re, subprocess, sys, math, shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np

FPS = 30; W, H = 1080, 1920
CARD = {"square": (950, 945), "portrait": (950, 1330), "wide": (950, 700)}
RADIUS = 48


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: raise SystemExit("ffmpeg falhou:\n" + " ".join(map(str, cmd)) + "\n" + r.stderr[-2500:])


def is_image(p): return Path(p).suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")


def rounded_mask(w, h, r, path):
    m = Image.new("L", (w * 4, h * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w * 4 - 1, h * 4 - 1], r * 4, fill=255)
    m.resize((w, h), Image.LANCZOS).save(path)


def cover_crop(img, w, h, cy=0.5, cx=0.5):
    s = max(w / img.width, h / img.height)
    im = img.resize((math.ceil(img.width * s), math.ceil(img.height * s)), Image.LANCZOS)
    x = int((im.width - w) * cx); y = int((im.height - h) * cy)
    return im.crop((x, y, x + w, y + h))


def enc(nfr): return ["-frames:v", str(nfr), "-r", str(FPS), "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p", "-an"]


def seg_presenter(ev, f0, nfr, master, out):
    z = ev.get("zoom", 1.0); ty = ev.get("anchor_y", 0.28)
    vf = (f"trim=start_frame={f0}:end_frame={f0 + nfr},setpts=PTS-STARTPTS,"
          f"scale={round(W * z / 2) * 2}:-2:flags=lanczos,crop={W}:{H}:(iw-{W})/2:(ih-{H})*{ty}")
    run(["ffmpeg", "-v", "error", "-y", "-i", master, "-vf", vf] + enc(nfr) + [out])


def media_input(src, ss, nfr):
    if is_image(src): return ["-loop", "1", "-framerate", str(FPS), "-t", f"{nfr / FPS + 0.2:.3f}", "-i", src]
    return ["-ss", f"{ss:.3f}", "-i", src]


HERE = Path(__file__).resolve().parent
_FACE = None


def _faces(img_bgr):
    import cv2
    global _FACE
    if _FACE is None:
        # OpenCV no Windows não abre caminhos com acento: usa uma cópia temporária
        import tempfile, shutil
        tmpx = Path(tempfile.gettempdir()) / "f50_haarcascade_frontalface.xml"
        if not tmpx.exists(): shutil.copy(HERE / "haarcascade_frontalface_default.xml", tmpx)
        _FACE = cv2.CascadeClassifier(str(tmpx))
        if _FACE.empty(): raise SystemExit("detector de rosto não carregou")
    g = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    mn = max(24, int(min(g.shape) * 0.08))
    return list(_FACE.detectMultiScale(g, 1.12, 6, minSize=(mn, mn)))


def _saliency_box(img_bgr):
    """Spectral-residual saliency (sem opencv-contrib): caixa do objeto principal."""
    import cv2
    g = cv2.cvtColor(cv2.resize(img_bgr, (128, 128)), cv2.COLOR_BGR2GRAY).astype(np.float32)
    F = np.fft.fft2(g); la = np.log(np.abs(F) + 1e-6); ph = np.angle(F)
    sr = la - cv2.blur(la, (3, 3))
    sal = np.abs(np.fft.ifft2(np.exp(sr + 1j * ph))) ** 2
    sal = cv2.GaussianBlur(sal, (9, 9), 2.5); sal /= sal.max() + 1e-9
    m = sal > max(0.25, np.percentile(sal, 85))
    ys, xs = np.nonzero(m)
    if len(xs) < 20: return None
    h, w = img_bgr.shape[:2]
    x0, x1 = np.percentile(xs, [10, 90]) / 128 * w; y0, y1 = np.percentile(ys, [10, 90]) / 128 * h
    return [x0, y0, x1 - x0, y1 - y0]


def subject_window(src, ss, dur, aspect, zoom=1.0, avoid=(), focus=None):
    """Janela de recorte (x, y, w, h em pixels da fonte) com a proporção pedida.
    Assunto = rosto(s) consistente(s) nos quadros (cabeça inteira + ombros) ou, sem rosto,
    o objeto mais saliente. avoid: faixas [y0,y1] ou retângulos [x0,y0,x1,y1] (frações) com texto
    queimado/marca. Busca a janela que (1) contém o assunto inteiro, (2) não toca o avoid,
    (3) é a maior possível (menos zoom), (4) põe o rosto no terço superior/centro."""
    import cv2
    if is_image(src):
        frames = [cv2.imdecode(np.fromfile(src, np.uint8), cv2.IMREAD_COLOR)]
    else:
        cap = cv2.VideoCapture(src); frames = []
        for k in range(3):
            cap.set(cv2.CAP_PROP_POS_MSEC, (ss + dur * (0.15 + 0.35 * k)) * 1000); ok, f = cap.read()
            if ok: frames.append(f)
    fh, fw = frames[0].shape[:2]
    per = []
    for f in frames:
        fs = [r for r in _faces(f) if r[2] >= 0.12 * min(fw, fh)]
        if fs:
            big = max(r[2] for r in fs); fs = [r for r in fs if r[2] >= 0.6 * big]
            x0 = min(r[0] for r in fs); y0 = min(r[1] for r in fs); x1 = max(r[0] + r[2] for r in fs); y1 = max(r[1] + r[3] for r in fs)
            fwid = x1 - x0; fhei = y1 - y0; hh = max(r[3] for r in fs)
            per.append([x0 - 0.30 * hh, y0 - 0.45 * hh, fwid + 0.60 * hh, fhei + 1.25 * hh])  # cabeça inteira + ombro
    kind = "face"
    if len(per) >= max(1, len(frames) // 2 + (len(frames) > 1)) - (len(frames) == 3):
        box = np.median(np.array(per), axis=0)
    else:
        kind = "salient"; sb = [b for b in (_saliency_box(f) for f in frames) if b]
        box = np.median(np.array(sb), axis=0) if sb else None
    if focus:
        box = np.array([focus[0] * fw - 1, focus[1] * fh - 1, 2, 2]); kind = "manual"
    if box is None: box = np.array([fw * 0.3, fh * 0.3, fw * 0.4, fh * 0.4]); kind = "center"
    bx0, by0 = max(0, box[0]), max(0, box[1]); bx1, by1 = min(fw, box[0] + box[2]), min(fh, box[1] + box[3])
    rects = []
    for a_ in avoid:
        rects.append((0, a_[0] * fh, fw, a_[1] * fh) if len(a_) == 2 else (a_[0] * fw, a_[1] * fh, a_[2] * fw, a_[3] * fh))
    full_w = min(fw, fh * aspect) / zoom
    best = None
    for sc in np.linspace(1.0, 0.5, 11):
        w = full_w * sc; h = w / aspect
        for x in np.linspace(0, fw - w, 21):
            for y in np.linspace(0, fh - h, 41):
                inter = max(0, min(x + w, bx1) - max(x, bx0)) * max(0, min(y + h, by1) - max(y, by0))
                cover = inter / max(1, (bx1 - bx0) * (by1 - by0))
                bad = sum(max(0, min(x + w, r[2]) - max(x, r[0])) * max(0, min(y + h, r[3]) - max(y, r[1])) for r in rects) / (w * h)
                tx = (bx0 + bx1) / 2; ty = by0 + (by1 - by0) * (0.45 if kind == "face" else 0.5)
                off = abs((tx - x) / w - 0.5) + abs((ty - y) / h - (0.42 if kind == "face" else 0.5))
                score = 4.0 * cover - 60.0 * bad + 0.8 * sc - 0.5 * off
                if best is None or score > best[0]: best = (score, x, y, w, h, cover, bad)
    _, x, y, w, h, cover, bad = best
    return [int(x), int(y), int(w) // 2 * 2, int(h) // 2 * 2], f"{kind} cobre={cover:.2f} texto={bad:.2f}"


def crop_filter(ev, nfr, cw, ch):
    if "window" in ev: win, kind = ev["window"], "manual"
    else: win, kind = subject_window(ev["src"], ev.get("ss", 0), nfr / FPS, cw / ch, ev.get("zoom", 1.0), ev.get("avoid", ()), ev.get("focus"))
    ev["_window"], ev["_framing"] = win, kind
    x, y, w, h = win
    push = ""  # 19/12 (retorno do autor): F50 sem zoom nem transição — foto parada fica parada
    return f"crop={w}:{h}:{x}:{y},scale={cw}:{ch}:flags=lanczos{push},setsar=1"


def seg_card(ev, nfr, tmp, out):
    cw, ch = CARD[ev.get("shape", "square")]
    mask = tmp / f"mask_{cw}x{ch}.png"
    if not mask.exists(): rounded_mask(cw, ch, RADIUS, mask)
    y = (H - ch) // 2 + ev.get("dy", 0)
    fc = (f"[0:v]setpts=PTS-STARTPTS,fps={FPS},{crop_filter(ev, nfr, cw, ch)},format=rgba[m];"
          f"[1:v]format=gray,loop=-1:1:0[k];[m][k]alphamerge[c];"
          f"color=black:s={W}x{H}:r={FPS}[bg];[bg][c]overlay={(W - cw) // 2}:{y}:shortest=1,format=yuv420p[v]")
    run(["ffmpeg", "-v", "error", "-y"] + media_input(ev["src"], ev.get("ss", 0), nfr) + ["-i", str(mask), "-filter_complex", fc, "-map", "[v]"] + enc(nfr) + [out])


def seg_full(ev, nfr, out):
    vf = f"setpts=PTS-STARTPTS,fps={FPS},{crop_filter(ev, nfr, W, H)}"
    run(["ffmpeg", "-v", "error", "-y"] + media_input(ev["src"], ev.get("ss", 0), nfr) + ["-vf", vf] + enc(nfr) + [out])


def seg_letterbox(ev, nfr, out):
    lh = ev.get("height", 608)
    vf = f"setpts=PTS-STARTPTS,fps={FPS},{crop_filter(ev, nfr, W, lh)},pad={W}:{H}:0:({H}-{lh})/2+{ev.get('dy', 0)}:black"
    run(["ffmpeg", "-v", "error", "-y"] + media_input(ev["src"], ev.get("ss", 0), nfr) + ["-vf", vf] + enc(nfr) + [out])


def seg_print(ev, nfr, tmp, out):
    """Print de matéria/estudo como nas referências: entra em corte seco, ocupa a largura,
    papel branco arredondado e gira devagar em 3D (perspectiva de um lado para o outro) com leve aproximação."""
    import cv2
    img = Image.open(ev["src"]).convert("RGB")
    if ev.get("crop"): img = img.crop(tuple(ev["crop"]))
    tw = ev.get("width", 1000); pad = ev.get("pad", 22)
    s = (tw - 2 * pad) / img.width; img = img.resize((tw - 2 * pad, int(img.height * s)), Image.LANCZOS)
    card = Image.new("RGBA", (tw, img.height + 2 * pad), (0, 0, 0, 0))
    m = Image.new("L", card.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, card.width - 1, card.height - 1], 30, fill=255)
    base = Image.new("RGBA", card.size, (250, 250, 248, 255)); base.paste(img, (pad, pad)); card = Image.composite(base, card, m)
    src = np.asarray(card).astype(np.float32) / 255.0
    ch_, cw_ = src.shape[:2]
    yaw0, yaw1 = ev.get("yaw", [-16, 10]); pitch = ev.get("pitch", 4); z0, z1 = ev.get("scale", [0.96, 1.02])
    f = 1400.0; d = tmp / ("print_" + Path(out).stem); d.mkdir(exist_ok=True)
    for n in range(nfr):
        u = n / max(nfr - 1, 1); e = u * u * (3 - 2 * u)  # suave, sem tranco
        yaw = pit = 0.0; sc = 1.0  # 19/12 (retorno do autor): print plano e parado, entra em corte seco
        pts = []
        for (px, py) in [(-cw_ / 2, -ch_ / 2), (cw_ / 2, -ch_ / 2), (cw_ / 2, ch_ / 2), (-cw_ / 2, ch_ / 2)]:
            x, y, z = px * sc, py * sc, 0.0
            x, z = x * np.cos(yaw) + z * np.sin(yaw), -x * np.sin(yaw) + z * np.cos(yaw)
            y, z = y * np.cos(pit) - z * np.sin(pit), y * np.sin(pit) + z * np.cos(pit)
            k = f / (f + z); pts.append([W / 2 + x * k, H / 2 + ev.get("dy", 0) + y * k])
        M = cv2.getPerspectiveTransform(np.float32([[0, 0], [cw_, 0], [cw_, ch_], [0, ch_]]), np.float32(pts))
        warp = cv2.warpPerspective(src, M, (W, H), flags=cv2.INTER_CUBIC, borderValue=(0, 0, 0, 0))
        a = warp[:, :, 3:4]; frame = (warp[:, :, :3] * a * 255).astype(np.uint8)
        Image.fromarray(frame, "RGB").save(d / f"f{n:04d}.png")
    run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", str(d / "f%04d.png")] + enc(nfr) + [out])


def seg_sheet(ev, nfr, tmp, out):
    """VP2: folha do estudo, plana e nítida (desenhada em 2x). Sobe de baixo com leve inclinação que
    se endireita, aproxima devagar e uma faixa marca-texto na cor de destaque da ID passa pelas linhas-chave."""
    import cv2, json as _j
    meta = _j.load(open(Path(ev["src"]).with_suffix(".json")))
    big = Image.open(ev["src"]).convert("RGBA"); k = 920 / big.width
    acc = np.array(hexrgb(ev.get("marker", "#FFC700")), np.float32) / 255
    base = np.asarray(big).astype(np.float32) / 255
    d = tmp / ("sheet_" + Path(out).stem); d.mkdir(exist_ok=True)
    rects = meta["rects"]; t_in = 7; t0 = ev.get("mark_start", 9); per = ev.get("mark_frames", 7)
    for n in range(nfr):
        # marca-texto: cada retângulo cresce da esquerda para a direita, um depois do outro
        layer = base.copy()
        for j, (x0, y0, x1, y1) in enumerate(rects):
            u = np.clip((n - t0 - j * (per - 2)) / per, 0, 1); u = u * u * (3 - 2 * u)
            if u <= 0: continue
            xe = int(x0 + (x1 - x0) * u)
            reg = layer[y0:y1, x0:xe, :3]; layer[y0:y1, x0:xe, :3] = reg * (0.30 + 0.70 * acc)  # multiplica (texto escuro continua legível)
        u = 1.0; e = 1.0  # 19/12 (retorno do autor): folha plana e parada, sem subir/aproximar
        sc = k; ang = 0.0; dy = ev.get("dy", 0)
        h, w = layer.shape[:2]
        M = cv2.getRotationMatrix2D((w / 2, h / 2), ang, sc)
        M[0, 2] += W / 2 - w / 2; M[1, 2] += H / 2 + dy - h / 2
        warp = cv2.warpAffine(layer, M, (W, H), flags=cv2.INTER_AREA, borderValue=(0, 0, 0, 0))
        a = warp[:, :, 3:4] * min(1.0, u * 1.6)
        # sombra suave embaixo da folha
        sh = cv2.GaussianBlur(warp[:, :, 3], (0, 0), 18) * 0.55 * min(1.0, u * 1.6)
        sh = np.roll(sh, 14, axis=0)[:, :, None]
        frame = warp[:, :, :3] * a + 0 * (1 - a) * (1 - sh)
        Image.fromarray((np.clip(frame, 0, 1) * 255).astype(np.uint8), "RGB").save(d / f"f{n:04d}.png")
    run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", str(d / "f%04d.png")] + enc(nfr) + [out])


def seg_sheet3d(ev, nfr, tmp, out):
    """VP3: a folha do estudo em 3D, diferente do giro lateral da referência: ela vem deitada
    (como um papel sobre a mesa) e se levanta até quase de frente, com um leve giro para o lado
    contrário e aproximação; sombra embaixo; marca-texto na cor da ID passa pelas linhas-chave."""
    import cv2, json as _j
    meta = _j.load(open(Path(ev["src"]).with_suffix(".json")))
    big = Image.open(ev["src"]).convert("RGBA")
    acc = np.array(hexrgb(ev.get("marker", "#ECBE4E")), np.float32) / 255
    base = np.asarray(big).astype(np.float32) / 255
    rects = meta.get("rects_v2") or meta["rects"]; t0 = ev.get("mark_start", 6); per = ev.get("mark_frames", 6)
    tw = ev.get("width", 960); k = tw / big.width
    p0, p1 = ev.get("pitch", [32, 5]); y0_, y1_ = ev.get("yaw", [12, -5]); z0, z1 = ev.get("scale", [0.90, 1.0])
    f = 1500.0; d = tmp / ("sheet3d_" + Path(out).stem); d.mkdir(exist_ok=True)
    t_in = max(int(nfr * 0.55), 8)
    for n in range(nfr):
        layer = base.copy()
        for j, r in enumerate(rects):
            (x0, y0, x1, y1), md = (r["box"], r["mode"]) if isinstance(r, dict) else (r, "marker")
            x0, y0 = max(x0, 0), max(y0, 0)
            u = np.clip((n - t0 - j * (per - 2)) / per, 0, 1); u = u * u * (3 - 2 * u)
            if u <= 0: continue
            xe = int(x0 + (x1 - x0) * u)
            if md == "tint":  # VP4: texto branco em página escura passa para a cor da ID
                reg = layer[y0:y1, x0:xe, :3]; lum = reg.mean(2, keepdims=True)
                layer[y0:y1, x0:xe, :3] = reg * (1 - lum) + (lum * acc)
            else:
                layer[y0:y1, x0:xe, :3] *= (0.30 + 0.70 * acc)
        small = cv2.resize(layer, (tw, int(layer.shape[0] * k)), interpolation=cv2.INTER_AREA)
        ch_, cw_ = small.shape[:2]
        pit = yaw = 0.0; sc = 1.0  # 19/12 (retorno do autor): folha plana e parada, entra em corte seco; só o marca-texto anima
        pts = []
        for (px, py) in [(-cw_ / 2, -ch_ / 2), (cw_ / 2, -ch_ / 2), (cw_ / 2, ch_ / 2), (-cw_ / 2, ch_ / 2)]:
            x, y, z = px * sc, py * sc, 0.0
            y, z = y * np.cos(pit) - z * np.sin(pit), y * np.sin(pit) + z * np.cos(pit)
            x, z = x * np.cos(yaw) + z * np.sin(yaw), -x * np.sin(yaw) + z * np.cos(yaw)
            kk = f / (f + z); pts.append([W / 2 + x * kk, H / 2 + ev.get("dy", 0) + y * kk])
        M = cv2.getPerspectiveTransform(np.float32([[0, 0], [cw_, 0], [cw_, ch_], [0, ch_]]), np.float32(pts))
        warp = cv2.warpPerspective(small, M, (W, H), flags=cv2.INTER_CUBIC, borderValue=(0, 0, 0, 0))
        a = np.clip(warp[:, :, 3:4], 0, 1)
        frame = warp[:, :, :3] * a
        Image.fromarray((np.clip(frame, 0, 1) * 255).astype(np.uint8), "RGB").save(d / f"f{n:04d}.png")
    run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", str(d / "f%04d.png")] + enc(nfr) + [out])


def _soft(u):
    """curva bem suave nas duas pontas (smootherstep): nada de arrancada nem de freada seca."""
    u = min(max(u, 0.0), 1.0); return u * u * u * (u * (u * 6 - 15) + 10)


def _blur_frame(fr, e, blur_max, dim):
    """fundo do estudo: desfoque gaussiano forte, preto e branco e escurecido, na intensidade e (0..1)."""
    import cv2
    if e > 0.02:
        q = cv2.resize(fr, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
        q = cv2.GaussianBlur(q, (0, 0), max(blur_max * e, 0.3))
        fr = cv2.resize(q, (W, H), interpolation=cv2.INTER_LINEAR)
    lum = fr[:, :, 0:1] * 0.299 + fr[:, :, 1:2] * 0.587 + fr[:, :, 2:3] * 0.114
    return (lum + (fr - lum) * (1 - e)) * (1 - dim * e)


def ramp_neighbor(path, nfr_ramp, side, blur_max=11.0, dim=0.42):
    """22/12 VP2: a passagem nítido↔borrado acontece no plano VIZINHO (antes/depois do estudo), nunca no fundo do
    próprio estudo — o fundo do estudo é a fala gravada naquele instante (às vezes a pessoa lendo) e não pode
    aparecer nítido. side="tail": últimos quadros do plano anterior vão borrando; "head": primeiros do seguinte desborram."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"], capture_output=True).stdout
    n = len(raw) // (W * H * 3)
    if n == 0: return
    fr = np.frombuffer(raw[:n * W * H * 3], np.uint8).reshape(n, H, W, 3).copy()
    r = min(nfr_ramp, max(n - 1, 1))
    for j in range(r):
        idx = n - r + j if side == "tail" else j
        e = _soft((j + 1) / (r + 1)) if side == "tail" else _soft(1 - (j + 1) / (r + 1))
        f = _blur_frame(fr[idx].astype(np.float32) / 255, e, blur_max, dim)
        fr[idx] = (np.clip(f, 0, 1) * 255).astype(np.uint8)
    tmp_out = str(path) + ".ramp.mp4"
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "pipe:0"] + enc(n) + [tmp_out],
                         stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    p.stdin.write(fr.tobytes()); p.stdin.close(); err = p.stderr.read().decode(errors="replace"); p.wait()
    if p.returncode: raise SystemExit("ffmpeg falhou na rampa do vizinho:\n" + err[-1500:])
    shutil.move(tmp_out, str(path))


def seg_blurcard(ev, f0, nfr, master, tmp, out, caption_y=0.60):
    """22/12/2026 (retorno do autor, padrão do F50 para estudo/notícia): o vídeo de fundo continua rodando, com desfoque
    gaussiano forte e em preto e branco (quase não dá para ver); o print aparece NO CENTRO da tela num cartão de
    cantos arredondados; a legenda desce para logo abaixo do cartão. VP2 (retorno): entrada/saída lentas e suaves
    (~0,6 s / ~0,5 s), cartão com leve movimento contínuo enquanto está na tela, marca-texto lento; o fundo do
    estudo fica SEMPRE borrado (a rampa nítido↔borrado vai para os planos vizinhos, ver ramp_neighbor)."""
    import cv2, json as _j
    # --- cartão ---------------------------------------------------------------------------------------
    img = Image.open(ev["src"]).convert("RGB")
    meta_p = Path(ev["src"]).with_suffix(".json")
    rects = []
    if meta_p.exists():
        meta = _j.load(open(meta_p, encoding="utf-8")); rects = meta.get("rects_v2") or meta.get("rects", [])
    if ev.get("crop"):
        cx0, cy0, cx1, cy1 = ev["crop"]; img = img.crop((cx0, cy0, cx1, cy1))
        rects = [(dict(r, box=[r["box"][0] - cx0, r["box"][1] - cy0, r["box"][2] - cx0, r["box"][3] - cy0]) if isinstance(r, dict)
                  else [r[0] - cx0, r[1] - cy0, r[2] - cx0, r[3] - cy0]) for r in rects]
    rad = ev.get("radius", 34); pad = ev.get("pad", 0)
    tw = min(ev.get("width", 900), W - 2 * 70)
    room = ev.get("max_h", 780)                      # cartão baixo como na referência
    k = (tw - 2 * pad) / img.width
    acc = np.array(hexrgb(ev.get("marker", "#ECBE4E")), np.float32) / 255
    base = np.asarray(img).astype(np.float32) / 255
    max_src_h = int((room - 2 * pad) / k)
    if base.shape[0] > max_src_h:
        # alto demais: mostra o topo e corta numa faixa vazia entre linhas (nunca no meio de uma linha de texto)
        g = base.mean(2); cut = max_src_h
        for y in range(max_src_h - 1, int(max_src_h * 0.7), -1):
            if g[max(y - 3, 0):y + 1].std() < 0.012: cut = y; break
        base = base[:cut]
    ch = int(round(base.shape[0] * k)) + 2 * pad
    cx = (W - tw) // 2
    cy = ev.get("y") if ev.get("y") is not None else int(H / 2 - ch / 2 + ev.get("dy", 0))   # centro da tela
    ev["_card_box"] = [cx, cy, tw, ch]
    mask = Image.new("L", (tw * 3, ch * 3), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, tw * 3 - 1, ch * 3 - 1], rad * 3, fill=255)
    mask = np.asarray(mask.resize((tw, ch), Image.LANCZOS)).astype(np.float32)[:, :, None] / 255

    tin = ev.get("in_frames", 18); tout = ev.get("out_frames", 15)
    if tin + tout > nfr - 10: s_ = (nfr - 10) / max(tin + tout, 1); tin = max(6, int(tin * s_)); tout = max(5, int(tout * s_))
    # marca-texto devagar, depois que o cartão assentou. Chaves próprias (mark_delay/mark_line_frames): o
    # mark_start/mark_frames dos planos antigos era da folha 3D e deixava o marca-texto rápido demais.
    t0m = tin + ev.get("mark_delay", 4); per = ev.get("mark_line_frames", 20)

    def card_at(n):
        layer = base.copy()
        for j, r in enumerate(rects):
            (x0, y0, x1, y1), md = (r["box"], r["mode"]) if isinstance(r, dict) else (r, "marker")
            x0, y0 = max(int(x0), 0), max(int(y0), 0); y1 = min(int(y1), layer.shape[0])
            if y1 <= y0: continue
            u = _soft((n - t0m - j * per * 0.8) / per)
            if u <= 0: continue
            xe = int(x0 + (x1 - x0) * u)
            if md == "tint":
                reg = layer[y0:y1, x0:xe]; lum = reg.mean(2, keepdims=True)
                layer[y0:y1, x0:xe] = reg * (1 - lum) + lum * acc
            else:
                layer[y0:y1, x0:xe] *= (0.30 + 0.70 * acc)
        small = cv2.resize(layer, (tw - 2 * pad, ch - 2 * pad), interpolation=cv2.INTER_AREA)
        c = np.ones((ch, tw, 3), np.float32) * (250 / 255); c[pad:pad + small.shape[0], pad:pad + small.shape[1]] = small
        return c
    sh0 = np.zeros((H, W), np.float32); sh0[cy:cy + ch, cx:cx + tw] = mask[:, :, 0]
    sh0 = cv2.GaussianBlur(np.roll(sh0, 18, axis=0), (0, 0), 28) * 0.55

    # --- fundo: a fala que continua por trás, sempre borrada ---------------------------------------
    if ev.get("bg"):
        vf = f"setpts=PTS-STARTPTS,fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}"
        cmd = ["ffmpeg", "-v", "error"] + media_input(ev["bg"], ev.get("bg_ss", 0), nfr) + ["-vf", vf]
    else:
        z = ev.get("bg_zoom", 1.12); ty = ev.get("bg_anchor_y", 0.24)
        vf = (f"trim=start_frame={f0}:end_frame={f0 + nfr},setpts=PTS-STARTPTS,"
              f"scale={round(W * z / 2) * 2}:-2:flags=lanczos,crop={W}:{H}:(iw-{W})/2:(ih-{H})*{ty}")
        cmd = ["ffmpeg", "-v", "error", "-i", master, "-vf", vf]
    raw = subprocess.run(cmd + ["-frames:v", str(nfr), "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"], capture_output=True).stdout
    nb = len(raw) // (W * H * 3)
    bgs = np.frombuffer(raw[:nb * W * H * 3], np.uint8).reshape(nb, H, W, 3) if nb else np.zeros((1, H, W, 3), np.uint8)
    blur_max = ev.get("blur", 11.0); dim = ev.get("dim", 0.42)
    drift = ev.get("drift", [1.0, 1.035, 14])         # leve movimento contínuo: aproxima 3,5 % e sobe 14 px no plano todo
    enc_cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "pipe:0"] + enc(nfr) + [out]
    proc = subprocess.Popen(enc_cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    for n in range(nfr):
        fr = _blur_frame(bgs[min(n, len(bgs) - 1)].astype(np.float32) / 255, 1.0, blur_max, dim)
        if n < tin: a = _soft((n + 1) / (tin + 1)); mode = "in"
        elif n >= nfr - tout: a = _soft((nfr - n) / (tout + 1)); mode = "out"
        else: a = 1.0; mode = "hold"
        if a > 0.005:
            g = n / max(nfr - 1, 1)                                   # deriva lenta e constante do começo ao fim
            sc = drift[0] + (drift[1] - drift[0]) * g
            oy = -drift[2] * g
            if mode == "in": sc *= 0.95 + 0.05 * a; oy += 70 * (1 - a)
            if mode == "out": sc *= 0.975 + 0.025 * a; oy += 36 * (1 - a)
            c = card_at(n)
            cwn, chn = max(2, int(round(tw * sc))), max(2, int(round(ch * sc)))
            c2 = cv2.resize(c, (cwn, chn), interpolation=cv2.INTER_AREA if sc < 1 else cv2.INTER_CUBIC)
            m2 = cv2.resize(mask, (cwn, chn), interpolation=cv2.INTER_LINEAR)[:, :, None] * a
            px = int(round(cx + (tw - cwn) / 2)); py = int(round(cy + (ch - chn) / 2 + oy))
            fr = fr * (1 - np.roll(sh0, int(oy), axis=0)[:, :, None] * a)
            ys, xs = slice(max(py, 0), min(py + chn, H)), slice(max(px, 0), min(px + cwn, W))
            cy0, cx0 = ys.start - py, xs.start - px
            reg = fr[ys, xs]; cc = c2[cy0:cy0 + reg.shape[0], cx0:cx0 + reg.shape[1]]; mm = m2[cy0:cy0 + reg.shape[0], cx0:cx0 + reg.shape[1]]
            fr[ys, xs] = cc * mm + reg * (1 - mm)
        proc.stdin.write((np.clip(fr, 0, 1) * 255).astype(np.uint8).tobytes())
    proc.stdin.close(); err = proc.stderr.read().decode(errors="replace"); proc.wait()
    if proc.returncode: raise SystemExit("ffmpeg falhou no blurcard:\n" + err[-1500:])
    ev["_framing"] = f"blurcard {tw}x{ch}@{cx},{cy}"


def seg_split(ev, f0, nfr, master, tmp, out):
    """VP5: gancho em tela dividida com divisão difusa. Em cima, sequência rápida de B-roll (cada troca com
    punch-in de 6 quadros); embaixo, a pessoa (da fala). A emenda é um degradê suave, sem linha."""
    import cv2
    split_y = ev.get("split_y", 900); feather = ev.get("feather", 220)
    py0 = ev.get("person_crop_y", 280); px_z = ev.get("person_zoom", 1.0)
    # pessoa
    pw = round(W * px_z / 2) * 2
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", master, "-vf",
        f"trim=start_frame={f0}:end_frame={f0 + nfr},setpts=PTS-STARTPTS,scale={pw}:-2:flags=lanczos,crop={W}:{H - split_y + feather}:(iw-{W})/2:{py0},format=rgb24",
        "-f", "rawvideo", "-"], capture_output=True).stdout
    ph = H - split_y + feather
    person = np.frombuffer(raw, np.uint8).reshape(-1, ph, W, 3)
    top_h = split_y + feather // 2
    # B-roll de cima
    tops = []
    pieces = ev["top"]
    for j, pc in enumerate(pieces):
        t0 = pc["t"]; t1 = pieces[j + 1]["t"] if j + 1 < len(pieces) else (f0 + nfr) / FPS
        n = round(t1 * FPS) - round(t0 * FPS)
        x, y, w, h = pc["window"]
        r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{pc['ss']:.3f}", "-i", pc["src"], "-frames:v", str(n), "-vf",
            f"fps={FPS},crop={w}:{h}:{x}:{y},scale={W}:{top_h}:flags=lanczos,format=rgb24", "-f", "rawvideo", "-"], capture_output=True).stdout
        fr = np.frombuffer(r, np.uint8).reshape(-1, top_h, W, 3)
        while len(fr) < n: fr = np.concatenate([fr, fr[-1:]])
        for k in range(n):
            im = fr[k]
            if False:  # 19/12 (retorno do autor): sem punch-in/zoom nas trocas do gancho (corte seco)
                z = 1.0 + 0.10 * (1 - k / 6) ** 2
                big = cv2.resize(im, (int(W * z), int(top_h * z)), interpolation=cv2.INTER_LINEAR)
                oy = (big.shape[0] - top_h) // 2; ox = (big.shape[1] - W) // 2
                im = big[oy:oy + top_h, ox:ox + W]
            tops.append(im)
    yy = np.arange(H, dtype=np.float32)
    a = np.clip((split_y + feather / 2 - yy) / feather, 0, 1); a = a * a * (3 - 2 * a)  # 1 em cima, 0 embaixo
    a = a[:, None, None]
    proc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "pipe:0"] + enc(nfr) + [out], stdin=subprocess.PIPE)
    for n in range(nfr):
        canvas = np.zeros((H, W, 3), np.float32)
        p = person[min(n, len(person) - 1)].astype(np.float32); canvas[split_y - feather:split_y - feather + ph] = p[:H - (split_y - feather)]
        t = np.zeros((H, W, 3), np.float32); t[:top_h] = tops[min(n, len(tops) - 1)]
        canvas = t * a + canvas * (1 - a)
        proc.stdin.write(np.clip(canvas, 0, 255).astype(np.uint8).tobytes())
    proc.stdin.close(); proc.wait()


def seg_strobe(ev, nfr, tmp, out):
    shape = ev.get("shape", "square"); cw, ch = CARD[shape]
    mask = Image.new("L", (cw, ch), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, cw - 1, ch - 1], RADIUS, fill=255)
    d = tmp / ("strobe_" + Path(out).stem); d.mkdir(exist_ok=True)
    each = ev.get("each", 3); frames = []
    for k, (src, ss, *rest) in enumerate(ev["frames"]):
        cy = rest[0] if rest else 0.5
        if is_image(src): im = Image.open(src).convert("RGB")
        else:
            raw = d / f"raw{k}.png"
            run(["ffmpeg", "-v", "error", "-y", "-ss", f"{ss:.3f}", "-i", src, "-frames:v", "1", str(raw)]); im = Image.open(raw).convert("RGB")
        c = cover_crop(im, cw, ch, cy)
        f = Image.new("RGB", (W, H), "black"); f.paste(c, ((W - cw) // 2, (H - ch) // 2), mask)
        frames.append(f)
    n = 0
    while n < nfr:
        frames[(n // each) % len(frames)].save(d / f"f{n:04d}.png"); n += 1
    run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", str(d / "f%04d.png")] + enc(nfr) + [out])


# ---------------- captions ----------------
class Typo:
    def __init__(self, idt):
        self.idt = idt
        self.fonts = {}

    def sans(self, size):
        k = ("s", size)
        if k not in self.fonts:
            f = ImageFont.truetype(self.idt["sans"], size)
            try: f.set_variation_by_axes([self.idt.get("sans_weight", 700)])
            except Exception: pass
            self.fonts[k] = f
        return self.fonts[k]

    def script(self, size):
        k = ("c", size)
        if k not in self.fonts:
            f = ImageFont.truetype(self.idt["script"], size)
            if self.idt.get("script_weight"):
                try: f.set_variation_by_axes([self.idt["script_weight"]])
                except Exception: pass
            self.fonts[k] = f
        return self.fonts[k]


def word_width(font, text, track):
    return sum(font.getlength(ch) + track for ch in text) - track if text else 0


def draw_word(dr, font, text, x, ybase, track, fill):
    for ch in text:
        dr.text((x, ybase), ch, font=font, fill=fill, anchor="ls"); x += font.getlength(ch) + track
    return x


def hexrgb(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


MAXW = 0.80 * W  # VP2: legenda e destaques ficam dentro de 80% da largura


def fit_sans(typo, size, words, frac=1.0):
    while size > 24:
        f = typo.sans(size); tr = -0.03 * size
        tot = sum(word_width(f, w, tr) for w in words) + f.getlength(" ") * 0.92 * (len(words) - 1)
        if tot <= MAXW * frac: return f, tr, size
        size -= 2
    return typo.sans(size), -0.03 * size, size


def line_layout(font, words, track):
    space = font.getlength(" ") * 0.92
    ws = [word_width(font, w, track) for w in words]
    total = sum(ws) + space * (len(words) - 1)
    xs, x = [], (W - total) / 2
    for w in ws: xs.append(x); x += w + space
    return xs


def render_state(typo, idt, words, ph, visible_upto, ycen):
    """words: list of word texts of phrase; visible_upto: index count visible (global indices handled outside)."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dr = ImageDraw.Draw(layer)
    white = hexrgb(idt["text"]) + (255,); acc = hexrgb(idt["accent"]) + (255,)
    ids = ph["w"]; hl = ph.get("hl"); key = hl.get("key", []) if hl else []
    base_size = idt.get("size", 62); track = -0.03 * base_size
    vis = lambda i: i < visible_upto
    Y = ycen * H
    if not hl or hl.get("type") == "big":
        size = int(base_size * (hl.get("scale", 1.9) if hl else 1))
        txt = [words[i] for i in ids + key] if hl else [words[i] for i in ids]
        f, tr, size = fit_sans(typo, size, txt)
        allids = ids + key if hl else ids
        col = acc if (hl and hl.get("accent")) else white
        xs = line_layout(f, txt, tr)
        for x, t, i in zip(xs, txt, allids):
            if vis(i): draw_word(dr, f, t, x, Y + size * 0.36, tr, col)
    elif hl["type"] == "script_below":
        f, track, _ = fit_sans(typo, base_size, [words[i] for i in ids]); xs = line_layout(f, [words[i] for i in ids], track)
        y1 = Y - base_size * 0.35
        for x, i in zip(xs, ids):
            if vis(i): draw_word(dr, f, words[i], x, y1, track, white)
        if key and vis(key[0]):
            ss = int(base_size * hl.get("scale", 2.5))
            txt = " ".join(words[i] for i in key)
            if not hl.get("keep_punct"): txt = txt.rstrip("?.,!")  # VP6: pergunta do gancho mantém "?"
            while ss > 40 and typo.script(ss).getlength(txt) > MAXW * 1.05: ss -= 4
            fs = typo.script(ss)
            wdt = fs.getlength(txt); x0 = (W - wdt) / 2; yb = y1 + ss * 0.78
            tl = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(tl).text((x0, yb), txt, font=fs, fill=(255, 255, 255, 255), anchor="ls", stroke_width=max(1, ss // 60), stroke_fill=(255, 255, 255, 255))
            if hl.get("gradient", False):  # retorno do autor: destaque sem degradê por padrão
                g = np.zeros((H, W, 4), np.uint8); a = np.asarray(tl)[:, :, 3]
                ramp = np.clip((np.arange(W) - x0) / max(wdt, 1), 0, 1)[None, :]
                ramp = np.clip((ramp - 0.55) / 0.35, 0, 1)
                for c in range(3): g[:, :, c] = (acc[c] * (1 - ramp) + 255 * ramp).astype(np.uint8)
                g[:, :, 3] = a; tl = Image.fromarray(g, "RGBA")
            else:
                col = Image.new("RGBA", (W, H), acc); col.putalpha(tl.getchannel("A")); tl = col
            if hl.get("diffuse_shadow", True):  # VP3: sombra difusa só no destaque
                shd = Image.new("RGBA", (W, H), (0, 0, 0, 0))
                shd.putalpha(tl.getchannel("A").filter(ImageFilter.GaussianBlur(26)).point(lambda v: min(255, int(v * 1.1))))
                layer = Image.alpha_composite(layer, shd)
            layer = Image.alpha_composite(layer, tl); dr = ImageDraw.Draw(layer)
    elif hl["type"] == "script_above_bold":
        fsz = int(base_size * hl.get("script_scale", 1.7)); fs = typo.script(fsz)
        txt = " ".join(words[i] for i in ids)
        if ids and vis(ids[0]):
            wdt = fs.getlength(txt); dr.text(((W - wdt) / 2 - base_size * 0.6, Y - base_size * 0.05), txt, font=fs, fill=white, anchor="ls")
        bsz = int(base_size * hl.get("scale", 1.75)); fb = typo.sans(bsz); trb = -0.03 * bsz
        kt = [words[i] for i in key]; xs = line_layout(fb, kt, trb)
        for x, t, i in zip(xs, kt, key):
            if vis(i): draw_word(dr, fb, t, x + base_size * 0.4, Y + bsz * 0.72, trb, acc)
    # soft shadow
    a = layer.getchannel("A")
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sh.putalpha(a.filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * 0.55)))
    sh2 = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sh2.putalpha(a.filter(ImageFilter.GaussianBlur(3)).point(lambda v: int(v * 0.45)))
    out = Image.alpha_composite(Image.alpha_composite(sh, sh2), layer)
    return out


def build_captions(plan, words, dur, tmp, idt):
    typo = Typo(idt); texts = [w["w"] for w in words]
    d = tmp / "captions"; d.mkdir(exist_ok=True)
    phrases = plan["phrases"]; states = []  # (t, png)
    blank = d / "blank.png"; Image.new("RGBA", (W, H), (0, 0, 0, 0)).save(blank)
    ycen = plan.get("caption_y", 0.60)
    for k, ph in enumerate(phrases):
        allw = ph["w"] + (ph.get("hl") or {}).get("key", [])
        t_start = words[min(allw)]["s"]
        t_end = words[min(phrases[k + 1]["w"] + (phrases[k + 1].get("hl") or {}).get("key", []))]["s"] if k + 1 < len(phrases) else dur
        wins = plan.get("_caption_windows", [])
        events = sorted(set([words[i]["s"] for i in allw] +
                            [tb for (wa, wb, _) in wins for tb in (wa, wb) if t_start < tb < t_end]))
        for j, t in enumerate(events):
            upto = max(i for i in allw if words[i]["s"] <= t + 1e-6) + 1
            p = d / f"p{k:03d}_{j:02d}.png"
            y = ph.get("y", ycen)
            for (wa, wb, wy) in wins:   # enquanto o estudo está na tela, a legenda fica logo abaixo do cartão
                if wa - 1e-6 <= t < wb - 1e-6: y = wy
            render_state(typo, idt, texts, ph, upto, y).save(p)
            states.append((t, p))
        states.append((t_end, None))
    # concat list (frame-quantized)
    lst = d / "list.txt"; lines = []; cur_t, cur_p = 0.0, blank
    seq = sorted([(round(t * FPS), p) for t, p in states], key=lambda x: x[0])
    timeline = []
    for f, p in seq:
        if timeline and timeline[-1][0] == f: timeline[-1] = (f, p or timeline[-1][1] if p else None) if p else timeline[-1]
        else: timeline.append((f, p))
    total = round(dur * FPS); cf, cp = 0, blank
    for f, p in timeline:
        if f > cf: lines.append(f"file '{cp.as_posix()}'\nduration {(f - cf) / FPS:.5f}")
        cf, cp = max(cf, f), (p or blank)
    if total > cf: lines.append(f"file '{cp.as_posix()}'\nduration {(total - cf) / FPS:.5f}")
    lines.append(f"file '{cp.as_posix()}'")
    lst.write_text("\n".join(lines) + "\n", encoding="utf-8")
    # mapa exato quadro -> estado (o concat de imagens desalinha alguns quadros; o mapa não)
    fmap = [blank] * total; cf, cp = 0, blank
    for f, p in timeline + [(total, None)]:
        for k in range(cf, min(f, total)): fmap[k] = cp
        cf, cp = max(cf, f), (p or blank)
    return lst, fmap


# ---------------- audio ----------------
def lufs(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(r.split("I:")[-1].split("LUFS")[0])


def clean_ss(src, ss, dur, edge=0.3):
    """Evita que o clipe baixado traga um corte próprio na ponta (1-8 quadros de outra cena piscando).

    Procura cortes do próprio clipe em [ss, ss+dur]; se houver um nos primeiros `edge` s, começa logo
    depois dele; se houver um nos últimos `edge` s, recua o início para o plano terminar antes dele.
    """
    def cuts_in(a, b):
        r = subprocess.run(["ffmpeg", "-hide_banner", "-ss", f"{max(a, 0):.3f}", "-t", f"{b - a:.3f}", "-i", src, "-an", "-vf",
                            "scale=160:-2,select='gt(scene,0.25)',showinfo", "-f", "null", "-"], capture_output=True, text=True)
        return [max(a, 0) + float(m) for m in re.findall(r"pts_time:([0-9.]+)", r.stderr)]
    for _ in range(3):
        cs = [c for c in cuts_in(ss, ss + dur + 0.05) if c > ss + 0.5 / FPS]
        head = [c for c in cs if c - ss <= edge]; tail = [c for c in cs if ss + dur - c <= edge]
        if head: ss = max(head) + 2 / FPS; continue
        if tail:
            new = min(tail) - dur - 2 / FPS
            if new >= 0 and not [c for c in cs if new < c < min(tail)]: ss = new; continue
        break
    return round(ss, 3)


def snap_to_master_cuts(plan, evs, starts, master, total):
    """Encaixa entradas, trocas e saídas de B-roll nos cortes da fala (master_edl.json).

    Retorno do usuário 15/12/2026: o corte da fala e o corte do B-roll têm de coincidir. Sem isso a
    pessoa aparece por 3-12 quadros entre um corte da fala e a entrada/saída do B-roll. Medido nas
    referências: nenhum plano da pessoa dura menos de 0,53 s (80 planos). Regras:
      - fronteira pessoa<->B-roll vai para o corte da fala mais próximo a até `snap_to_cut_s` (0,6 s);
      - troca B-roll->B-roll vai para um corte a até `snap_inrun_s` (0,3 s), se houver;
      - nenhum plano pode ficar abaixo dos mínimos depois do encaixe;
      - no fim, qualquer plano da pessoa < `min_presenter_shot_s` (0,5 s) interrompe o render.
    """
    edl_p = Path(master).with_name("master_edl.json")
    if not edl_p.exists(): return starts, []
    cuts = sorted({round(p["out"] * FPS) for p in json.load(open(edl_p, encoding="utf-8"))["pieces"]} - {0})
    BRK = ("card", "full", "letterbox", "print", "strobe")
    isb = [ev["kind"] in BRK for ev in evs]
    w_io = round(plan.get("snap_to_cut_s", 0.6) * FPS); w_in = round(plan.get("snap_inrun_s", 0.3) * FPS)
    min_run = plan.get("min_broll_run_s", 0.6); min_iso = plan.get("min_broll_isolated_s", 0.85)
    min_pres = plan.get("min_presenter_shot_s", 0.5)
    st = list(starts); log = []

    def ok(s, only):
        e = s[1:] + [total]
        for i in only:
            if i < 0 or i >= len(evs): continue
            d = (e[i] - s[i]) / FPS
            if d <= 0: return False
            if isb[i] and evs[i]["kind"] != "strobe":
                lim = min_run if ((i > 0 and isb[i - 1]) or (i + 1 < len(evs) and isb[i + 1])) else min_iso
                if d + 1e-6 < lim: return False
        return True

    for i in range(1, len(evs)):
        if isb[i - 1] == isb[i] and not isb[i]: continue
        win = w_in if (isb[i - 1] and isb[i]) else w_io
        cands = sorted((abs(c - st[i]), c) for c in cuts if abs(c - st[i]) <= win and c != st[i])
        for _, c in cands:
            trial = st[:i] + [c] + st[i + 1:]
            if ok(trial, (i - 1, i)):
                log.append({"event": i, "from_s": round(st[i] / FPS, 3), "to_s": round(c / FPS, 3)}); st = trial; break
    # Conferência: planos da pessoa recortados por cortes da fala + fronteiras de B-roll.
    bounds = sorted(set(st[1:] + cuts + [total]))
    ends = st[1:] + [total]; bad = []
    for i in range(len(evs)):
        if isb[i]: continue
        pts = [st[i]] + [b for b in bounds if st[i] < b < ends[i]] + [ends[i]]
        for a, b in zip(pts, pts[1:]):
            if (b - a) / FPS + 1e-6 < min_pres: bad.append(f"pessoa {a / FPS:.2f}-{b / FPS:.2f}s ({(b - a) / FPS:.2f}s)")
    if bad and not plan.get("allow_short_presenter"):
        raise SystemExit("Corte da fala fora de sincronia com o B-roll (pessoa pisca):\n  " + "\n  ".join(bad))
    return st, log


def main():
    plan_path = Path(sys.argv[1]).resolve(); base = plan_path.parent
    plan = json.load(open(plan_path, encoding="utf-8"))
    rp = lambda p: str((base / p).resolve()) if p and not Path(p).is_absolute() else p
    master = rp(plan["master"]); words = json.load(open(rp(plan["words"]), encoding="utf-8"))
    idt = dict(plan["identity"]); idt["sans"] = rp(idt["sans"]); idt["script"] = rp(idt["script"])
    tmp = base / "tmp_compose"; tmp.mkdir(exist_ok=True)
    vdur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", master], capture_output=True, text=True).stdout)
    dur = round((vdur + plan.get("tail_black", 0)) * FPS) / FPS
    evs = plan["events"]
    starts = [0 if i == 0 else round((ev["t"] if "t" in ev else words[ev["w"]]["s"]) * FPS) for i, ev in enumerate(evs)]
    starts, snaps = snap_to_master_cuts(plan, evs, starts, master, round(dur * FPS))
    ends = starts[1:] + [round(dur * FPS)]
    # Regras de duração medidas nas referências + retorno do usuário (15/12/2026):
    # B-roll nunca pisca. Em sequência: >= 0.6 s; imagem isolada (entre falas na câmera): >= 0.85 s.
    # Strobe é a única exceção. Violação interrompe antes de renderizar.
    BR = ("card", "full", "letterbox", "print")
    errs = []
    for i, (ev, f0, f1) in enumerate(zip(evs, starts, ends)):
        if ev["kind"] not in BR: continue
        d = (f1 - f0) / FPS
        prev_b = i > 0 and evs[i - 1]["kind"] in BR + ("strobe",)
        next_b = i + 1 < len(evs) and evs[i + 1]["kind"] in BR + ("strobe",)
        lim = plan.get("min_broll_run_s", 0.6) if (prev_b or next_b) else plan.get("min_broll_isolated_s", 0.85)
        if d + 1e-6 < lim: errs.append(f"evento {i} ({ev['kind']} {Path(ev.get('src', '')).name}) dura {d:.2f}s < {lim}s")
    if errs and not plan.get("allow_short_broll"):
        raise SystemExit("B-roll curto demais (pisca):\n  " + "\n  ".join(errs))
    segs = []; edl = []; cap_windows = []; blurcards = []
    for i, (ev, f0, f1) in enumerate(zip(evs, starts, ends)):
        nfr = f1 - f0; out = str(tmp / f"seg{i:03d}.mp4")
        if nfr <= 0: continue
        for key in ("src",):
            if key in ev: ev[key] = rp(ev[key])
        if "frames" in ev: ev["frames"] = [[rp(x[0])] + x[1:] for x in ev["frames"]]
        k = ev["kind"]
        if k in ("card", "full", "letterbox") and not is_image(ev["src"]) and not ev.get("keep_ss"):
            ev["ss"] = clean_ss(ev["src"], ev.get("ss", 0), nfr / FPS)
        if "top" in ev: ev["top"] = [dict(pc, src=rp(pc["src"])) for pc in ev["top"]]
        if k == "presenter": seg_presenter(ev, f0, nfr, master, out)
        elif k == "split": seg_split(ev, f0, nfr, master, tmp, out)
        elif k == "card": seg_card(ev, nfr, tmp, out)
        elif k == "full": seg_full(ev, nfr, out)
        elif k == "letterbox": seg_letterbox(ev, nfr, out)
        # 22/12/2026: padrão do F50 para estudo/notícia = "blurcard" (fundo borrado P&B + cartão no centro).
        # Estilos antigos só quando o plano pede: "sheet3d", "sheet", "flat" (print parado no preto).
        elif k == "print" and ev.get("style", "blurcard") == "blurcard":
            seg_blurcard(ev, f0, nfr, master, tmp, out, plan.get("caption_y", 0.60))
            _x, _y, _w, _h = ev["_card_box"]
            cap_windows.append((f0 / FPS, f1 / FPS, min((_y + _h + ev.get("caption_gap", 78)) / H, 0.80)))
            blurcards.append(i)
        elif k == "print" and ev.get("style") == "sheet3d": seg_sheet3d(ev, nfr, tmp, out)
        elif k == "print" and ev.get("style") == "sheet": seg_sheet(ev, nfr, tmp, out)
        elif k == "print": seg_print(ev, nfr, tmp, out)
        elif k == "strobe": seg_strobe(ev, nfr, tmp, out)
        elif k == "black": run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"color=black:s={W}x{H}:r={FPS}"] + enc(nfr) + [out])
        segs.append(out); print(f"seg {i:02d} {k:9s} {f0 / FPS:6.2f}-{f1 / FPS:6.2f} {ev.get('_framing', '')}", flush=True)
        edl.append({"i": i, "kind": k, "start": round(f0 / FPS, 3), "end": round(f1 / FPS, 3), "src": ev.get("src"), "ss": ev.get("ss"),
                    "window": ev.get("_window"), "framing": ev.get("_framing")})
    # estudo (blurcard): o fundo do estudo nunca aparece nítido. 22/12 (retorno do autor): a passagem cena → estudo e
    # estudo → cena é um corte seco normal (jump cut); só o cartão entra/sai suave. A rampa de desfoque nos
    # planos vizinhos fica desligada por padrão (neighbor_ramp_frames > 0 liga de novo).
    for i in blurcards:
        ev = evs[i]; rf = ev.get("neighbor_ramp_frames", 0)
        if rf <= 0: continue
        if i > 0 and (i - 1) not in blurcards and (tmp / f"seg{i - 1:03d}.mp4").exists():
            ramp_neighbor(tmp / f"seg{i - 1:03d}.mp4", rf, "tail", ev.get("blur", 11.0), ev.get("dim", 0.42))
        if i + 1 < len(evs) and (i + 1) not in blurcards and (tmp / f"seg{i + 1:03d}.mp4").exists():
            ramp_neighbor(tmp / f"seg{i + 1:03d}.mp4", rf, "head", ev.get("blur", 11.0), ev.get("dim", 0.42))
    plan["_caption_windows"] = cap_windows
    json.dump(edl, open(base / "edl_compose.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(snaps, open(base / "snap_to_cuts.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    cl = tmp / "segs.txt"; cl.write_text("".join(f"file '{Path(s).as_posix()}'\n" for s in segs))
    basev = tmp / "base.mp4"
    # Junta decodificando (concat filter): o concat demuxer com -c copy perdia quadros nas emendas e
    # desalinhava imagem e voz. Cada trecho já tem o número exato de quadros.
    ins = sum((["-i", s] for s in segs), [])
    fcat = "".join(f"[{j}:v]settb=1/{FPS},setpts=N,setsar=1[s{j}];" for j in range(len(segs))) + \
        "".join(f"[s{j}]" for j in range(len(segs))) + f"concat=n={len(segs)}:v=1:a=0,format=yuv420p[v]"
    run(["ffmpeg", "-v", "error", "-y"] + ins + ["-filter_complex", fcat, "-map", "[v]", "-r", str(FPS),
         "-c:v", "libx264", "-crf", "14", "-preset", "medium", "-an", str(basev)])
    caplist, fmap = build_captions(plan, words, dur, tmp, idt)
    # audio: voice + music
    voice = tmp / "voice.wav"
    run(["ffmpeg", "-v", "error", "-y", "-i", master, "-vn", "-ac", "2", "-ar", "48000", "-af", f"apad=whole_dur={dur:.4f}", str(voice)])
    vl = lufs(voice); mix = tmp / "mix.wav"
    m = plan.get("music")
    if m:
        mus = rp(m["file"]); mraw = tmp / "music.wav"
        run(["ffmpeg", "-v", "error", "-y", "-ss", f"{m.get('start', 0):.2f}", "-i", mus, "-t", f"{dur:.4f}", "-af", m.get("af", "anull"), "-ac", "2", "-ar", "48000", str(mraw)])
        ml = lufs(mraw); g = (vl - m.get("under_voice_db", 14)) - ml
        fo = m.get("fade_out", 1.0)
        run(["ffmpeg", "-v", "error", "-y", "-i", str(voice), "-i", str(mraw), "-filter_complex",
             f"[1:a]volume={g:.2f}dB,afade=t=out:st={dur - fo:.3f}:d={fo}[mm];[0:a][mm]amix=inputs=2:normalize=0:duration=first[a]", "-map", "[a]", str(mix)])
    else:
        shutil.copy(voice, mix)
    gain = plan.get("target_lufs", -14) - lufs(mix)
    out = rp(plan["out"]); Path(out).parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", str(basev), "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "pipe:0", "-i", str(mix),
           "-filter_complex", f"[0:v][1:v]overlay=0:0:format=auto:shortest=0,format=yuv420p[v];[2:a]volume={gain:.2f}dB,alimiter=limit=0.89:level=false[a]",
           "-map", "[v]", "-map", "[a]", "-t", f"{dur:.4f}", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    cache = {}
    try:
        for pth in fmap:
            if pth not in cache:
                if len(cache) > 8: cache.clear()
                cache[pth] = np.asarray(Image.open(pth).convert("RGBA")).tobytes()
            proc.stdin.write(cache[pth])
        proc.stdin.close()
    except BrokenPipeError:
        pass
    err = proc.stderr.read().decode(errors="replace"); proc.wait()
    if proc.returncode: raise SystemExit("ffmpeg falhou na montagem final:\n" + err[-2000:])
    print(json.dumps({"out": out, "dur": dur, "segments": len(segs), "voice_lufs": round(vl, 1), "final_lufs": round(lufs(out), 1)}))


if __name__ == "__main__":
    main()
