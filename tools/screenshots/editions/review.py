"""review.py <out850 dir>: text checks over every PDF of the three editions."""
import sys, os, re, glob, subprocess
root = sys.argv[1]
pats = {
 'markup': r'\*\*|\]\(|<img|<div|&[a-z]+;|\{[a-z_]+\}|<!--|-->|\[\[',
 'old page names': r'home screen|Administration\b|Powered by|your home\b|the home page',
 'old build': r'build[ -]?(7\d\d|6\d\d|5\d\d|4\d\d|8\d\d|9[0-7]\d|98[0-8])\b',
 'old messages wording': r'Hidden groups|Hide this group|Groups box|Search groups|Search sent|sent can.t be archived|Get the AI-ready|Inbox, Sent and Archived|Messages > Groups',
 'marker': r'@@|§§|PAGEMARK|TODO|FIXME|XXX',
}
other = {'thunder': r'Warriors|Bayside', 'warriors': r'Thunder(?!bolt)|Bayside', 'generic': r'West Coast|Thunder|Warriors'}
counts = {}
for ed in ['thunder', 'warriors', 'generic']:
    for pdf in sorted(glob.glob(f'{root}/{ed}/*.pdf') + glob.glob(f'{root}/{ed}/user-guides/*.pdf')):
        txt = subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True).stdout
        pages = txt.count('\f')
        kind = re.sub(r'^(West-Coast-Thunder|West-Coast-Warriors|FirstPass-HQ)-', '', os.path.basename(pdf))
        counts.setdefault(kind, {})[ed] = pages
        if 'Build 989' not in txt: print('NO BUILD 989', pdf)
        for name, p in list(pats.items()) + [('other club', other[ed])]:
            hits = [l.strip()[:140] for l in txt.split('\n') if re.search(p, l, re.I if name != 'other club' else 0)]
            # Vantage and Vision have their own home screen
            if name == 'old page names': hits = [h for h in hits if not re.search(r'Vantage|Vision|Studio|Stream Deck|club.s code|six letters', h)]
            if hits: print(f'[{name}] {ed}/{os.path.basename(pdf)}: {len(hits)}'); [print('     ', h) for h in hits[:4]]
print()
for kind, c in sorted(counts.items()):
    flag = '' if len(set(c.values())) == 1 else '   <-- differs'
    print(f'{kind:55s} {c}{flag}')
