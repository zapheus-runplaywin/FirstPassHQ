import sys
from PIL import Image, ImageDraw
S='/tmp/claude-0/-home-user/c13cf1d6-8d17-579e-9c24-2e358a96012d/scratchpad/pdf/ed/'
G='/home/user/FirstPassHQ/docs/user-guide/'
rows=[l.rstrip('\n').split('\t') for l in open(S+sys.argv[1]) if l.strip()]
pairs=[]
for n,sp,y,h in rows:
    y=int(y);h=int(h)
    s=Image.open(S+'thunder/jobs/'+sp).convert('RGB')
    print(n,s.size,'crop',y,y+h, 'SHORT' if y+h>s.height else '')
    c=s.crop((0,y,780,min(y+h,s.height))); c.save(S+'stale/'+n+'.png',optimize=True)
    pairs.append((n,Image.open(G+n+'.png').convert('RGB'),c))
for i in range(0,len(pairs),2):
    im=Image.new('RGB',(780*4+60,1440),'white'); d=ImageDraw.Draw(im)
    for j,(n,a,c) in enumerate(pairs[i:i+2]):
        x=j*1580; im.paste(a,(x,40)); im.paste(c,(x+790,40)); d.text((x+5,5),n+'  (old | new)',fill='red')
    im.save(S+'stale/sheet-%s-%02d.png'%(sys.argv[1].split('.')[0],i//2))
