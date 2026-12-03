"""mkcrops.py <edition> [names...]: write the new guide images for an edition from crops.tsv (name, shot, y, h; '-' = from the Thunder match)."""
import sys, os
from PIL import Image
S=os.environ['WORK']
ed=sys.argv[1]; names=sys.argv[2:]
G='/home/user/FirstPassHQ/docs/user-guide'
M={l.split('\t')[0]:l.rstrip('\n').split('\t') for l in open(f'/mnt/project-files/thunder/screenshots/editions/matches-thunder-694.tsv')}
os.makedirs(f'{S}/new/{ed}',exist_ok=True)
for l in open(f'/mnt/project-files/thunder/screenshots/editions/crops-694.tsv'):
    l=l.rstrip('\n')
    if not l or l.startswith('#'): continue
    f=l.split('\t'); n=f[0]
    if names and n not in names: continue
    shot=f[1] if len(f)>1 and f[1]!='-' else M[n][2]
    y=int(f[2]) if len(f)>2 and f[2]!='-' else int(M[n][3])
    gh=Image.open(f'{G}/{n}.png').height if os.path.exists(f'{G}/{n}.png') else 1400
    h=int(f[3]) if len(f)>3 and f[3]!='-' else gh
    p=f'{S}/shots/{ed}/{shot}'
    if not os.path.exists(p): print('MISSING',n,p); continue
    s=Image.open(p).convert('RGB')
    if s.width!=780: print('WIDTH',n,s.width)
    y=max(0,min(y,s.height-1)); h=min(h,1400,s.height-y)
    s.crop((0,y,780,y+h)).quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(f'{S}/new/{ed}/{n}.png', optimize=True)
    print(n,shot,y,h,'of',s.height)
