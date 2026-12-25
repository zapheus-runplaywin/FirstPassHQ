# python3 audio.py N : the sound for part N from out/NN.json -> out/NN.wav (48 kHz) and out/NN-voice.wav
# Voice clips at each caption's time, effects from the part's cue() calls, background sound per shot, and original plucked music per mood.
import json,sys,hashlib,os,zlib,numpy as np,soundfile as sf
from scipy.signal import butter,lfilter,resample_poly
H=os.path.dirname(os.path.abspath(__file__));n=int(sys.argv[1]);D=json.load(open(f'{H}/out/{n:02d}.json'));SR=24000;DUR=D['DUR'];N=int(DUR*SR);T=np.arange(N)/SR
ORD=dict(zip([c['text'] for c in json.load(open(f'{H}/caps.json'))['timeline']],json.load(open(f'{H}/lines/order.json'))))
rng=np.random.default_rng(n*7+1);vo=np.zeros(N);fx=np.zeros(N);am=np.zeros(N)
def add(buf,t,x,g=1.):
    i=max(0,int(t*SR));x=x[:max(0,N-i)];buf[i:i+len(x)]+=x*g
for c in D['caps']:
    x,_=sf.read(f"{H}/lines/{ORD[c['x']]}.wav");add(vo,c['t'],x)
tt=lambda s:np.arange(int(s*SR))/SR
def env(t,a,d):return np.minimum(1,t/a)*np.exp(-t/d)
def noise(s,lo,hi):b,a=butter(2,[lo/(SR/2),hi/(SR/2)],'band');return lfilter(b,a,rng.standard_normal(int(s*SR)))
def swell(s,lo,hi):x=noise(s,lo,hi);return x*np.sin(np.linspace(0,np.pi,len(x)))**2
def thud(f,d,s=.3):t=tt(s);return np.sin(2*np.pi*(f*t+(1-np.exp(-t*30))))*env(t,.002,d)
def bell(f,d=.18,s=.8):t=tt(s);return (np.sin(2*np.pi*f*t)+.25*np.sin(4*np.pi*f*t))*env(t,.004,d)
def dec(x):return x*np.linspace(1,0,len(x))**2
def seq(*p):
    o=np.zeros(int((max(d for d,_ in p)+2.2)*SR))
    for d,x in p:i=int(d*SR);o[i:i+len(x)]+=x
    return o
def whistle():t=tt(.9);return np.sin(2*np.pi*(2650*t+.9*np.sin(2*np.pi*38*t)))*np.minimum(1,np.minimum(t/.02,(.9-t)/.08))
def buzz():t=tt(.2);b=np.sign(np.sin(2*np.pi*150*t))*np.minimum(1,np.minimum(t/.01,(.2-t)/.02));return seq((0,b),(.26,b))
def cricket():t=tt(1.2);return np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*24*t)>0)*(np.sin(2*np.pi*2.6*t)>.1)*.6
def cheer():x=noise(2.6,300,1500);t=tt(2.6);return x*np.interp(t,[0,.25,.9,2.6],[0,1,.8,0])
FX={'pop':lambda:(seq((0,thud(420,.03,.1)),(.02,thud(760,.03,.1))),.16),'whoosh':lambda:(swell(.4,500,3500),.13),'stamp':lambda:(seq((0,thud(85,.08)),(0,dec(noise(.08,800,4000)))),.38),
'low':lambda:(thud(70,.5,1.4),.3),'tock':lambda:(thud(900,.012,.06),.1),'blip':lambda:(bell(990,.05,.2),.08),'pin':lambda:(seq((0,thud(260,.03,.1)),(.01,dec(noise(.04,1500,6000)))),.2),'flick':lambda:(dec(noise(.09,1800,7000)),.09),
'tick':lambda:(thud(900,.025,.12),.17),'chime':lambda:(seq((0,bell(784)),(.12,bell(1175))),.11),'swell':lambda:(swell(1.,400,2600),.12),'cricket':lambda:(cricket(),.05),'thud':lambda:(thud(110,.05),.26),'whistle':lambda:(whistle(),.05),
'buzz':lambda:(buzz(),.03),'cheer':lambda:(cheer(),.085),'hit':lambda:(seq((0,thud(62,.12,.45)),(0,dec(noise(.12,900,3500))*.2)),.7),'step':lambda:(thud(130,.03,.12),.13),'ice':lambda:(dec(noise(.2,1500,6000)),.12),'key':lambda:(thud(2200+rng.integers(300),.02,.08),.035),'car':lambda:(swell(2.2,60,260),.3)}
for name,t,v in D['cues']:
    if t<DUR:x,g=FX[name]();add(fx,t,x,g*(1 if v is None else v))
