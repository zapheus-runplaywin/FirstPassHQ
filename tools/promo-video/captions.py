# python3 captions.py : one subtitle file for all parts joined in order -> finished/whole-video-captions.srt
import json
f=lambda t:'%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,round(t%1*1000)%1000);T=0;o=[];n=0
for i in range(1,15):
    D=json.load(open(f'out/{i:02d}.json'));C=D['caps']
    for j,c in enumerate(C):
        n+=1;e=min(c['t']+c['d']+.4,C[j+1]['t']-.02) if j+1<len(C) else c['t']+c['d']+.6
        o.append(f"{n}\n{f(T+c['t'])} --> {f(T+e)}\n{c['x']}\n")
    T+=D['DUR']
open('finished/whole-video-captions.srt','w').write('\n'.join(o));print(n,'captions',T)
