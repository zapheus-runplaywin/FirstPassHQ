# python3 finish.py N : writes the subtitle file for part N and prints the part's file name
import json,sys,re
n=int(sys.argv[1]);D=json.load(open(f'out/{n:02d}.json'));P=json.load(open('parts.json'))[n-1]
name=f'{n:02d}-'+['the-club','the-people-and-questions','what-firstpass-hq-is','dana-the-admin','morgan-the-president','casey-the-coach','sam-the-manager','tess-the-athlete','logan-the-parent','raising-a-concern','the-team-goals-and-game-day','alex-the-assistant-coach','jordan-injury-to-clearance','a-few-weeks-later'][n-1]
f=lambda t:'%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,round(t%1*1000)%1000)
C=D['caps'];open(f'finished/{name}.srt','w').write('\n'.join(f"{i+1}\n{f(c['t'])} --> {f(min(c['t']+c['d']+.4,C[i+1]['t']-.02) if i+1<len(C) else c['t']+c['d']+.6)}\n{c['x']}\n" for i,c in enumerate(C)))
print(name)
