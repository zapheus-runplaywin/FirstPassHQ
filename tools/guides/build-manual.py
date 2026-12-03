"""Builds the FirstPass HQ product manual: a walk through the app feature by feature, in card style.

Usage: python3 build-manual.py <edition> <repo> <images dir> <out dir> [pages.json]
  edition: thunder | warriors | generic
  <repo>: a checkout of main (build number, app version, and, for Thunder, docs/user-guide images)
  <images dir>: screenshots by their docs/user-guide names in the edition's look
  pages.json: feature id -> page number from a first print, for the contents page (see make.sh)
Writes <out dir>/cover.html and body.html. Content: manual.yaml next to this file.
"""
import json, os, sys
import yaml
from cardstyle import look, fill, css, esc, data_uri, cover, card, page, build_label

edition, repo, imgdir, outdir = sys.argv[1:5]
pages = json.load(open(sys.argv[5])) if len(sys.argv) > 5 else {}
here = os.path.dirname(os.path.abspath(__file__))
L = look(edition)
M = yaml.safe_load(open(os.environ.get("MANUAL_YAML") or os.path.join(here, "manual.yaml")))
n, label = build_label(repo)
f = lambda s: esc(fill(s or "", L))


def img(name):
    return data_uri(os.path.join(imgdir, name))


def para(text):
    return "".join(f"<p>{f(p.strip())}</p>" for p in fill(text or "", L).split("\n\n") if p.strip()) if text else ""


def md_inline(s):
    """**bold** in YAML text."""
    import re
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)


parts = M["parts"]
nfeat = sum(len(p["features"]) for p in parts)
ncards = sum(len(ft.get("cards") or []) for p in parts for ft in p["features"])

# Cover
shots = [img(x) for x in ("calendar.png", "today-athlete.png", "check-in.png")]
cov = cover(L, "Product manual", "Every feature,<br>screen by screen.",
            f(M.get("subtitle") or ""), label, shots)

# Opening page and contents
toc = []
for i, p in enumerate(parts, 1):
    rows = "".join(f'<div class="tf"><span>{f(ft["title"])}</span><i>{pages.get(ft["id"], "")}</i></div>'
                   for ft in p["features"])
    toc.append(f'<div class="tp"><b><span>{i:02d} {f(p["title"])}</span><span>{pages.get("part-" + p["id"], "")}</span></b>{rows}</div>')
# Every kind of member, from the guide's roles (the features' "who" lists leave some out).
roles = M["kinds_of_member"]
opening = f"""<section class="prose">
<h2 style="margin-top:0">About this manual</h2>
<p class="lead">{md_inline(f(M['intro']))}</p>
<div class="stat-row">
 <div class="stat"><b>{len(parts)}</b><span>parts</span></div>
 <div class="stat"><b>{nfeat}</b><span>features</span></div>
 <div class="stat"><b>{ncards}</b><span>screens explained</span></div>
 <div class="stat"><b>{len(roles)}</b><span>kinds of member</span></div>
</div>
<h3>How to read a feature</h3>
<p>Each feature opens with what it does and who uses it. A shaded chip shows when a feature starts switched off and an admin turns it on in the Club tab, under Club setup, in Club features or Club options. Below that, each screen sits on a card with a short note about what you're looking at.</p>
<p>Screens use sample people only. What you see depends on your role: the app only shows each member what they need.</p>
</section>
<section class="prose" style="break-before:page"><h2 style="margin-top:0">Contents</h2><div class="toc">{''.join(toc)}</div></section>"""

body = [opening]
for i, p in enumerate(parts, 1):
    lst = "".join(f'<div><b>{f(ft["title"])}</b><span>{f(ft.get("summary"))}</span></div>' for ft in p["features"])
    body.append(f"""<section class="part"><div class="marker">@@part-{p['id']}@@</div>
<div class="part-band"><div class="num">{i:02d}</div><h2>{f(p['title'])}</h2><p>{f(p.get('lede'))}</p></div>
<div class="part-list{' dense' if 17 <= len(p['features']) <= 20 else ''}">{lst}</div></section>""")
    for j, ft in enumerate(p["features"]):
        chips = "".join(f'<span class="chip">{esc(w)}</span>' for w in (ft.get("who") or []))
        if ft.get("switch"):
            chips += f'<span class="chip switch">{f(ft["switch"])}</span>'
        pts = ft.get("points") or []
        pts = f'<ul class="points">{"".join(f"<li>{md_inline(f(x))}</li>" for x in pts)}</ul>' if pts else ""
        cards = ft.get("cards") or []
        cs = "".join(card(img(c["img"]), fill(c["title"], L), fill(c["text"], L)) for c in cards)
        cs = f'<div class="cards n{min(len(cards), 3)}">{cs}</div>' if cs else ""
        first = ""
        body.append(f"""<section class="feature{first}"><div class="marker">@@{ft['id']}@@</div>
<div class="fhead"><div class="eyebrow">{i:02d} · {f(p['title'])}</div><h3>{f(ft['title'])}</h3>
<div class="summary">{md_inline(f(ft.get('summary')))}</div><div class="chips">{chips}</div></div>
<div class="fbody">{md_inline(para(ft.get('body')))}{pts}</div>{cs}</section>""")

back = f"""<section class="prose endnote"><h2 style="margin-top:0">About FirstPass HQ</h2>
<p class="lead">FirstPass HQ runs {esc(L['name'])}'s day-to-day: messages, calendar, wellbeing, attendance, awards and child safeguarding, in one app on iPhone and Android.</p>
<p>Every club has its own database. Members only see what their role needs, and every screen in this manual is the app as it is today ({esc(label)}).</p></section>"""
if M.get("not_yet"):
    items = "".join(f"<li>{f(x)}</li>" for x in M["not_yet"])
    body.append(f"""<section class="prose" style="break-before:page"><div class="marker">@@not-yet@@</div><h2 style="margin-top:0">Not in the app yet</h2>
<p class="lead">Things clubs have asked for that FirstPass HQ doesn't do today, so nobody expects them. Until then the club keeps doing them the way it does now.</p>
<ul class="points">{items}</ul></section>""")
body.append(back)

os.makedirs(outdir, exist_ok=True)
open(os.path.join(outdir, "cover.html"), "w").write(page(L, f"{L['name']} product manual", cov))
open(os.path.join(outdir, "body.html"), "w").write(page(L, f"{L['name']} product manual", "".join(body)))
print(edition, label, len(parts), "parts", nfeat, "features", ncards, "cards")
