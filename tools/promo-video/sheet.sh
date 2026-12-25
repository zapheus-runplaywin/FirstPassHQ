# sheet.sh N [times] : stills of part N on one contact sheet
n=$(printf %02d $1); rm -f out/s${n}_*.jpg; NODE_PATH=$(npm root -g) node film.cjs still $1 ${2:-auto}; python3 - $n ${3:-3} <<'P'
from PIL import Image;import glob,sys
c=int(sys.argv[2]);L=sorted(glob.glob(f'out/s{sys.argv[1]}_*.jpg'));w=1980//c-6;h=w*9//16;o=Image.new('RGB',(c*(w+6),(h+6)*((len(L)+c-1)//c)),'red')
for i,f in enumerate(L):o.paste(Image.open(f).resize((w,h)),((w+6)*(i%c),(h+6)*(i//c)))
o.save(f'out/sheet{sys.argv[1]}.jpg',quality=85);print(len(L),[f[-10:-4] for f in L])
P
