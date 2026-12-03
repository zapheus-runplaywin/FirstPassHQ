import sys,os
from PIL import Image, ImageDraw
G='/home/user/FirstPassHQ/docs/user-guide/'
names=[l.split()[0] for l in open('ed-list.txt')]
per=7; cw=215; H=780
for k in range(0,len(names),per):
    grp=names[k:k+per]
    sheet=Image.new('RGB',(len(grp)*(3*cw+24),H+24),'white'); d=ImageDraw.Draw(sheet)
    for i,n in enumerate(grp):
        x=i*(3*cw+24)
        t='retake/thunder/'+n+'.png'
        for j,p in enumerate([t if os.path.exists(t) else G+n+'.png','retake/warriors/'+n+'.png','retake/generic/'+n+'.png']):
            im=Image.open(p).convert('RGB'); im.thumbnail((cw,H)); sheet.paste(im,(x+j*(cw+3),22))
        d.text((x+2,5),n,fill='black')
    sheet.save('tri-%d.png'%(k//per)); print(k//per,grp)
