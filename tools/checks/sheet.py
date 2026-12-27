# contact sheet: python3 tools/checks/sheet.py out.png a.png b.png ... (3 per row, half size)
import sys
from PIL import Image
out, files = sys.argv[1], sys.argv[2:]
ims = [Image.open(f).convert('RGB') for f in files]
w, h = ims[0].width // 2, ims[0].height // 2
sheet = Image.new('RGB', (w * 3, h * ((len(ims) + 2) // 3)))
for i, im in enumerate(ims): sheet.paste(im.resize((w, h)), ((i % 3) * w, (i // 3) * h))
sheet.save(out)
