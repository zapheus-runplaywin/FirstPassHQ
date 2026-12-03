"""The phone version of a role guide: one web page a member reads in their phone's browser.

Used by build-role-guide.py when WEB=1. The PDF stays the print version; this page holds the same
words and screens, laid out for a narrow screen: text at the phone's own reading size, each topic
folded under its heading, a search box, screens that open full size, and tables that stack.

    <out dir>/user-guide-<role>.html
    <out dir>/img/<name>.webp          the screens, shared by every role's page of the edition

Nothing is loaded from anywhere else: no fonts, scripts or trackers from another site.
"""
import html
import os
import re

from PIL import Image

esc = html.escape


def slug(text):
    """A heading's address, worked out the way GitHub does for the guide's own links."""
    text = re.sub(r"[*`]", "", text).strip().lower()
    text = re.sub(r"[^\w\- ]", "", text)
    return text.replace(" ", "-")


def heading_ids(md):
    """Every heading of the guide, in order -> its address, numbered like GitHub when two match."""
    seen, ids, where = {}, {}, [None, None, None]
    for m in re.finditer(r"^(#{2,4}) (.+?)\s*$", md, re.M):
        level, text = len(m.group(1)), m.group(2)
        base = slug(text)
        n = seen.get(base, 0)
        seen[base] = n + 1
        where[level - 2] = text
        for deeper in range(level - 1, 3):
            where[deeper] = None
        ids[tuple(where[: level - 1])] = base if n == 0 else f"{base}-{n}"
    return ids


def save_image(src, outdir):
    """Writes the screen as WebP into <outdir>/img and returns (file name, width, height)."""
    name = os.path.splitext(os.path.basename(src))[0] + ".webp"
    dst = os.path.join(outdir, "img", name)
    im = Image.open(src).convert("RGB")
    limit = 1280 if im.width > im.height else 780
    if im.width > limit:
        im = im.resize((limit, round(im.height * limit / im.width)), Image.LANCZOS)
    if not os.path.exists(dst):
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        im.save(dst, "WEBP", quality=80, method=6)
    return name, im.width, im.height


def shots_html(images, imgdir, outdir):
    """images: [(file, alt)] -> a strip of screens, each opening full size."""
    out = []
    for file, alt in images:
        name, w, h = save_image(os.path.join(imgdir, os.path.basename(file)), outdir)
        wide = " wide" if w > h else ""
        out.append(f'<figure class="shot{wide}"><a href="img/{name}"><img loading="lazy" decoding="async" src="img/{name}" '
                   f'width="{w}" height="{h}" alt="{alt}"></a><figcaption>{alt}</figcaption></figure>')
    return f'<div class="shots{" one" if len(out) == 1 else ""}">{"".join(out)}</div>'


def wrap_screens(h):
    """A screen on its own moves up beside the words it follows, which wrap around it.

    The guide puts a screen after the paragraph or list it shows. On a phone that leaves the screen
    alone on a row with empty space beside it, so it goes before that block and floats to the right.
    Two or more screens together stay as a strip to swipe, and a wide (tablet) screen keeps the row.
    """
    block = r"(<p>(?:(?!</p>).)*</p>|<ul>(?:(?!</ul>).)*</ul>|<ol>(?:(?!</ol>).)*</ol>)"
    one = r'<div class="shots one">(<figure class="shot">(?:(?!</figure>).)*</figure>)</div>'
    h = re.sub(block + r"(\s*)" + one, lambda m: f'<div class="beside">{m.group(3)}</div>{m.group(1)}{m.group(2)}', h, flags=re.S)
    # A screen that opens a paragraph sits beside the rest of it.
    h = re.sub(r"<p>\s*" + one, lambda m: f'<div class="beside">{m.group(1)}</div><p>', h, flags=re.S)
    # A second screen after the same words sits beside the words that follow it.
    return re.sub(one + r"(\s*)" + block, lambda m: f'<div class="beside">{m.group(1)}</div>{m.group(2)}{m.group(3)}', h, flags=re.S)


