#!/usr/bin/env python3
"""Builds one web page from docs/architecture, for reading the diagrams on a
phone, tablet or computer without scrolling through GitHub: tabs for the
system design, the data model by area, what runs where and the flaws found.

    python3 -m venv /tmp/arch && /tmp/arch/bin/pip install 'markdown>=3.5,<4'
    /tmp/arch/bin/python tools/architecture/build-page.py out.html

It changes nothing in the repository and reads only the committed files, so
the page says what docs/architecture says. Run scripts/build-data-model.py
first if the database changed. The page loads Mermaid (pinned below) from
cdnjs to draw the diagrams, and nothing else from outside."""

import html
import json
import re
import subprocess
import sys
from pathlib import Path

import markdown

ROOT = Path(__file__).resolve().parent.parent.parent
DOCS = ROOT / 'docs/architecture'
REPO_URL = 'https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main'
MERMAID = 'https://cdnjs.cloudflare.com/ajax/libs/mermaid/11.9.0/mermaid.min.js'


def link_target(href: str, folder: str, areas: set[str]) -> str:
    """Where a link in a Markdown file goes on the page."""
    if re.match(r'^(https?:|#)', href):
        return href
    path, _, anchor = href.partition('#')
    name = Path(path).name
    stem = name[:-3] if name.endswith('.md') else name
    in_model = folder == 'data-model' or path.startswith('data-model/')
    if in_model and stem in areas and '..' not in path:
        return f'#data-{stem}'
    if in_model and name == 'README.md' and '..' not in path:
        return '#data'
    if path in ('system.md', '../system.md'):
        return '#system-1'
    if path in ('inventory.md', '../inventory.md'):
        return '#runs'
    if name.startswith('review-'):
        return '#flaws'
    resolved = (DOCS / folder / path).resolve().relative_to(ROOT)
    return f'{REPO_URL}/{resolved}' + (f'#{anchor}' if anchor else '')


def to_html(text: str, folder: str, areas: set[str]) -> str:
    text = re.sub(r'<!--.*?-->', '', text, flags=re.S)
    blocks: list[str] = []

    def keep(match):
        blocks.append(match.group(1))
        return f'\n\nMERMAIDBLOCK{len(blocks) - 1}\n\n'

    text = re.sub(r'```mermaid\n(.*?)```', keep, text, flags=re.S)
    text = text.replace('<details>', '<details markdown="1">')
    out = markdown.markdown(text, extensions=['tables', 'fenced_code', 'md_in_html'])
    out = re.sub(
        r'href="([^"]+)"',
        lambda m: f'href="{html.escape(link_target(html.unescape(m.group(1)), folder, areas))}"',
        out,
    )
    out = out.replace('<table>', '<div class="scroll"><table>').replace('</table>', '</table></div>')

    def figure(match):
        source = html.escape(blocks[int(match.group(1))])
        return (
            '<figure class="diagram"><button type="button" class="zoom">Larger</button>'
            f'<div class="canvas"><pre class="mermaid-src" hidden>{source}</pre></div></figure>'
        )

    return re.sub(r'<p>MERMAIDBLOCK(\d+)</p>', figure, out)


def split_sections(text: str) -> tuple[str, list[tuple[str, str]]]:
    """A Markdown file's opening, and its `## ` sections as (title, body)."""
    parts = re.split(r'(?m)^## (.+)$', text)
    sections = [(parts[i].strip(), parts[i + 1]) for i in range(1, len(parts), 2)]
    return parts[0], sections


def drop_title(text: str) -> str:
    return re.sub(r'\A\s*(<!--.*?-->\s*)?# [^\n]+\n', '', text, count=1, flags=re.S)


