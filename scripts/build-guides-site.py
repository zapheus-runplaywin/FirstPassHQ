#!/usr/bin/env python3
"""Lays out the user guides for publishing, under names that don't change.

    scripts/build-guides-site.py <out dir> [--pdfs docs/pdfs] [--web docs/guides-web]
                                 [--videos docs/videos]

The role guides in docs/pdfs/ carry their build number in the file name, so
their names change with every rebuild. The app, and the guides page on the
public site, link to them, so they are published at fixed addresses. Each
guide goes out three ways:

    <out>/guides/<edition>/user-guide-<role>.html   the page made for a phone,
                                                    which the app opens
    <out>/guides/<edition>/img/                     the screens those pages show
    <out>/guides/<edition>/user-guide-<role>.pdf    the print version
    <out>/guides/<edition>/user-guide-<role>.txt    its words as plain text, for
                                                    an AI assistant
    <out>/videos/<name>.mp4      each video tutorial in docs/videos/, which
                                 the app's Help lists (src/lib/videos.ts)
    <out>/guides/index.json      the build they describe, and what is there
    <out>/index.html             a plain list of every guide, for anyone who
                                 lands on the address itself
    <out>/connect/index.html     the page where an admin approves their AI
    <out>/connect/supabase.js    assistant for the AI connector, from web/connect
    <out>/404.html               (docs/specs/ai-connector.md, AI-9); 404.html is
                                 the same page, because each club's address is
                                 /connect/<project ref>/ and Pages has no folder
                                 for each club (any other address says "Page
                                 not found")

The "Publish guides" workflow runs this and puts <out> on GitHub Pages
(docs/pdfs/README.md, "Published guides"). Two editions are published: the
FirstPass HQ one for every club, and West Coast Thunder's own. The Warriors
edition is a pitch and is never published.

The PDFs come from docs/pdfs/ and the phone pages, their screens and the text
copies from docs/guides-web/ (made by the same builder, from the same text).

It stops, publishing nothing, when a guide is missing, isn't a PDF, there are
two of one, the guides aren't all from the same build, a phone page or text
copy is missing or from another build, or a page shows a screen that isn't
there or loads something from another site: the app links to every one of
them, so a set with a hole in it must not go out. It stops too when a video
isn't an MP4 that can play as it downloads (its index ahead of its pictures),
is too big, or is named in a way the app couldn't link to.
"""

import argparse
import html
import json
import re
import shutil
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Edition folder in docs/pdfs -> the name on the list. Keep in step with
# BRANDED_EDITIONS in src/lib/guides.ts (scripts/test-build-guides-site.py).
EDITIONS = {
    'generic': 'FirstPass HQ',
    'thunder': 'West Coast Thunder',
}

# The role in the file name -> who the guide is for. Keep in step with
# ROLE_GUIDES in src/lib/guides.ts (the same test).
ROLES = {
    'athletes': 'Athletes',
    'guardians': 'Parents and guardians',
    'coaches': 'Coaches',
    'managers': 'Managers',
    'committee': 'Committee',
    'physios': 'Physios',
    'guests': 'Guests',
    'statisticians': 'Statisticians',
    'temporary-helpers': 'Temporary helpers',
    'admins': 'Admins',
}

GUIDE_NAME = re.compile(r'-user-guide-(?P<role>[a-z-]+)-build-(?P<build>\d+)\.pdf$')


class GuidesError(Exception):
    """Why the guides can't be published as they stand."""


def find_guides(pdfs: Path) -> tuple[int, dict[str, dict[str, Path]]]:
    """The build number and, for each edition, the PDF of each role."""
    problems: list[str] = []
    builds: set[int] = set()
    found: dict[str, dict[str, Path]] = {}
    for edition in EDITIONS:
        folder = pdfs / edition / 'user-guides'
        found[edition] = {}
        if not folder.is_dir():
            problems.append(f'{folder} is missing')
            continue
        for pdf in sorted(folder.glob('*.pdf')):
            match = GUIDE_NAME.search(pdf.name)
            if not match:
                problems.append(f'{pdf.name} in {edition} is not named like a role guide')
                continue
            role = match['role']
            if role not in ROLES:
                problems.append(f'{pdf.name} in {edition} is for a role this script does not know')
                continue
            if role in found[edition]:
                problems.append(f'{edition} has two guides for {role}')
                continue
            with pdf.open('rb') as handle:
                if handle.read(5) != b'%PDF-':
                    problems.append(f'{pdf.name} in {edition} is not a PDF')
                    continue
            found[edition][role] = pdf
            builds.add(int(match['build']))
        for role in ROLES:
            if role not in found[edition]:
                problems.append(f'{edition} has no guide for {role}')
    if len(builds) > 1:
        problems.append('the guides are from different builds: ' + ', '.join(map(str, sorted(builds))))
    if problems:
        raise GuidesError('; '.join(problems))
    return builds.pop(), found