def label_tables(h):
    """Each cell says which column it is in, so a table can stack on a narrow screen."""
    def table(m):
        t = m.group(0)
        heads = [re.sub(r"<[^>]+>", "", x).strip() for x in re.findall(r"<th[^>]*>(.*?)</th>", t, re.S)]

        def row(r):
            cells = iter(heads)
            return re.sub(r"<td([^>]*)>", lambda c: f'<td{c.group(1)} data-label="{esc(next(cells, ""))}">', r.group(0))

        t = re.sub(r"<tr>.*?</tr>", row, t, flags=re.S)
        return f'<div class="table cols{len(heads)}">{t}</div>'

    return re.sub(r"<table>.*?</table>", table, h, flags=re.S)


def drop_dead_links(h, ids):
    """A link to a part of the full guide this role's page doesn't hold becomes plain words."""
    def link(m):
        return m.group(0) if m.group(1) in ids else m.group(2)
    return re.sub(r'<a href="#([^"]+)">(.*?)</a>', link, h, flags=re.S)


CSS = """
:root { color-scheme: light dark; --bg:#ffffff; --ink:#16181d; --muted:#5b6270; --line:#e3e6eb; --card:#f4f5f7;
  --brand:BRAND; --on-brand:ONBRAND; --accent:ACCENT; --on-accent:ONACCENT; --link:LINK; }
@media (prefers-color-scheme: dark) {
  :root { --bg:#0f1115; --ink:#eef0f3; --muted:#a3abb8; --line:#2a2f38; --card:#191c22; --link:DARKLINK; }
}
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; scroll-padding-top: 64px; }
body { margin: 0; background: var(--bg); color: var(--ink);
  font: 1.0625rem/1.6 system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  overflow-wrap: break-word; }
a { color: var(--link); text-underline-offset: 2px; }
.top { position: sticky; top: 0; z-index: 5; background: var(--brand); color: var(--on-brand);
  display: flex; align-items: center; gap: 10px; padding: 10px 16px; min-height: 52px; }
.top img { height: 32px; width: auto; flex: none; }
.top b { flex: 1; font-size: 1rem; line-height: 1.25; }
.top a { color: var(--on-accent); background: var(--accent); text-decoration: none; font-weight: 700;
  font-size: .9375rem; padding: 8px 14px; border-radius: 999px; white-space: nowrap; }
main { max-width: 44rem; margin: 0 auto; padding: 20px 16px 48px; }
h1 { font-size: 1.75rem; line-height: 1.2; margin: 8px 0 12px; letter-spacing: -.01em; }
h2 { font-size: 1.375rem; line-height: 1.25; margin: 0; }
h4 { font-size: 1.0625rem; margin: 1.4em 0 .4em; }
h5 { font-size: 1rem; margin: 1.2em 0 .3em; }
p, ul, ol { margin: 0 0 .9em; }
ul, ol { padding-left: 1.3em; }
li { margin-bottom: .45em; }
code { font: inherit; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background: var(--card);
  border: 1px solid var(--line); border-radius: 6px; padding: 0 .3em; }
.about { margin-top: 28px; padding: 16px; background: var(--card); border: 1px solid var(--line); border-radius: 14px; }
.about h2 { font-size: 1.125rem; margin-bottom: 8px; }
.about p:last-child { margin-bottom: 0; }
.safe { border-left: 4px solid var(--accent); background: var(--card); padding: 12px 14px; border-radius: 0 10px 10px 0; }
.small { color: var(--muted); font-size: .9375rem; }
.find { position: relative; margin: 20px 0 6px; }
.find input { width: 100%; font: inherit; color: inherit; background: var(--card); border: 1px solid var(--line);
  border-radius: 12px; padding: 12px 14px; min-height: 48px; }
.tools { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 44px; }
.tools button { font: inherit; font-size: .9375rem; color: var(--link); background: none; border: 0; padding: 10px 0;
  text-decoration: underline; text-underline-offset: 2px; }
.jump { list-style: none; padding: 0; margin: 4px 0 8px; border-top: 1px solid var(--line); }
.jump li { margin: 0; border-bottom: 1px solid var(--line); }
.jump a { display: flex; gap: 12px; align-items: baseline; padding: 12px 2px; text-decoration: none; color: var(--ink); font-weight: 600; }
.jump span { color: var(--muted); font-variant-numeric: tabular-nums; font-weight: 700; }
.jump i { margin-left: auto; font-style: normal; font-weight: 400; color: var(--muted); font-size: .9375rem; white-space: nowrap; }
.part { margin-top: 36px; }
.part > header { background: var(--brand); color: var(--on-brand); border-radius: 14px; padding: 16px; margin-bottom: 14px; }
.part > header span { display: block; color: var(--accent); font-weight: 800; font-size: 1rem; }
.topic { border-bottom: 1px solid var(--line); }
.topic > summary { list-style: none; cursor: pointer; display: flex; align-items: center; gap: 12px; padding: 14px 2px;
  font-weight: 650; font-size: 1.0625rem; line-height: 1.3; min-height: 52px; }
.topic > summary::-webkit-details-marker { display: none; }
.topic > summary::after { content: ""; flex: none; margin-left: auto; width: 9px; height: 9px; border-right: 2px solid var(--muted);
  border-bottom: 2px solid var(--muted); transform: rotate(45deg); transition: transform .15s; }
.topic[open] > summary::after { transform: rotate(-135deg); }
.topic[open] > summary { color: var(--link); }
.topic > div { padding: 2px 2px 18px; }
.shots { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x proximity; margin: 6px -16px 16px; padding: 4px 16px 10px;
  -webkit-overflow-scrolling: touch; }
.shot { flex: none; width: min(64vw, 250px); margin: 0; scroll-snap-align: center; background: var(--card);
  border: 1px solid var(--line); border-radius: 14px; padding: 10px; }
.shots.one .shot { width: min(72vw, 280px); }
.shot.wide { width: min(86vw, 520px); }
.beside { float: right; clear: right; width: min(42%, 190px); margin: 4px 0 10px 14px; }
.beside .shot { width: auto; padding: 6px; border-radius: 12px; }
.beside .shot figcaption { font-size: .8125rem; line-height: 1.35; margin-top: 6px; }
.topic > div::after, .part::after, .about::after { content: ""; display: block; clear: both; }
.shots, .table, h4, h5 { clear: both; }
.shot a { display: block; border-radius: 10px; overflow: hidden; background: #000; }
.shot img { display: block; width: 100%; height: auto; }
.shot figcaption { font-size: .9375rem; line-height: 1.4; color: var(--muted); margin-top: 8px; }
.table { margin: 0 0 1em; }
table { border-collapse: collapse; width: 100%; font-size: 1rem; }
th, td { text-align: left; vertical-align: top; padding: 8px 10px; border-bottom: 1px solid var(--line); }
th { font-size: .875rem; color: var(--muted); }
@media (max-width: 719px) {
  .table thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .table tr { display: block; background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; margin-bottom: 10px; }
  .table td { display: block; border: 0; padding: 2px 0; }
  .table td:first-child { font-size: 1.0625rem; padding-bottom: 4px; }
  .table td:not(:first-child)::before { content: attr(data-label) ": "; color: var(--muted); font-size: .9375rem; }
  .table.cols2 td:not(:first-child)::before { content: none; }
}
footer { max-width: 44rem; margin: 0 auto; padding: 20px 16px 48px; border-top: 1px solid var(--line); }
footer .pdf { display: inline-block; font-weight: 700; padding: 10px 0; }
.ai { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 14px 16px 16px; margin: 0 0 18px; scroll-margin-top: 72px; }
.ai h2 { font-size: 1.1875rem; line-height: 1.3; margin: 0 0 6px; }
.ai p { margin: 0 0 8px; }
.ai ol { margin: 0 0 12px; padding-left: 1.4rem; }
.ai .go { display: flex; flex-wrap: wrap; gap: 10px; margin: 0 0 8px; }
.ai button { font: inherit; font-weight: 700; min-height: 48px; padding: 0 20px; border-radius: 999px; border: 2px solid var(--accent); background: var(--accent); color: var(--on-accent); cursor: pointer; }
.ai button.other { background: transparent; border-color: var(--line); color: var(--ink); }
.ai [role=status] { font-weight: 700; min-height: 1.6em; }
.none { display: none; }
[hidden] { display: none !important; }
@media print { .top, .find, .tools { display: none; } .topic > div { display: block; } }
"""

