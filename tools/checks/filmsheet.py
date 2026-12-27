# python3 tools/checks/filmsheet.py <dir> <tag>-<move> [cols] [cx0 cy0 cx1 cy1]: one sheet from film.mjs's pictures, numbered
import sys, glob
from PIL import Image, ImageDraw
d, t = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 10
box = tuple(int(v) for v in sys.argv[4:8]) if len(sys.argv) > 7 else (240, 0, 720, 540)
fs = sorted(f for f in glob.glob(f'{d}/{t}-[0-9][0-9].png'))
ims = [Image.open(f).convert('RGB').crop(box) for f in fs]
w = 1900 // cols; h = int(w * ims[0].size[1] / ims[0].size[0]); rows = (len(ims) + cols - 1) // cols
s = Image.new('RGB', (w * cols, h * rows))
for i, im in enumerate(ims):
    im = im.resize((w, h), Image.NEAREST); ImageDraw.Draw(im).text((4, 2), str(i), fill=(255, 255, 0)); s.paste(im, ((i % cols) * w, (i // cols) * h))
s.save(f'{d}/{t}-sheet.png')