def main() -> int:
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('architecture.html')
    mapping = json.loads((DOCS / 'data-model.json').read_text())
    areas = {area['key'] for area in mapping['areas']}
    commit = subprocess.run(
        ['git', '-C', str(ROOT), 'log', '-1', '--format=%h, %cd', '--date=format:%-d %B %Y'],
        capture_output=True, text=True,
    ).stdout.strip()

    views: list[tuple[str, str]] = []  # (id, html)

    # System design: one view per numbered picture.
    intro, sections = split_sections((DOCS / 'system.md').read_text())
    system_nav = []
    for number, (title, body) in enumerate(sections, 1):
        name = re.sub(r'^\d+\.\s*', '', title)
        system_nav.append((f'system-{number}', f'{number}. {name}'))
        views.append((f'system-{number}', f'<h2>{html.escape(title)}</h2>' + to_html(body, '', areas)))

    # Data model: the overview, then one view per area.
    overview = drop_title((DOCS / 'data-model/README.md').read_text())
    views.append(('data', '<h2>The data model, by area</h2>' + to_html(overview, 'data-model', areas)))
    groups: dict[str, list[dict]] = {}
    for area in mapping['areas']:
        groups.setdefault(area['group'], []).append(area)
        page = drop_title((DOCS / f'data-model/{area["key"]}.md').read_text())
        views.append((f'data-{area["key"]}', f'<h2>{html.escape(area["title"])}</h2>' + to_html(page, 'data-model', areas)))

    views.append(('runs', '<h2>What runs where</h2>' + to_html(drop_title((DOCS / 'inventory.md').read_text()), '', areas)))

    reviews = sorted(DOCS.glob('review-*.md'))
    flaws_text = reviews[-1].read_text() if reviews else '# Flaws\n\nNo review has been written.'
    flaws_title = re.search(r'(?m)^# (.+)$', flaws_text).group(1)
    flaws_intro, flaw_groups = split_sections(drop_title(flaws_text))
    views.append(('flaws', f'<h2>{html.escape(flaws_title)}</h2>' + to_html(drop_title(flaws_text), '', areas)))

    readme_intro, readme_sections = split_sections((DOCS / 'README.md').read_text())
    upkeep = ''.join(f'<h2>{html.escape(t)}</h2>' + to_html(b, '', areas) for t, b in readme_sections)
    views.append(('upkeep', upkeep))

    # The opening view: the answer, the numbers, and the flaws by title.
    inventory = (DOCS / 'inventory.md').read_text()

    def rows(heading: str) -> int:
        block = inventory.split(f'## {heading}', 1)[1].split('\n## ', 1)[0]
        return max(0, len([line for line in block.splitlines() if line.startswith('| ')]) - 2)

    tables = sum(len(area['tables']) for area in mapping['areas'])
    tiles = [
        (tables, 'tables', '#data'), (len(areas), 'areas', '#data'),
        (len(mapping.get('unenforced_links', {})), 'ids kept without a link', '#flaws'),
        (rows('Workflows'), 'workflows', '#runs'), (rows('Edge functions'), 'edge functions', '#runs'),
        (rows('Storage buckets'), 'storage buckets', '#runs'), (rows('Jobs the database'), 'timed jobs', '#runs'),
    ]
    flaw_list = ''
    for group, body in flaw_groups:
        items = re.findall(r'(?m)^### (\d+)\. (.+)$', body)
        if items:
            flaw_list += f'<h3>{html.escape(group)}</h3><ol class="flaws">' + ''.join(
                f'<li value="{n}">{markdown.markdown(t)[3:-4]}</li>' for n, t in items
            ) + '</ol>'
    why = next((b for t, b in readme_sections if t.startswith('Why')), '')
    start = (
        '<h2>Start here</h2>'
        '<p class="lede">How FirstPass HQ is put together: six pictures of the system, and the database in '
        f'{len(areas)} areas you can open one at a time. The data model pictures are drawn from the database '
        'itself, and a check on every branch fails when they fall behind.</p>'
        '<div class="tiles">' + ''.join(
            f'<a class="tile" href="{href}"><b>{count}</b><span>{label}</span></a>' for count, label, href in tiles
        ) + '</div>'
        '<div class="two"><section><h3>Where to look</h3><ul class="where">'
        '<li><a href="#system-1">The whole system</a> for which app talks to what.</li>'
        '<li><a href="#system-3">How a request is let in</a> for who can see or do something.</li>'
        '<li><a href="#system-4">From a merge to a phone</a> for what an update or a build carries.</li>'
        '<li><a href="#data">The data model</a> for where a record lives and what it hangs off.</li>'
        '<li><a href="#flaws">Flaws found</a> for what to fix, in priority order.</li>'
        '</ul></section>'
        f'<section><h3>Flaws found, by priority</h3>{flaw_list}<p><a href="#flaws">Read each one</a></p></section></div>'
        '<h3>Why they are built this way</h3>' + to_html(why, '', areas)
    )
    views.insert(0, ('start', start))

    nav = [('start', 'Start here'), ('system-1', 'System design'), ('data', 'Data model'),
           ('runs', 'What runs where'), ('flaws', 'Flaws found'), ('upkeep', 'Keeping it current')]
    nav_html = ''.join(f'<a href="#{key}" data-tab="{key.split("-")[0]}">{label}</a>' for key, label in nav)
    system_html = ''.join(f'<a href="#{key}">{html.escape(label)}</a>' for key, label in system_nav)
    data_html = '<a href="#data">All areas</a>' + ''.join(
        f'<span class="group">{html.escape(group)}</span>' + ''.join(
            f'<a href="#data-{a["key"]}">{html.escape(a["title"])} <i>{len(a["tables"])}</i></a>' for a in members
        ) for group, members in groups.items()
    )
    body = ''.join(f'<section class="view" id="view-{key}" hidden>{content}</section>' for key, content in views)

    page = TEMPLATE.replace('{{NAV}}', nav_html).replace('{{SYSTEM}}', system_html).replace('{{DATA}}', data_html)
    page = page.replace('{{VIEWS}}', body).replace('{{COMMIT}}', html.escape(commit)).replace('{{MERMAID}}', MERMAID)
    target.write_text(page)
    print(f'{target}: {len(views)} views, {len(page) // 1024} KB')
    return 0


