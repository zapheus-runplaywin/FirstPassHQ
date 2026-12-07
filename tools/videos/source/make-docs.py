import json, sys
meta = json.load(open(sys.argv[1])); out = sys.argv[2]; name = sys.argv[3]; title = sys.argv[4]
def ts(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"
clean = lambda x: x.replace('**', '')
with open(f"{out}/{name}.srt", 'w') as f:
    for i, c in enumerate(meta['timeline'], 1):
        f.write(f"{i}\n{ts(c['start'])} --> {ts(c['end'])}\n{clean(c['text'])}\n\n")
lines = [f"## {title}", "", "`%s.mp4`, %d min %02d s" % ((name,) + divmod(round(meta['total']), 60)), ""]
ch = meta['chapters']
for i, c in enumerate(ch):
    end = ch[i + 1]['t'] if i + 1 < len(ch) else meta['total']
    m, s = divmod(int(c['t']), 60)
    lines.append(f"**{m}:{s:02} {c['title']}**"); lines.append("")
    for cap in meta['timeline']:
        if c['t'] <= cap['start'] < end: lines.append(f"- {clean(cap['text'])}")
    lines.append("")
open(f"{out}/{name}.md", 'w').write("\n".join(lines))
