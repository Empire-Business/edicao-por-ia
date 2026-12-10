"""contact sheet: sheet.py OUT.jpg cols width files..."""
import sys
from PIL import Image, ImageDraw
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); files = sys.argv[4:]
h = w * 9 // 16; rows = (len(files) + cols - 1) // cols
S = Image.new('RGB', (cols * w, rows * (h + 22)), (40, 40, 40)); d = ImageDraw.Draw(S)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS)
    x, y = (i % cols) * w, (i // cols) * (h + 22)
    S.paste(im, (x, y + 22)); d.text((x + 6, y + 4), f.split('/')[-1], fill=(255, 255, 0))
S.save(out, quality=88)
