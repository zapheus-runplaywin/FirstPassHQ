"""fill-ed.py <edition>: fill screens-850/<edition>/ from the edition's own build 850 shots.
1. names taken by the four guide scripts: copy ed/<edition>/four/<name>.png;
2. every other name with a Thunder mapping (match-thunder.out + match-thunder-extra.out): crop the edition's copy
   of the same shot at the same place (apply-map logic), when the mapping scored >= 0.8 or the guide image changed since build 744;
3. the rest keep the image already in screens-850/<edition>/ (carried from 744: unchanged screens, other apps).
Prints one line per name: source and how well the edition crop lines up with Thunder's guide image."""
import sys, os, shutil, numpy as np
from PIL import Image, ImageFilter
S='/tmp/claude-0/-home-user/c13cf1d6-8d17-579e-9c24-2e358a96012d/scratchpad/pdf/'
G='/home/user/FirstPassHQ/docs/user-guide/'
ed=sys.argv[1]
OUT=S+'thunder/user-guide/manual/screens-850/%s/'%ed
M={}
for f in ['match-thunder.out','match-thunder-extra.out']:
    for l in open(S+'ed/'+f):
        n,sp,y,sc=l.rstrip('\n').split('\t'); M[n]=(sp,int(y),float(sc))
alln=[l.strip() for l in open(S+'ed/all.txt') if l.strip()]
changed=set(l.strip() for l in open(S+'ed/changed.txt')) | set(l.split('\t')[0] for l in open(S+'ed/match-thunder-extra.out'))
KEEP={'opening','sign-in','report-pdf','vantage-home','concerns-lights'}   # made separately
NOTFOUR={'family-guardian','concerns-lights','club-concerns','family-attendance','medical-family','records-family'}
def edges(im):
    g=np.asarray(im.convert('L').filter(ImageFilter.FIND_EDGES),dtype=np.float32); return (g>24).astype(np.float32)
def score(a,b):
    if a.size!=b.size: return -1
    A=edges(a); B=edges(b); return float((A*B).sum()/(np.maximum(A,B).sum()+1))
for n in alln:
    t=Image.open(G+n+'.png').convert('RGB')
    if n in KEEP: print(n,'KEEP separate'); continue
    f4=S+'ed/%s/four/%s.png'%(ed,n)
    if n not in NOTFOUR and os.path.exists(f4):
        s=Image.open(f4).convert('RGB')
        if s.size!=t.size: print(n,'FOUR SIZE',s.size,t.size); continue
        s.save(OUT+n+'.png',optimize=True); print(n,'four','%.2f'%score(t,s)); continue
    sp,y0,sc=M[n]
    if sp.startswith('four/') or not (sc>=0.8 or n in changed):
        print(n,'KEPT 744' if os.path.exists(OUT+n+'.png') else 'NOTHING', 'thunder map %.2f'%sc); continue
    p=S+'ed/%s/jobs/%s'%(ed,sp)
    if not os.path.exists(p): print(n,'MISSING',sp); continue
    s=Image.open(p).convert('RGB')
    T=t.resize((s.width,round(t.height*s.width/t.width)),Image.LANCZOS) if t.width!=s.width else t
    h=T.height
    if s.height<h: print(n,'SHORT',s.height,h,sp); continue
    y0=min(y0,s.height-h)
    TE=edges(T); SE=edges(s); best=(-1,y0)
    for y in range(max(0,y0-80),min(s.height-h,y0+80)+1):
        w=SE[y:y+h]; v=(w*TE).sum()/(np.maximum(w,TE).sum()+1)
        if v>best[0]: best=(v,y)
    w=SE[y0:y0+h]; v0=(w*TE).sum()/(np.maximum(w,TE).sum()+1)
    y=best[1] if best[0]>v0+0.05 else y0
    c=s.crop((0,y,s.width,y+h))
    if c.size!=t.size: c=c.resize(t.size,Image.LANCZOS)
    c.save(OUT+n+'.png',optimize=True)
    print(n,'map',sp,'y',y0,'->',y,'%.2f'%max(best[0],v0),'(thunder %.2f)'%sc)
