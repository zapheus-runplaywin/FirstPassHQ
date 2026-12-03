"""Shared look for the FirstPass HQ product manual, role guides and brochure ("card style").

The look follows the PR review cards Matt liked (2026-10-16): light pages, Archivo headings,
Source Sans 3 body text, and each screenshot shown as a card: the phone screen beside a short
title and caption. Screens sit in a dark phone bezel with a gap before the edge (Matt, 2026-10-08).

Editions: thunder | warriors | generic (made-up Bayside Netball Club in FirstPass colours).
Print with print.mjs (A4): the cover has no margins, the body has page numbers in the footer.
"""
import base64, html, json, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
BRANDING = os.path.join(HERE, "branding")  # the logos the PDFs use, kept beside the builders
esc = html.escape

LOOKS = {
    "thunder": dict(name="West Coast Thunder", short="Thunder", code="THUNDER", logo="west-coast-thunder-logo.png",
                    brand="#000000", brand2="#1a1a1a", on_brand="#ffffff", accent="#FFCD00", on_accent="#000000",
                    ink="#000000", mark="#FFCD00", tint="#fff6cc"),
    "warriors": dict(name="West Coast Warriors", short="Warriors", code="WARRIORS", logo="west-coast-warriors-logo.png",
                     brand="#290088", brand2="#3a14a6", on_brand="#ffffff", accent="#10A94C", on_accent="#ffffff",
                     ink="#290088", mark="#10A94C", tint="#e6f6ec"),
    "generic": dict(name="Bayside Netball Club", short="Bayside", code="BAYSIDE", logo=None,
                    brand="#0F172A", brand2="#1E293B", on_brand="#ffffff", accent="#F75C03", on_accent="#ffffff",
                    ink="#0F172A", mark="#F75C03", tint="#fdeadf"),
}


# Screenshots are embedded as JPEG (quality 78; phones 640 px wide, about 260 dpi at the largest size they print;
# tablets 1280 px), roughly half the size of the guide's own images, so the PDFs stay a sensible size. Logos and
# other branding stay as they are. Landscape screenshots (Vantage on a tablet) get a tablet frame, not a phone.
LANDSCAPE = set()
_CACHE = {}


