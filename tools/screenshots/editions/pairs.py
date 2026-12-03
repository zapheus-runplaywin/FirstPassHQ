import sys
from PIL import Image, ImageDraw
G='/home/user/FirstPassHQ/docs/user-guide/'
M=sys.argv[1]; prefix=sys.argv[2]; names=sys.argv[3:]
per=5
for k in range(0,len(names),per):
    grp=names[k:k+per]
    H=1000; cw=300
    sheet=Image.new('RGB',(len(grp)*(2*cw+30),H+30),'white'); d=ImageDraw.Draw(sheet)
    for i,n in enumerate(grp):
        x=i*(2*cw+30)
        for j,p in enumerate([G+n+'.png',M+n+'.png']):
            try:
                im=Image.open(p).convert('RGB'); im.thumbnail((cw,H)); sheet.paste(im,(x+j*(cw+4),26))
            except Exception as e: d.text((x+j*(cw+4),40),'missing',fill='red')
        d.text((x+2,6),n+'  [guide | fresh]',fill='black')
    sheet.save('%s-%d.png'%(prefix,k//per)); print('%s-%d.png'%(prefix,k//per),grp)
