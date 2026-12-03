import sys
from PIL import Image
G='/home/user/FirstPassHQ/docs/user-guide/'
P=sys.argv[0].rsplit('/',1)[0]+'/'
def crop(ed,name,shot,y):
    g=Image.open(G+name+'.png'); gw,gh=g.size
    s=Image.open(P+'ed/%s/%s'%(ed,shot)).convert('RGB')
    assert s.size[0]==gw,(name,s.size,gw)
    h=min(gh, s.size[1]-y)
    c=s.crop((0,y,gw,y+h))
    c=c.quantize(256,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
    c.save(P+'retake/%s/%s.png'%(ed,name),optimize=True)
    return c.size,(gw,gh)
if __name__=='__main__':
    ed=sys.argv[1]
    for line in open(sys.argv[2]):
        if not line.strip() or line.startswith('#'): continue
        n,shot,y=line.split(); print(n,crop(ed,n,shot,int(y)))