JS = """
(function () {
  var topics = [].slice.call(document.querySelectorAll('.topic'));
  var parts = [].slice.call(document.querySelectorAll('.part'));
  var box = document.getElementById('find'), count = document.getElementById('count'), all = document.getElementById('all');
  function show(id) {
    var el = id && document.getElementById(id);
    if (!el) return;
    var t = el.closest('.topic');
    if (t) { t.hidden = false; t.open = true; t.closest('.part').hidden = false; }
    el.scrollIntoView();
  }
  function fromHash() { show(decodeURIComponent(location.hash.slice(1))); }
  window.addEventListener('hashchange', fromHash);
  if (location.hash) fromHash();
  all.addEventListener('click', function () {
    var open = all.getAttribute('data-open') !== '1';
    topics.forEach(function (t) { if (!t.hidden) t.open = open; });
    all.setAttribute('data-open', open ? '1' : '0');
    all.textContent = open ? 'Close all topics' : 'Open all topics';
  });
  box.addEventListener('input', function () {
    var words = box.value.toLowerCase().split(/\\s+/).filter(Boolean), n = 0;
    topics.forEach(function (t) {
      var text = t.textContent.toLowerCase();
      var hit = words.every(function (w) { return text.indexOf(w) >= 0; });
      t.hidden = !hit; if (hit) n++;
    });
    parts.forEach(function (p) {
      var any = [].some.call(p.querySelectorAll('.topic'), function (t) { return !t.hidden; });
      p.hidden = words.length > 0 && !any;
    });
    ['jump', 'hint', 'about'].forEach(function (id) { document.getElementById(id).hidden = words.length > 0; });
    count.textContent = words.length ? (n === 1 ? '1 topic mentions it' : n + ' topics mention it') : '';
  });
  // The AI-ready version: copy it or share it as a file in one tap. A text file opened in a
  // phone's browser is hard to select and copy, so the page fetches it and hands it over.
  var ai = document.getElementById('ai'), copy = document.getElementById('ai-copy'), share = document.getElementById('ai-share');
  var said = document.getElementById('ai-said'), file = ai.getAttribute('data-text'), text = null, getting = null;
  function get() {
    if (!getting) {
      getting = fetch(file).then(function (r) { if (!r.ok) throw new Error('guide'); return r.text(); })
        .then(function (t) { text = t; return t; });
      getting.catch(function () { getting = null; });
    }
    return getting;
  }
  function say(words) { said.textContent = words; }
  function copied() { say('Copied. Open your AI assistant, paste, and ask your question.'); }
  function notCopied() { say(text === null ? 'Couldn\u2019t get the guide. Check your connection and try again.' : 'Couldn\u2019t copy it here. Tap Share the guide, or open it as text below.'); }
  function byHand(t) {
    var box = document.createElement('textarea');
    box.value = t; box.setAttribute('readonly', ''); box.style.position = 'fixed'; box.style.opacity = '0';
    document.body.appendChild(box); box.select(); box.setSelectionRange(0, t.length);
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(box);
    if (ok) copied(); else notCopied();
  }
  // Fetched before the tap where it can be, so the copy happens inside the tap (phones insist).
  ['pointerdown', 'touchstart', 'focusin'].forEach(function (on) { ai.addEventListener(on, function () { get().catch(function () {}); }, { passive: true }); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (seen, o) { if (seen[0].isIntersecting) { get().catch(function () {}); o.disconnect(); } }).observe(ai);
  }
  copy.addEventListener('click', function () {
    say('Copying\u2026');
    var clip = navigator.clipboard;
    if (text !== null) {
      if (clip && clip.writeText) clip.writeText(text).then(copied, function () { byHand(text); }); else byHand(text);
    } else if (clip && clip.write && window.ClipboardItem) {
      var later = get().then(function (t) { return new Blob([t], { type: 'text/plain' }); });
      clip.write([new ClipboardItem({ 'text/plain': later })]).then(copied, function () { get().then(byHand, notCopied); });
    } else {
      get().then(function (t) { return clip && clip.writeText ? clip.writeText(t).then(copied, function () { byHand(t); }) : byHand(t); }, notCopied);
    }
  });
  if (navigator.share) {
    share.hidden = false;
    share.addEventListener('click', function () {
      say('');
      get().then(function (t) {
        var name = file.split('/').pop(), title = document.title;
        var here = document.createElement('a'); here.href = file;
        var what = { title: title, url: here.href };
        try {
          var f = new File([t], name, { type: 'text/plain' });
          if (navigator.canShare && navigator.canShare({ files: [f] })) what = { title: title, files: [f] };
        } catch (e) {}
        return navigator.share(what);
      }).catch(function (e) {
        if (e && e.name === 'AbortError') return;
        say(text === null ? 'Couldn\u2019t get the guide. Check your connection and try again.' : 'Tap Share the guide once more.');
      });
    });
  }
})();
"""


