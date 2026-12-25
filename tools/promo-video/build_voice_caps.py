# script.json -> parts.json: every voice line split into spoken pieces (whole sentences; very short ones joined)
import json,re
P=json.load(open('script.json'));out=[]
for n,(title,L) in enumerate(P,1):
    ls=[]
    for v,s in L:
        q=re.findall(r'[^.?!]+[.?!]+[”’]?\s*|[^.?!]+$',v);q=[x.strip() for x in q if x.strip()];m=[]
        for x in q:
            if m and (len(x)<22 or len(m[-1])<22) and len(m[-1])+len(x)<95:m[-1]+=' '+x
            else:m.append(x)
        ls.append(m)
    out.append(dict(n=n,title=title.split('. ',1)[1],lines=ls,screens=[s for _,s in L]))
json.dump(out,open('parts.json','w'),ensure_ascii=False,indent=1);print([len(sum(p['lines'],[])) for p in out],max(len(x) for p in out for l in p['lines'] for x in l))
json.dump({'timeline':[{'text':x} for p in out for l in p['lines'] for x in l]},open('caps.json','w'),ensure_ascii=False)