TEMPLATE = r"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>FirstPass HQ architecture</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700&family=Source+Sans+3:wght@400;600&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet">
<style>
/* Layout: a fixed header with tabs, one view at a time, diagrams full width. FirstPass navy and orange. */
:root {
  --page: #f4f6f9; --card: #ffffff; --ink: #0f172a; --muted: #566174; --line: #d6dce6;
  --accent: #c94a02; --accent-soft: #fdeadf; --head: #0f172a; --on-head: #ffffff;
  --display: "Archivo", "Helvetica Neue", Arial, sans-serif;
  --body: "Source Sans 3", "Segoe UI", system-ui, sans-serif;
  --mono: "JetBrains Mono", ui-monospace, Menlo, monospace;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --page: #0b1120; --card: #131c2e; --ink: #e8edf5; --muted: #9aa7ba; --line: #2a364b;
    --accent: #ff8a3d; --accent-soft: #3a2314; --head: #060b16; --on-head: #ffffff; color-scheme: dark;
  }
}
:root[data-theme="dark"] {
  --page: #0b1120; --card: #131c2e; --ink: #e8edf5; --muted: #9aa7ba; --line: #2a364b;
  --accent: #ff8a3d; --accent-soft: #3a2314; --head: #060b16; --on-head: #ffffff; color-scheme: dark;
}
* { box-sizing: border-box; }
html { scroll-padding-top: 8rem; }
body { margin: 0; background: var(--page); color: var(--ink); font: 17px/1.5 var(--body); }
a { color: var(--accent); }
a:focus-visible, button:focus-visible, summary:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
header { position: sticky; top: 0; z-index: 5; background: var(--head); color: var(--on-head); }
.bar { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 20px; padding: 10px 20px 0; }
.bar h1 { font: 700 19px/1.2 var(--display); margin: 0; letter-spacing: .01em; }
.bar small { color: #aab4c5; font-size: 13px; }
nav.tabs { display: flex; gap: 2px; padding: 8px 12px 0; overflow-x: auto; }
nav.tabs a { color: #c6cfdd; text-decoration: none; padding: 8px 12px; border-radius: 8px 8px 0 0; white-space: nowrap; font-weight: 600; font-size: 15px; }
nav.tabs a.on { background: var(--page); color: var(--ink); }
nav.sub { display: none; flex-wrap: wrap; gap: 6px; align-items: center; padding: 10px 20px; background: var(--page); border-bottom: 1px solid var(--line); max-height: 9.5rem; overflow-y: auto; }
nav.sub.on { display: flex; }
nav.sub a { color: var(--ink); text-decoration: none; font-size: 14px; padding: 3px 10px; border: 1px solid var(--line); border-radius: 999px; background: var(--card); white-space: nowrap; }
nav.sub a.on { background: var(--accent); border-color: var(--accent); color: #fff; }
nav.sub a i { font-style: normal; color: var(--muted); font-size: 12px; }
nav.sub a.on i { color: #fff; }
nav.sub .group { font: 700 11px/1 var(--display); text-transform: uppercase; letter-spacing: .08em; color: var(--muted); margin-left: 8px; }
main { max-width: 1280px; margin: 0 auto; padding: 20px 20px 60px; }
h2 { font: 700 26px/1.2 var(--display); margin: 0 0 12px; text-wrap: balance; }
h3 { font: 700 18px/1.3 var(--display); margin: 26px 0 8px; text-wrap: balance; }
.view > p, .view > ul, .view > ol, .view section > p, .lede { max-width: 72ch; }
.lede { font-size: 19px; }
code { font: 0.86em var(--mono); background: var(--accent-soft); padding: 1px 4px; border-radius: 4px; overflow-wrap: anywhere; }
.scroll { overflow-x: auto; margin: 10px 0; }
table { border-collapse: collapse; background: var(--card); font-size: 15px; min-width: 100%; }
th, td { text-align: left; vertical-align: top; padding: 7px 10px; border: 1px solid var(--line); }
th { font: 700 13px/1.3 var(--display); background: var(--accent-soft); }
td { font-variant-numeric: tabular-nums; }
.diagram { margin: 14px 0; background: #ffffff; border: 1px solid var(--line); border-radius: 10px; padding: 10px; position: relative; }
.diagram .canvas { overflow: auto; min-height: 80px; }
.diagram svg { max-width: 100%; height: auto; display: block; margin: 0 auto; }
.diagram.big svg { max-width: none; width: 1900px; }
.diagram .zoom { position: absolute; top: 8px; right: 8px; z-index: 1; font: 600 13px var(--body); padding: 4px 10px; border-radius: 6px; border: 1px solid #c9d1dd; background: #fff; color: #0f172a; cursor: pointer; }
.diagram .fail { color: #9b1c1c; font: 14px var(--mono); white-space: pre-wrap; }
details { background: var(--card); border: 1px solid var(--line); border-radius: 8px; margin: 6px 0; padding: 0 12px; }
summary { cursor: pointer; padding: 8px 0; }
.tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin: 18px 0; }
.tile { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; text-decoration: none; color: var(--ink); display: flex; flex-direction: column; }
.tile b { font: 700 30px/1.1 var(--display); font-variant-numeric: tabular-nums; }
.tile span { color: var(--muted); font-size: 14px; }
.two { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 0 32px; }
.where, .flaws { padding-left: 1.3em; margin: 0; }
.where li, .flaws li { margin: 4px 0; }
@media (max-width: 760px) { nav.sub { flex-wrap: nowrap; overflow-x: auto; max-height: none; } }
@media (max-width: 500px) { body { font-size: 16px; } main { padding: 16px 16px 48px; } h2 { font-size: 22px; } }
</style>
</head>
<body>
<header>
  <div class="bar"><h1>FirstPass HQ architecture</h1><small>Built from docs/architecture at {{COMMIT}}</small></div>
  <nav class="tabs" aria-label="Sections">{{NAV}}</nav>
  <nav class="sub" id="sub-system" aria-label="System design pictures">{{SYSTEM}}</nav>
  <nav class="sub" id="sub-data" aria-label="Data model areas">{{DATA}}</nav>
</header>
<main>{{VIEWS}}</main>
<script src="{{MERMAID}}"></script>
<script>
(function () {
  var ready = typeof mermaid !== 'undefined';
  if (ready) {
    mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'strict',
      flowchart: { useMaxWidth: true, htmlLabels: true }, er: { useMaxWidth: true }, sequence: { useMaxWidth: true } });
  }
  var count = 0;
  function draw(view) {
    view.querySelectorAll('.diagram').forEach(function (figure) {
      if (figure.dataset.done) return;
      figure.dataset.done = '1';
      var canvas = figure.querySelector('.canvas');
      var source = figure.querySelector('.mermaid-src').textContent;
      if (!ready) { canvas.innerHTML = '<p class="fail">The diagram library did not load, so here is the diagram as text.</p><pre class="fail"></pre>'; canvas.querySelector('pre').textContent = source; return; }
      mermaid.render('diagram-' + (++count), source).then(function (result) {
        canvas.innerHTML = result.svg;
      }).catch(function (error) {
        canvas.innerHTML = '<pre class="fail"></pre>';
        canvas.querySelector('pre').textContent = 'This diagram did not draw: ' + error.message;
      });
    });
  }
  function show() {
    var id = (location.hash || '#start').slice(1);
    var view = document.getElementById('view-' + id);
    if (!view) { id = 'start'; view = document.getElementById('view-start'); }
    document.querySelectorAll('.view').forEach(function (v) { v.hidden = v !== view; });
    var tab = id.split('-')[0];
    document.querySelectorAll('nav.tabs a').forEach(function (a) { a.classList.toggle('on', a.dataset.tab === tab); });
    document.getElementById('sub-system').classList.toggle('on', tab === 'system');
    document.getElementById('sub-data').classList.toggle('on', tab === 'data');
    document.querySelectorAll('nav.sub a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + id); });
    draw(view);
    window.scrollTo(0, 0);
  }
  document.addEventListener('click', function (event) {
    var button = event.target.closest('.zoom');
    if (!button) return;
    var big = button.parentElement.classList.toggle('big');
    button.textContent = big ? 'Fit' : 'Larger';
  });
  window.addEventListener('hashchange', show);
  show();
})();
</script>
</body>
</html>
"""

if __name__ == '__main__':
    sys.exit(main())