def page(L, role, readers, label, build, lead, safe_html, intro_html, parts, logo_file):
    """parts: [(number, name, intro html, [(topic id, title, html)])]"""
    dark_link = L["accent"]
    css = (CSS.replace("ONBRAND", L["on_brand"]).replace("BRAND", L["brand"]).replace("ONACCENT", L["on_accent"])
           .replace("DARKLINK", dark_link).replace("ACCENT", L["accent"]).replace("LINK", L["ink"] if L["ink"] != "#000000" else "#16181d"))
    jump = "".join(f'<li><a href="#part-{k}"><span>{k:02d}</span>{esc(name)}<i>{len(topics)} topic{"" if len(topics) == 1 else "s"}</i></a></li>'
                   for k, name, _, topics in parts)
    body = []
    for k, name, intro, topics in parts:
        rows = "".join(f'<details class="topic" id="{tid}"><summary>{esc(t)}</summary><div>{h}</div></details>' for tid, t, h in topics)
        body.append(f'<section class="part" id="part-{k}"><header><span>{k:02d}</span><h2>{esc(name)}</h2></header>{intro}{rows}</section>')
    title = f"Guide for {readers}"
    logo = f'<img src="img/{logo_file}" alt="">' if logo_file else ""
    return f"""<!doctype html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex">
<meta name="guide-build" content="{build}">
<meta name="guide-role" content="{role}">
<meta name="description" content="The {esc(L['shown'])} user guide for {esc(readers)}, for reading on a phone.">
<title>{esc(title)} · {esc(L['shown'])}</title>
<style>{css}</style>
</head>
<body>
<div class="top" id="top">{logo}<b>{esc(title)}</b><a href="#find">Search</a></div>
<main>
<h1>{esc(title)}</h1>
{safe_html}
<div class="find"><input id="find" type="search" placeholder="Search this guide" aria-label="Search this guide" autocomplete="off"></div>
<div class="tools"><span class="small" id="count" role="status"></span><button type="button" id="all">Open all topics</button></div>
<ul class="jump" id="jump">{jump}</ul>
<p class="small" id="hint">Tap a topic to open it, and a screen to see it full size. Or <a href="#ai">ask an AI assistant</a>.</p>
<section class="about" id="about"><h2>About this guide</h2><p>{lead}</p>{intro_html}</section>
{''.join(body)}
</main>
<footer>
<section class="ai" id="ai" data-text="user-guide-{role}.txt">
<h2>Ask an AI assistant</h2>
<p>Rather ask than read? Give the AI-ready version, this guide as plain text, to an AI assistant you use.</p>
<ol><li>Tap <b>Copy the guide</b>.</li><li>Open your AI assistant and paste it into a new chat.</li><li>Ask how to do something in the app.</li></ol>
<div class="go"><button type="button" id="ai-copy">Copy the guide</button><button type="button" class="other" id="ai-share" hidden>Share the guide</button></div>
<p id="ai-said" role="status"></p>
<p class="small"><b>Share the guide</b> sends it as a file, to an assistant's app or to yourself. Keep real names and details out of your questions; the guide holds no one's real details.</p>
</section>
<p><a class="pdf" href="user-guide-{role}.pdf">Print version (PDF)</a><br>
<a class="pdf" href="user-guide-{role}.txt">AI-ready version</a> <span class="small">(open as text)</span></p>
<p class="small">{esc(label)}. Every person shown is made up.</p>
<p class="small"><a href="#top">Back to the top</a> · <a href="https://firstpass-hq.expo.app/support">Support</a> · <a href="https://firstpass-hq.expo.app/privacy">Privacy policy</a></p>
</footer>
<script>{JS}</script>
</body>
</html>
"""
