"""Resizes the raw game-day shots for the user guide: tablet shots to 1600 px wide, phone shots to 1400 px tall, quantised.
Usage: python3 finish.py <raw dir> <out dir>"""
import sys, os
from PIL import Image
raw, out = sys.argv[1:3]
for n in sorted(os.listdir(raw)):
    if not (n.startswith('vantage-') or n.startswith('vision-')) or not n.endswith('.png'): continue
    im = Image.open(os.path.join(raw, n)).convert('RGB')
    w, h = im.size
    if w > h: im = im.resize((1600, round(h * 1600 / w)), Image.LANCZOS)
    else: im = im.resize((round(w * 1400 / h), 1400), Image.LANCZOS)
    im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(os.path.join(out, n), optimize=True)
    print(n, im.size)
