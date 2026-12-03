"""matchall850.py <edition> <names file> : crop each named guide image out of the edition's shots by edge matching.
Candidates: every 780-wide png under ed/<edition>/jobs/*/ and ed/<edition>/four/. Writes screens-850/<edition>/<name>.png and a tsv."""
import sys, os, glob, numpy as np
from PIL import Image, ImageFilter
S='/tmp/claude-0/-home-user/c13cf1d6-8d17-579e-9c24-2e358a96012d/scratchpad/pdf/'
G='/home/user/FirstPassHQ/docs/user-guide/'
ed, namesf = sys.argv[1:3]
OUT = sys.argv[3] if len(sys.argv) > 3 else S+'thunder/user-guide/manual/screens-850/%s/' % ed
os.makedirs(OUT, exist_ok=True)
def edges(im):
    g = np.asarray(im.convert('L').filter(ImageFilter.FIND_EDGES), dtype=np.float32)
    return (g > 24).astype(np.float32)
shots = sorted(glob.glob(S+'ed/%s/jobs/*/*.png' % ed) + glob.glob(S+'ed/%s/four/*.png' % ed))
cache = {}
for sp in shots:
    s = Image.open(sp)
    if s.width != 780: continue
    s = s.convert('RGB')
    e = edges(s.resize((195, s.height // 4))); cache[sp] = (e, np.fft.rfft(e, axis=0), np.concatenate([[0], np.cumsum(e.sum(axis=1))]))
print(len(cache), 'candidate shots', file=sys.stderr)
rows = []
for n in [l.strip() for l in open(namesf) if l.strip()]:
    t = Image.open(G+n+'.png').convert('RGB')
    T = t.resize((780, round(t.height * 780 / t.width)), Image.LANCZOS) if t.width != 780 else t
    h = T.height
    te = edges(T.resize((195, h // 4))); th = te.shape[0]; tsum = te.sum()
    best = (-1, None, 0)
    for sp, (se, F, rows_cum) in cache.items():
        H = se.shape[0]
        if H < th: continue
        # sliding intersection-over-union for every y at once (correlation along y by FFT)
        inter = np.fft.irfft(F * np.conj(np.fft.rfft(te, n=H, axis=0)), n=H, axis=0).sum(axis=1)[:H - th + 1]
        wsum = rows_cum[th:] - rows_cum[:H - th + 1]
        sc = inter / (wsum + tsum - inter + 1); y = int(sc.argmax())
        bonus = 0.02 if os.path.basename(sp)[:-4] == n else 0
        if sc[y] + bonus > best[0]: best = (float(sc[y]) + bonus, sp, y * 4)
    sc, sp, y0 = best
    if sp is None: rows.append((n, 'NONE', 0, 0)); continue
    s = Image.open(sp).convert('RGB')
    TE = edges(T); SE = edges(s); b2 = (-1, y0)
    for y in range(max(0, y0 - 6), min(s.height - h, y0 + 6) + 1):
        w = SE[y:y + h]; v = (w * TE).sum() / (np.maximum(w, TE).sum() + 1)
        if v > b2[0]: b2 = (v, y)
    crop = s.crop((0, b2[1], 780, b2[1] + h))
    if t.width != 780: crop = crop.resize(t.size, Image.LANCZOS)
    crop.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(OUT+n+'.png', optimize=True)
    rows.append((n, '/'.join(sp.split('/')[-2:]), b2[1], round(float(b2[0]), 3)))
    print(*rows[-1], sep='\t', flush=True)
open(S+'ed/match-%s.tsv' % ed, 'w').write(''.join('\t'.join(map(str, r)) + '\n' for r in rows))
