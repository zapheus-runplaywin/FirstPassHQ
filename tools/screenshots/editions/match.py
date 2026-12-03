"""Finds where a Thunder guide image sits in an edition's full shot, by edge-matching, and crops the same region.
Usage: python3 match.py <thunder.png> <out.png> <shot.png> [more shots]  -> prints best shot, y, score"""
import sys, numpy as np
from PIL import Image, ImageFilter
def edges(im):
    g = np.asarray(im.convert('L').filter(ImageFilter.FIND_EDGES), dtype=np.float32)
    return (g > 24).astype(np.float32)
tpath, out, *shots = sys.argv[1:]
t = Image.open(tpath).convert('RGB')
scale = 780 / t.width
T = t.resize((780, round(t.height * scale)), Image.LANCZOS) if t.width != 780 else t
h = T.height
# ignore the top-right logo area when matching (logos differ between editions)
te = edges(T.resize((195, h // 4)))
best = (-1, None, 0)
for sp in shots:
    s = Image.open(sp).convert('RGB')
    if s.width != 780: continue
    if s.height < h: continue
    se = edges(s.resize((195, s.height // 4)))
    th = te.shape[0]
    for y in range(0, se.shape[0] - th + 1):
        w = se[y:y + th]
        inter = (w * te).sum(); uni = np.maximum(w, te).sum() + 1
        sc = inter / uni
        if sc > best[0]: best = (sc, sp, y * 4)
sc, sp, y0 = best
s = Image.open(sp).convert('RGB')
# refine at full resolution within +-6 px
TE = edges(T); SE = edges(s); b2 = (-1, y0)
for y in range(max(0, y0 - 6), min(s.height - h, y0 + 6) + 1):
    w = SE[y:y + h]; v = (w * TE).sum() / (np.maximum(w, TE).sum() + 1)
    if v > b2[0]: b2 = (v, y)
crop = s.crop((0, b2[1], 780, b2[1] + h))
if t.width != 780: crop = crop.resize(t.size, Image.LANCZOS)
crop.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(out, optimize=True)
print(f"{out.split('/')[-1]}: {sp.split('/')[-2]}/{sp.split('/')[-1]} y={b2[1]} h={h} score={b2[0]:.3f}")