def published_name(role: str, kind: str = 'pdf') -> str:
    return f'user-guide-{role}.{kind}'


PAGE_BUILD = re.compile(r'<meta name="guide-build" content="(\d+)">')
PAGE_IMAGE = re.compile(r'(?:src|href)="(img/[^"]+)"')
ELSEWHERE = re.compile(r'(?:src|srcset)="(?:https?:)?//|@import|<link[^>]+rel="stylesheet"|url\((?!["\']?data:)', re.I)


def find_web(web: Path, build: int) -> dict[str, dict[str, list[Path]]]:
    """For each edition, the phone pages, text copies and screens to publish."""
    problems: list[str] = []
    found: dict[str, dict[str, list[Path]]] = {}
    for edition in EDITIONS:
        folder = web / edition
        files: list[Path] = []
        images: set[str] = set()
        if not folder.is_dir():
            problems.append(f'{folder} is missing')
            continue
        for role in ROLES:
            page = folder / published_name(role, 'html')
            text = folder / published_name(role, 'txt')
            if not page.is_file():
                problems.append(f'{edition} has no phone page for {role}')
            else:
                content = page.read_text(encoding='utf-8')
                made = PAGE_BUILD.search(content)
                if not made or int(made[1]) != build:
                    problems.append(
                        f'the {edition} phone page for {role} is from build {made[1] if made else "?"}, not {build}')
                if 'name="viewport"' not in content:
                    problems.append(f'the {edition} phone page for {role} is not set up for a phone')
                if ELSEWHERE.search(content):
                    problems.append(f'the {edition} phone page for {role} loads something from another site')
                for kind in ('pdf', 'txt'):
                    if f'href="{published_name(role, kind)}"' not in content:
                        problems.append(f'the {edition} phone page for {role} has no link to its {kind}')
                images.update(PAGE_IMAGE.findall(content))
                files.append(page)
            if not text.is_file() or not text.read_text(encoding='utf-8').startswith('# '):
                problems.append(f'{edition} has no text copy for {role}')
            elif f'Build {build} ' not in text.read_text(encoding='utf-8')[:600]:
                problems.append(f'the {edition} text copy for {role} is not from build {build}')
            else:
                files.append(text)
        for image in sorted(images):
            if '..' in image or not (folder / image).is_file():
                problems.append(f'a {edition} phone page shows {image}, which is missing')
            else:
                files.append(folder / image)
        found[edition] = {'files': files}
    if problems:
        raise GuidesError('; '.join(problems))
    return found


VIDEO_NAME = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*\.mp4$')
# GitHub refuses files over 100 MB, and a phone on mobile data shouldn't wait
# for one this big anyway.
VIDEO_MAX_BYTES = 50 * 1024 * 1024


def mp4_boxes(path: Path) -> list[str]:
    """The names of an MP4's top-level boxes, in order: ftyp, moov, mdat..."""
    boxes: list[str] = []
    size_left = path.stat().st_size
    with path.open('rb') as handle:
        position = 0
        while position + 8 <= size_left:
            handle.seek(position)
            head = handle.read(8)
            size, kind = struct.unpack('>I4s', head)
            if size == 1:
                size = struct.unpack('>Q', handle.read(8))[0]
            elif size == 0:
                size = size_left - position
            if size < 8:
                break
            boxes.append(kind.decode('latin-1'))
            position += size
    return boxes


def _child_boxes(data: bytes) -> dict[str, list[bytes]]:
    """An MP4 box's children, by name, each without its 8-byte header."""
    children: dict[str, list[bytes]] = {}
    position = 0
    while position + 8 <= len(data):
        size, kind = struct.unpack('>I4s', data[position:position + 8])
        head = 8
        if size == 1:
            size = struct.unpack('>Q', data[position + 8:position + 16])[0]
            head = 16
        elif size == 0:
            size = len(data) - position
        if size < head:
            break
        children.setdefault(kind.decode('latin-1'), []).append(data[position + head:position + size])
        position += size
    return children


