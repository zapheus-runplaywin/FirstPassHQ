import sys, glob, subprocess, collections
for f in sorted(glob.glob(sys.argv[1]+'/**/*.pdf', recursive=True)):
    txt = subprocess.run(['pdftotext','-layout',f,'-'],capture_output=True,text=True).stdout.split('\f')
    il = subprocess.run(['pdfimages','-list',f],capture_output=True,text=True).stdout.splitlines()[2:]
    ic = collections.Counter(int(l.split()[0]) for l in il if l.strip())
    bad=[(i+1,len(t.strip())) for i,t in enumerate(txt[:-1]) if len(t.strip())<200 and ic.get(i+1,0)==0]
    print(f.split('out850/')[1], len(txt)-1, 'sparse:', bad[:12])
