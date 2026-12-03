"""tri850.py <names file> <out prefix> [scale_den=3] : Thunder guide | Warriors | generic, side by side."""
import sys
from PIL import Image, ImageDraw
S='/tmp/claude-0/-home-user/c13cf1d6-8d17-579e-9c24-2e358a96012d/scratchpad/pdf/'
G='/home/user/FirstPassHQ/docs/user-guide/'
names=[l.strip() for l in open(sys.argv[1]) if l.strip()]; out=sys.argv[2]; den=int(sys.argv[3]) if len(sys.argv)>3 else 3
per=int(sys.argv[4]) if len(sys.argv)>4 else 12; cols=int(sys.argv[5]) if len(sys.argv)>5 else 4
W=780//den; H=1400//den
for k in range(0,len(names),per):
    rows=(min(per,len(names)-k)+cols-1)//cols
    im=Image.new('RGB',(cols*(3*W+16),rows*(H+16)),'white'); d=ImageDraw.Draw(im)
    for j,n in enumerate(names[k:k+per]):
        x=(j%cols)*(3*W+16); y=(j//cols)*(H+16)
        for i,p in enumerate([G+n+'.png',S+'thunder/user-guide/manual/screens-850/warriors/'+n+'.png',S+'thunder/user-guide/manual/screens-850/generic/'+n+'.png']):
            a=Image.open(p).convert('RGB'); a=a.resize((W,max(1,round(a.height*W/a.width)))); im.paste(a.crop((0,0,W,H)),(x+i*W,y+14))
        d.text((x+2,y+1),n,fill='red')
    im.save('%s-%02d.png'%(out,k//per))
print((len(names)+per-1)//per,'sheets')