def mp4_sound_bytes(path: Path) -> float:
    """How many bytes the video's sound track spends on each audio frame, on average: 0 with no
    sound track. A voiceover is well over 100; the silent track the first videos had is under 15,
    because silence compresses to almost nothing."""
    moov = None
    size_left = path.stat().st_size
    with path.open('rb') as handle:
        position = 0
        while position + 8 <= size_left:
            handle.seek(position)
            size, kind = struct.unpack('>I4s', handle.read(8))
            head = 8
            if size == 1:
                size = struct.unpack('>Q', handle.read(8))[0]
                head = 16
            elif size == 0:
                size = size_left - position
            if size < head:
                break
            if kind == b'moov':
                handle.seek(position + head)
                moov = handle.read(size - head)
                break
            position += size
    if moov is None:
        return 0
    for trak in _child_boxes(moov).get('trak', []):
        mdia = _child_boxes(trak).get('mdia', [b''])[0]
        parts = _child_boxes(mdia)
        hdlr = parts.get('hdlr', [b''])[0]
        if hdlr[8:12] != b'soun':
            continue
        stbl = _child_boxes(_child_boxes(parts.get('minf', [b''])[0]).get('stbl', [b''])[0])
        stsz = stbl.get('stsz', [b''])[0]
        if len(stsz) < 12:
            return 0
        same, count = struct.unpack('>II', stsz[4:12])
        if count == 0:
            return 0
        if same:
            return float(same)
        sizes = struct.unpack(f'>{count}I', stsz[12:12 + 4 * count])
        return sum(sizes) / count
    return 0


def find_videos(videos: Path) -> list[Path]:
    """The video tutorials to publish: every MP4 in docs/videos."""
    if not videos.is_dir():
        return []
    problems: list[str] = []
    found: list[Path] = []
    for video in sorted(videos.iterdir()):
        if video.name.startswith('.') or video.name.lower() == 'readme.md':
            continue
        if not VIDEO_NAME.match(video.name):
            problems.append(f'{video.name} in {videos.name} is not named like a video tutorial (lower-case-words.mp4)')
            continue
        if video.stat().st_size > VIDEO_MAX_BYTES:
            problems.append(f'{video.name} is over {VIDEO_MAX_BYTES // (1024 * 1024)} MB')
            continue
        boxes = mp4_boxes(video)
        if not boxes or boxes[0] != 'ftyp' or 'moov' not in boxes or 'mdat' not in boxes:
            problems.append(f'{video.name} is not an MP4')
            continue
        if boxes.index('moov') > boxes.index('mdat'):
            problems.append(
                f'{video.name} would only play once it has all downloaded: '
                'make it again with ffmpeg -movflags +faststart')
            continue
        found.append(video)
    if problems:
        raise GuidesError('; '.join(problems))
    return found


def index_page(build: int, videos: list[str] | None = None) -> str:
    sections = []
    for edition, name in EDITIONS.items():
        links = '\n'.join(
            f'<li><a href="guides/{edition}/{published_name(role, "html")}">{html.escape(readers)}</a>'
            f' <span class="small">(<a href="guides/{edition}/{published_name(role)}">PDF to print</a>,'
            f' <a href="guides/{edition}/{published_name(role, "txt")}">AI-ready version</a>)</span></li>'
            for role, readers in ROLES.items()
        )
        sections.append(f'<h2>{html.escape(name)}</h2>\n<ul>\n{links}\n</ul>')
    if videos:
        links = '\n'.join(f'<li><a href="videos/{html.escape(name)}">{html.escape(name)}</a></li>' for name in videos)
        sections.append(f'<h2>Video tutorials</h2>\n<ul>\n{links}\n</ul>')
    body = '\n'.join(sections)
    return f"""<!doctype html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="description" content="User guides for the FirstPass HQ app, one for each role.">
<title>FirstPass HQ user guides</title>
<style>
:root {{ color-scheme: light dark; }}
body {{ margin: 0 auto; max-width: 720px; padding: 24px 16px 48px; font: 16px/24px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }}
h1 {{ font-size: 32px; line-height: 38px; }}
h2 {{ font-size: 22px; line-height: 28px; margin-top: 32px; }}
li {{ margin-bottom: 10px; }}
.small {{ font-size: 14px; opacity: 0.75; }}
</style>
</head>
<body>
<h1>FirstPass HQ user guides</h1>
<p>FirstPass HQ is a club administration app for netball clubs. There is one guide for each role: a page made for reading on a phone, a PDF to print, and an AI-ready version, its words as plain text, which you can give to an AI assistant to ask how to do something. Someone with more than one role reads each of their roles' guides.</p>
{body}
<p class="small">These guides describe the app at build {build}. Every person in them is made up.</p>
<p class="small"><a href="https://firstpass-hq.expo.app/support">Support</a> · <a href="https://firstpass-hq.expo.app/privacy">Privacy policy</a></p>
</body>
</html>
"""


