import sys
from PIL import Image
G='/home/user/FirstPassHQ/docs/user-guide/'
def crop(ed,name,shot,y,ref=None):
    base=sys.argv[0] and '/tmp/claude-0/-home-user/5dccbc55-a2d5-5971-82dc-e0339e862e28/scratchpad/pdf/'
    g=Image.open(ref or (G+name+'.png')); gw,gh=g.size
    s=Image.open(base+'ed/%s/%s'%(ed,shot)).convert('RGB')
    sc=s.size[0]/gw
    h=min(int(gh*sc), s.size[1]-y)
    c=s.crop((0,y,s.size[0],y+h))
    if sc!=1: c=c.resize((gw, gh if h==int(gh*sc) else int(h/sc)),Image.LANCZOS)
    c=c.quantize(256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
    c.save(base+'retake/%s/%s.png'%(ed,name),optimize=True)
    return c.size
if __name__=='__main__':
    ed=sys.argv[1]
    for line in open(sys.argv[2]):
        if not line.strip() or line.startswith('#'): continue
        n,shot,y=line.split(); print(n,crop(ed,n,shot,int(y),G+n+'.png'))