def data_uri(path, mime=None):
    ext = path.rsplit(".", 1)[-1].lower()
    if ext == "png" and not os.path.abspath(path).startswith(BRANDING + os.sep):
        key = os.path.abspath(path)
        if key not in _CACHE and os.environ.get("GUIDE_CHECK") == "1":
            # scripts/check-guide-builds.py only checks the guide builds: read each screen's size, not its pixels.
            from PIL import Image
            w, h = Image.open(path).size
            uri = "data:image/jpeg;base64," + base64.b64encode(key.encode()).decode()
            if w > h:
                LANDSCAPE.add(uri)
            _CACHE[key] = uri
        if key not in _CACHE:
            import io
            from PIL import Image
            im = Image.open(path).convert("RGB")
            w = 1280 if im.width > im.height else 640
            if im.width > w:
                im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, "JPEG", quality=78, optimize=True, progressive=True)
            uri = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
            if im.width > im.height:
                LANDSCAPE.add(uri)
            _CACHE[key] = uri
        return _CACHE[key]
    if mime is None:
        mime = {"png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "svg": "image/svg+xml"}[ext]
    return f"data:{mime};base64," + base64.b64encode(open(path, "rb").read()).decode()


def look(edition):
    L = dict(LOOKS[edition])
    L["edition"] = edition
    L["logo_uri"] = data_uri(os.path.join(BRANDING, L["logo"])) if L["logo"] else None
    L["hq_dark"] = data_uri(os.path.join(BRANDING, "firstpass-hq", "firstpass-hq-dark.svg"))
    L["hq_light"] = data_uri(os.path.join(BRANDING, "firstpass-hq", "firstpass-hq-light.svg"))
    return L


def fill(text, L):
    """Swap the club placeholders used in shared copy."""
    return (text.replace("{club}", L["name"]).replace("{short}", L["short"]).replace("{code}", L["code"]))


def build_label(repo):
    def git(*a):
        return subprocess.run(["git", "-C", repo, *a], capture_output=True, text=True).stdout.strip()
    ref = os.environ.get("BUILD_REF", "HEAD")  # the main commit the PDFs are numbered by
    n = git("rev-list", "--count", ref)
    version = json.load(open(os.path.join(repo, "app.json")))["expo"]["version"]
    date = git("log", "-1", "--format=%cd", "--date=format:%-d %B %Y", ref)
    return n, f"Build {n} · App {version} · {date}"


def css(L):
    fonts = open(os.path.join(HERE, "fonts", "manual-fonts.css")).read()
    return fonts + f"""
:root {{ --brand:{L['brand']}; --brand2:{L['brand2']}; --on-brand:{L['on_brand']}; --accent:{L['accent']};
  --on-accent:{L['on_accent']}; --ink:{L['ink']}; --mark:{L['mark']}; --tint:{L['tint']};
  --fg:#15202e; --muted:#5a6676; --line:#d9dfe7; --card:#ffffff; --page:#f4f6f9;
  --display:"Archivo", system-ui, sans-serif; --body:"Source Sans 3", system-ui, sans-serif; }}
@page {{ size: A4; margin: 16mm 0 16mm 0; }}
@page cover {{ margin: 0; }}
* {{ box-sizing: border-box; }}
html, body {{ margin: 0; padding: 0; }}
body {{ font: 10.5pt/1.5 var(--body); color: var(--fg); background: #fff;
  -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
h1, h2, h3, h4 {{ font-family: var(--display); color: var(--fg); margin: 0; text-wrap: balance; }}
p {{ margin: 0 0 2.6mm; }}
a {{ color: inherit; text-decoration: none; }}
strong {{ font-weight: 700; }}
.wrap {{ padding: 0 16mm; }}
.marker {{ font-size: 1px; line-height: 1px; color: #fff; height: 1px; overflow: hidden; }}

/* Cover: full bleed in the club's colours */
.cover {{ page: cover; position: relative; width: 210mm; height: 297mm; overflow: hidden; background: var(--brand);
  color: var(--on-brand); padding: 22mm 18mm; break-after: page; }}
.cover .logo {{ height: 30mm; display: block; }}
.cover .hq {{ height: 9mm; display: block; }}
.cover .kicker {{ font: 700 10pt var(--display); letter-spacing: .14em; text-transform: uppercase; color: var(--accent);
  margin-top: 16mm; }}
.cover h1 {{ color: var(--on-brand); font-size: 44pt; line-height: 1.02; font-weight: 800; letter-spacing: -.02em;
  margin-top: 4mm; max-width: 150mm; }}
.cover .sub {{ font-size: 13pt; line-height: 1.4; margin-top: 6mm; max-width: 120mm; opacity: .88; }}
.cover .bar {{ position: absolute; left: 18mm; right: 18mm; bottom: 18mm; display: flex; justify-content: space-between;
  align-items: center; border-top: 1px solid rgba(255,255,255,.25); padding-top: 4mm; font-size: 9pt; }}
.cover .bar b {{ color: var(--accent); font-weight: 700; }}
.cover .phones {{ position: absolute; right: 8mm; bottom: 34mm; width: 150mm; height: 140mm; }}
.cover .phones .phone {{ position: absolute; width: 56mm; }}
.cover .phones .p1 {{ left: 0; top: 18mm; transform: rotate(-7deg); }}
.cover .phones .p2 {{ left: 44mm; top: 0; z-index: 2; }}
.cover .phones .p3 {{ left: 88mm; top: 18mm; transform: rotate(7deg); }}

/* Phone frame: dark bezel, a gap, then the screen */
.phone {{ position: relative; background: #0b0b0c; border-radius: 6mm; padding: 3.6mm 2mm 2.4mm;
  border: 1.2px solid var(--mark); }}
.phone::before {{ content: ""; position: absolute; top: 1.3mm; left: 50%; width: 8mm; height: 1mm; margin-left: -4mm;
  border-radius: 1mm; background: #2c2c2e; }}
.phone img {{ display: block; width: 100%; border-radius: 3.2mm; }}
.cover .phone {{ border-width: 2px; box-shadow: none; }}
/* Tablet frame (Vantage, landscape): the same bezel, wider, with the camera on the long edge */
.tablet {{ position: relative; background: #0b0b0c; border-radius: 5mm; padding: 3mm 4.2mm 3mm 3mm;
  border: 1.2px solid var(--mark); }}
.tablet::before {{ content: ""; position: absolute; right: 1.6mm; top: 50%; width: 1mm; height: 1mm; margin-top: -.5mm;
  border-radius: 50%; background: #2c2c2e; }}
.tablet img {{ display: block; width: 100%; border-radius: 2.4mm; }}

/* Part openers */
.part {{ break-before: page; }}
.part-band {{ background: var(--brand); color: var(--on-brand); padding: 16mm 14mm 13mm; margin: 0 16mm;
  border-radius: 5mm; }}
.part-band .num {{ font: 800 40pt/1 var(--display); color: var(--accent); }}
.part-band h2 {{ color: var(--on-brand); font-size: 28pt; font-weight: 800; letter-spacing: -.01em; margin-top: 3mm; }}
.part-band p {{ font-size: 12pt; opacity: .9; margin: 3mm 0 0; max-width: 150mm; }}
.part-list {{ padding: 8mm 16mm 0; columns: 2; column-gap: 10mm; }}
.part-list div {{ break-inside: avoid; padding: 2.2mm 0; border-bottom: 1px solid var(--line); font-size: 10pt; }}
.part-list b {{ font-family: var(--display); font-weight: 600; }}
/* A list a line or two too long for the page under the band: tighten it instead of leaving one item on a page of its own. */
.part-list.dense div {{ padding: 1.2mm 0; font-size: 9.6pt; }}
.part-list.dense span {{ font-size: 8.6pt; }}
.part:has(.dense) .part-band {{ padding: 11mm 14mm 9mm; }}
.part-list.dense {{ padding-top: 5mm; }}
.part-list span {{ color: var(--muted); display: block; font-size: 9pt; }}

/* Feature header */
.feature {{ padding: 0 16mm; break-before: page; }}
.feature.newpage {{ break-before: page; margin-top: 0; border-top: 0; padding-top: 0; }}
.fhead {{ break-inside: avoid; break-after: avoid; }}
.fhead .eyebrow {{ font: 700 8pt var(--display); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }}
.fhead h3 {{ font-size: 19pt; font-weight: 800; letter-spacing: -.01em; margin-top: 1mm; }}
.fhead h3::after {{ content: ""; display: block; width: 14mm; height: 1.4mm; background: var(--mark); margin-top: 2.4mm; }}
.fhead .summary {{ font-size: 12pt; color: var(--fg); margin-top: 3mm; }}
.chips {{ display: flex; flex-wrap: wrap; gap: 1.6mm; margin: 3mm 0 1mm; }}
.chip {{ font: 600 8pt var(--display); padding: .9mm 2.6mm; border-radius: 9mm; background: var(--page); color: var(--fg);
  border: 1px solid var(--line); }}
.chip.switch {{ background: var(--tint); border-color: transparent; }}
.fbody {{ margin-top: 3mm; columns: 1; }}
.points {{ margin: 2mm 0 0; padding: 0; list-style: none; break-inside: avoid; }}
.points li {{ position: relative; padding: 1.1mm 0 1.1mm 6mm; border-bottom: 1px solid var(--line); }}
.points li::before {{ content: ""; position: absolute; left: 0; top: 2.9mm; width: 2.4mm; height: 2.4mm;
  border-radius: 50%; background: var(--mark); }}

/* Screen cards: phone left, caption right (as on the PR review cards) */
.cards {{ margin-top: 6mm; display: grid; grid-template-columns: repeat(3, 1fr); gap: 5mm; }}
.card {{ break-inside: avoid; background: var(--page); border-radius: 4mm; padding: 4mm 4mm 4.5mm; display: flex;
  flex-direction: column; gap: 3.5mm; }}
.card .phone {{ width: 100%; }}
.cards.n1 {{ grid-template-columns: 1fr; }}
.cards.n1 .card {{ flex-direction: row; align-items: flex-start; gap: 7mm; }}
.cards.n1 .card .phone {{ width: 62mm; flex: none; }}
.cards.n1 .card .cap {{ padding-top: 4mm; max-width: 80mm; }}
.cards.n1 .card .cap b {{ font-size: 13pt; }}
.cards.n1 .card .cap span {{ font-size: 10.5pt; }}
.cards.n2 {{ grid-template-columns: repeat(2, 1fr); }}
.cards.n2 .card .phone {{ width: 62mm; align-self: center; }}
.cards.n2 .card .cap {{ padding: 0 6mm; }}
.card .cap {{ padding: 0 .5mm; }}
.cards .card.wide {{ grid-column: 1 / -1; flex-direction: column; align-items: stretch; }}
.cards .card.wide .tablet {{ width: 76%; align-self: center; }}
.cards .card.wide .cap {{ text-align: center; }}
.cards .card.wide .cap {{ max-width: none; padding: 0 1mm; }}
.card .cap b {{ display: block; font: 700 10.5pt/1.25 var(--display); margin-bottom: 1.2mm; }}
.card .cap span {{ font-size: 9.2pt; line-height: 1.42; color: var(--muted); display: block; }}
.card .num {{ font: 800 9pt var(--display); color: var(--ink); display: block; margin-bottom: 1.5mm; letter-spacing: .06em; }}

/* Prose pages (intro, contents, role guides) */
.prose {{ padding: 0 16mm; }}
.prose h2 {{ font-size: 22pt; font-weight: 800; margin: 10mm 0 4mm; letter-spacing: -.01em; }}
.prose h3 {{ font-size: 14pt; font-weight: 700; margin: 7mm 0 2.4mm; break-after: avoid; }}
.prose h4 {{ font-size: 11.5pt; font-weight: 700; margin: 5mm 0 2mm; break-after: avoid; }}
.prose ul, .prose ol {{ margin: 0 0 3mm; padding-left: 5.5mm; }}
.prose li {{ margin: .8mm 0; }}
.prose li::marker {{ color: var(--ink); }}
.prose table {{ width: 100%; border-collapse: collapse; font-size: 9pt; margin: 3mm 0 5mm; break-inside: auto; }}
.prose th {{ text-align: left; font: 700 8.5pt var(--display); background: var(--brand); color: var(--on-brand); padding: 2mm; }}
.prose td {{ padding: 1.8mm 2mm; border-bottom: 1px solid var(--line); vertical-align: top; }}
.prose tr {{ break-inside: avoid; }}
.prose tr:nth-child(even) td {{ background: var(--page); }}
.prose code {{ font-family: var(--display); font-size: .92em; background: var(--page); padding: 0 1mm; border-radius: 1mm; }}
.prose blockquote {{ margin: 3mm 0; padding: 3mm 4mm; background: var(--tint); border-radius: 3mm; }}
.prose blockquote p:last-child {{ margin: 0; }}
.toc {{ columns: 2; column-gap: 10mm; font-size: 9.6pt; }}
.toc .tp {{ break-inside: avoid; margin-bottom: 4mm; }}
.toc .tp > b {{ display: flex; justify-content: space-between; font: 700 10.5pt var(--display); border-bottom: 2px solid var(--mark);
  padding-bottom: 1mm; margin-bottom: 1mm; }}
.toc .tf {{ display: flex; justify-content: space-between; gap: 3mm; padding: .7mm 0; border-bottom: 1px dotted var(--line); }}
.toc .tf i {{ font-style: normal; color: var(--muted); }}
.lead {{ font-size: 13pt; line-height: 1.45; }}
.stat-row {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 4mm; margin: 6mm 0; }}
.stat {{ background: var(--page); border-radius: 4mm; padding: 4mm; }}
.stat b {{ display: block; font: 800 22pt/1 var(--display); color: var(--ink); }}
.stat span {{ font-size: 9pt; color: var(--muted); }}
.endnote {{ break-before: page; }}
"""


def phone(uri, cls=""):
    frame = "tablet" if uri in LANDSCAPE else "phone"
    return f'<div class="{frame} {cls}"><img src="{uri}"></div>'


def card(uri, title, text, num=None):
    n = f'<span class="num">{esc(num)}</span>' if num else ""
    wide = " wide" if uri in LANDSCAPE else ""
    return (f'<div class="card{wide}">{phone(uri)}<div class="cap">{n}<b>{esc(title)}</b>'
            f'<span>{esc(text)}</span></div></div>')


def cover(L, kicker, title, sub, label, shots):
    logo = (f'<img class="logo" src="{L["logo_uri"]}">' if L["logo_uri"]
            else f'<img class="hq" style="height:14mm" src="{L["hq_dark"]}">')
    phones = "".join(phone(u, f"p{i+1}") for i, u in enumerate(shots[:3]))
    powered = "" if not L["logo_uri"] else f'<img src="{L["hq_dark"]}" style="height:5mm;vertical-align:middle">'
    return f"""<section class="cover">{logo}
<div class="kicker">{esc(kicker)}</div><h1>{title}</h1><div class="sub">{esc(sub)}</div>
<div class="phones">{phones}</div>
<div class="bar"><span>{powered}</span><b>{esc(label)}</b></div></section>"""


def page(L, title, body):
    return f"""<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><title>{esc(title)}</title>
<style>{css(L)}</style></head><body>{body}</body></html>"""