CONNECT_FILES = ('index.html', 'supabase.js')


def find_connect(connect: Path) -> Path:
    """The AI connector's approval page and the sign-in script it loads."""
    problems = [f'the approval page has no {name}' for name in CONNECT_FILES if not (connect / name).is_file()]
    if not problems:
        page = (connect / 'index.html').read_text(encoding='utf-8')
        if ELSEWHERE.search(page):
            problems.append('the approval page loads something from another site')
        if 'src="/FirstPassHQ/connect/supabase.js"' not in page:
            problems.append('the approval page does not load its sign-in script from beside it')
    if problems:
        raise GuidesError('; '.join(problems))
    return connect


def build_site(pdfs: Path, out: Path, web: Path | None = None, videos: Path | None = None,
               connect: Path | None = None) -> int:
    """Writes the site into `out` (emptied first) and returns the build number."""
    build, found = find_guides(pdfs)
    approval = find_connect(connect if connect is not None else ROOT / 'web' / 'connect')
    pages = find_web(web if web is not None else ROOT / 'docs' / 'guides-web', build)
    films = find_videos(videos if videos is not None else ROOT / 'docs' / 'videos')
    if out.exists():
        shutil.rmtree(out)
    for edition, guides in found.items():
        folder = out / 'guides' / edition
        folder.mkdir(parents=True)
        for role, pdf in guides.items():
            shutil.copyfile(pdf, folder / published_name(role))
        source = (web if web is not None else ROOT / 'docs' / 'guides-web') / edition
        for file in pages[edition]['files']:
            target = folder / file.relative_to(source)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(file, target)
    if films:
        (out / 'videos').mkdir()
        for video in films:
            shutil.copyfile(video, out / 'videos' / video.name)
    index = {
        'build': build,
        'editions': {edition: sorted(guides) for edition, guides in found.items()},
        'videos': [video.name for video in films],
    }
    (out / 'guides' / 'index.json').write_text(json.dumps(index, indent=2) + '\n')
    (out / 'index.html').write_text(index_page(build, [video.name for video in films]))
    (out / 'connect').mkdir()
    for name in CONNECT_FILES:
        shutil.copyfile(approval / name, out / 'connect' / name)
    shutil.copyfile(approval / 'index.html', out / '404.html')
    return build


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('out', type=Path, help='the folder to write the site into (emptied first)')
    parser.add_argument('--pdfs', type=Path, default=ROOT / 'docs' / 'pdfs',
                        help='the folder holding <edition>/user-guides/ (default: docs/pdfs)')
    parser.add_argument('--web', type=Path, default=ROOT / 'docs' / 'guides-web',
                        help='the folder holding <edition>/ phone pages and text copies (default: docs/guides-web)')
    parser.add_argument('--videos', type=Path, default=ROOT / 'docs' / 'videos',
                        help='the folder holding the video tutorials (default: docs/videos)')
    parser.add_argument('--connect', type=Path, default=ROOT / 'web' / 'connect',
                        help='the folder holding the AI connector approval page (default: web/connect)')
    args = parser.parse_args(argv)
    try:
        build = build_site(args.pdfs, args.out, args.web, args.videos, args.connect)
    except GuidesError as error:
        print(f'Not publishing the guides: {error}.', file=sys.stderr)
        return 1
    count = len(EDITIONS) * len(ROLES)
    videos = len(json.loads((args.out / 'guides' / 'index.json').read_text())['videos'])
    print(f'Laid out {count} guides from build {build} in {args.out}, each as a phone page, a PDF and text,'
          f' and {videos} video tutorial{"" if videos == 1 else "s"}.')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