def amb(k,s):
    t=tt(s);z=np.zeros(len(t))
    if k=='night':return noise(s,150,700)*.012+np.sin(2*np.pi*4100*t)*(np.sin(2*np.pi*22*t)>0)*np.clip(np.sin(2*np.pi*.9*t),0,1)*.0035
    if k in('day','street'):
        o=noise(s,120,500 if k=='day' else 350)*(.012 if k=='day' else .02);q=.8+rng.random()*2
        while q<s-.6:
            for j in range(rng.integers(2,5)):
                a=tt(.09);f=3000+rng.integers(900);i=int((q+j*.13)*SR);x=np.sin(2*np.pi*(f*a+2500*a*a))*np.sin(np.pi*a/.09)*.012;m=min(len(x),len(o)-i)
                if m>0:o[i:i+m]+=x[:m]
            q+=2.5+rng.random()*4
        return o
    if k=='room':return noise(s,80,240)*.014
    if k in('crowd','crowdlow'):return noise(s,250,1100)*(1+.25*np.sin(2*np.pi*.23*t))*(.035 if k=='crowd' else .013)
    return z
for s in D['shots']:
    a=s.get('amb')
    if a:x=amb(a,s['D']+.3);u=np.arange(len(x))/SR;x*=np.clip(u/.3,0,1)*np.clip((len(x)/SR-u)/.3,0,1);add(am,s['T'],x)
# music: one passage per run of the same mood
def pluck(f,s=1.7,b=.5):
    m=int(s*SR);p=max(2,int(round(SR/f)));buf=rng.uniform(-1,1,p);buf=np.convolve(np.r_[buf,buf,buf],np.ones(5)/5,'same')[p:2*p];buf-=buf.mean();out=np.empty(m)
    for i in range(0,m,p):k=min(p,m-i);out[i:i+k]=buf[:k];buf=.994*(b*buf+(1-b)*np.roll(buf,1))
    return out*np.minimum(1,(m-np.arange(m))/2000)
KEY=[0,0,2,-3,0,2,-1,4,-3,0,2,0,-1,0][n-1];nf=lambda m:440*2**((m+KEY-69)/12)
MAJ=[[48,64,67,72,76],[45,60,64,69,72],[41,60,65,69,72],[43,59,62,67,74]];MIN=[[45,60,64,69,72],[41,60,65,69,72],[45,60,64,69,72],[40,59,64,67,71]]
BR=[[0,2],[3],[4],[3],[0,2],[4],[3],[2]];CA=[[0],[2],[3],[4],[0],[3],[2],None];SP=[[0],[2],[3],None,[4],[3],[2],None]
MOOD={'bright':(MAJ,BR,.44,.5,1),'warm':(MAJ,CA,.56,.45,0),'calm':(MAJ,SP,.72,.4,0),'tense':(MIN,CA,.62,.38,0),'end':(MAJ,SP,.6,.5,0)}
mu=np.zeros(N);runs=[];last='calm'
for s in D['shots']:
    m=s.get('mood') or last;last=m
    if runs and runs[-1][2]==m:runs[-1][1]=s['T']+s['D']
    else:runs.append([s['T'],s['T']+s['D'],m])
for q,(a,b,m) in enumerate(runs):
    CH,pat,beat,g,sh=MOOD[m];end=q==len(runs)-1;stop=b-(2.6 if end else .15);t=a+.12;i=0
    while t<stop:
        c=CH[(i//8)%4];nn=pat[i%8]
        for k in nn or[]:add(mu,t+rng.random()*.008,pluck(nf(c[k])),g*(1.1 if k==0 else .75))
        if sh and i%2:add(mu,t,dec(noise(.05,4000,9000)),.05)
        t+=beat/2;i+=1
    if end:
        for k in range(5):add(mu,stop+k*.05,pluck(nf(MAJ[0][k]),2.5),.5)
mu*=.16/max(1e-6,np.sqrt(np.mean(mu[np.abs(mu)>1e-4]**2)))*.27
sp=np.convolve((np.abs(vo)>.02).astype(float),np.ones(SR//3)/(SR//3),'same');duck=1-.5*np.clip(sp*2.5,0,1)
fade=np.clip(T/.05,0,1)*np.clip((DUR-T)/.7,0,1);mix=(vo*.95+fx*.9+am+mu*duck)*fade
for nm,x in(('',mix),('-voice',vo*.95)):
    y=resample_poly(x,2,1);y/=max(1,np.abs(y).max()/.95);sf.write(f'{H}/out/{n:02d}{nm}.wav',y.astype(np.float32),48000)
v=np.abs(vo)>.02;r=lambda x:20*np.log10(np.sqrt(np.mean(x[v]**2))+1e-9);print(n,'voice %.1f dB, music under it %.1f, background %.1f'%(r(vo*.95),r(mu*duck),r(am)),[x[2] for x in runs])
