"""matchall.py <edition> [names...] -> for each guide image, the best matching shot of that edition (edge match), tsv to matches-<edition>.tsv"""
import sys, glob, os, numpy as np, json
from PIL import Image, ImageFilter
S=os.environ['WORK']
ed=sys.argv[1]; names=sys.argv[2:]
G='/home/user/FirstPassHQ/docs/user-guide'
def edges(im, w=195):
    im=im.convert('L').resize((w, max(1,round(im.height*w/im.width))))
    g=np.asarray(im.filter(ImageFilter.FIND_EDGES),dtype=np.float32)
    return (g>24).astype(np.float32)
forced=dict(l.rstrip('\n').split('\t') for l in open(f'{S}/forced.tsv')) if os.path.exists(f'{S}/forced.tsv') else {}
shots=[]
for f in sorted(glob.glob(f'{S}/shots/{ed}/*/*.png')):
    im=Image.open(f)
    if im.width!=780: continue
    e=edges(im); shots.append((f,e,np.concatenate([[0],np.cumsum(e.sum(1))])))
print(len(shots),'shots',file=sys.stderr)
rows=[]
for g in sorted(glob.glob(G+'/*.png')):
    n=os.path.basename(g)[:-4]
    if names and n not in names: continue
    if n.startswith(('vantage-','vision-')): continue
    t=Image.open(g)
    if t.width==1600: continue
    te=edges(t); th=te.shape[0]; ts=te.sum()
    best=(-1,None,0)
    for f,se,cs in shots:
        if n in forced and not f.endswith('/'+forced[n]): continue
        if se.shape[0]<th:
            if n in forced: best=(0.0,f,0)
            continue
        M=se@te.T  # rows_s x rows_t
        ny=se.shape[0]-th+1
        inter=np.zeros(ny,dtype=np.float32)
        for r in range(th): inter+=M[r:r+ny,r]
        win=cs[th:th+ny]-cs[:ny]
        sc=inter/(win+ts-inter+1)
        y=int(sc.argmax())
        if sc[y]>best[0]: best=(float(sc[y]),f,y*4)
    rows.append((n,best[0],best[1].replace(f'{S}/shots/{ed}/','') if best[1] else '',best[2],t.width,t.height))
    print(f"{n}\t{best[0]:.3f}\t{rows[-1][2]}\t{best[2]}\t{t.width}x{t.height}",flush=True)
