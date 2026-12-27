#!/usr/bin/env python3
"""Checks the guides are published whole, under the names the app links to.

scripts/build-guides-site.py lays out the role guides from docs/pdfs/ and
their phone pages and text copies from docs/guides-web/ for the "Publish
guides" workflow. This checks:

- the real docs/pdfs and docs/guides-web lay out: every role, from one build, as a phone page, a PDF and text, each
  file the same bytes as its source, with every screen a page shows;
- the phone pages are made for a phone: a viewport, text that follows the
  reader's own size, nothing wider than the screen by design, nothing loaded
  from another site, a link to the print version and to the text;
- a set with a hole in it is refused (a missing role, two of one, an unknown
  role, a file that isn't a PDF, mixed builds, no guides at all, a phone
  page or text copy that is missing or from another build, a page showing a
  screen that isn't there or loading something from elsewhere);
- there is one set of guides, in FirstPass HQ's own look, and no real club is
  named in it (Matt, 24 December 2026); the addresses West Coast Thunder's own
  guides had until then still open it, for apps that haven't been updated;
- the roles match the app's links (src/lib/guides.ts), so a guide the app
  offers is always one that is published;
- the workflow runs when new PDFs merge to main and by hand, may publish to
  Pages and nothing more, and stops when Pages isn't switched on;
- the video tutorials in docs/videos/ are published beside the guides,
  each the same bytes, and match the app's list (src/lib/videos.ts) both
  ways; a video that isn't an MP4, would only play once fully downloaded,
  is too big or is badly named is refused; every video speaks its
  captions (a voiceover, not a silent sound track).

Run by the "Tests" workflow."""

import importlib.util
import json
import re
import struct
import sys
import tempfile
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('build_guides_site', ROOT / 'scripts' / 'build-guides-site.py')
site = importlib.util.module_from_spec(spec)
spec.loader.exec_module(site)

failures = []


def check(name, ok):
    print(('PASS' if ok else 'FAIL') + ': ' + name)
    if not ok:
        failures.append(name)


def fake_pdfs(folder: Path, build=850, roles=None, prefix='Sample'):
    """A docs/pdfs look-alike with a tiny PDF for each role."""
    guides = folder / 'user-guides'
    guides.mkdir(parents=True, exist_ok=True)
    for role in roles if roles is not None else site.ROLES:
        (guides / f'{prefix}-user-guide-{role}-build-{build}.pdf').write_bytes(b'%PDF-1.7 ' + role.encode())
    return folder


def fake_web(folder: Path, build=850, roles=None):
    """A docs/guides-web look-alike: a small phone page and text copy for each role."""
    (folder / 'img').mkdir(parents=True, exist_ok=True)
    (folder / 'img' / 'today.webp').write_bytes(b'RIFF')
    for role in roles if roles is not None else site.ROLES:
        (folder / f'user-guide-{role}.html').write_text(
            f'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">'
            f'<meta name="guide-build" content="{build}"><img src="img/today.webp">'
            f'<a href="user-guide-{role}.pdf">Print</a><a href="user-guide-{role}.txt">Text</a>')
        (folder / f'user-guide-{role}.txt').write_text(f'# Guide for {role}\n\nBuild {build} · App\n')
    return folder


def fake_mp4(path: Path, boxes=('ftyp', 'moov', 'mdat')) -> Path:
    """A tiny MP4 look-alike: just the top-level boxes, in the order given."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b''.join(struct.pack('>I4s', 16, kind.encode()) + b'\0' * 8 for kind in boxes))
    return path


def box(kind: str, body: bytes) -> bytes:
    return struct.pack('>I4s', 8 + len(body), kind.encode()) + body


def mp4_with_sound(path: Path, frame_sizes: list[int]) -> Path:
    """A tiny MP4 look-alike whose moov holds one sound track with these audio frame sizes."""
    hdlr = box('hdlr', b'\0' * 8 + b'soun' + b'\0' * 12)
    stsz = box('stsz', b'\0' * 4 + struct.pack('>II', 0, len(frame_sizes))
               + b''.join(struct.pack('>I', n) for n in frame_sizes))
    trak = box('trak', box('mdia', hdlr + box('minf', box('stbl', stsz))))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(box('ftyp', b'isom' + b'\0' * 4) + box('moov', trak) + box('mdat', b'\0' * 8))
    return path


def videos_refused(videos: Path, *words: str) -> bool:
    try:
        site.find_videos(videos)
    except site.GuidesError as error:
        return all(word in str(error) for word in words)
    return False


def refused(pdfs: Path, *words: str) -> bool:
    try:
        site.find_guides(pdfs)
    except site.GuidesError as error:
        return all(word in str(error) for word in words)
    return False


def web_refused(web: Path, *words: str, build=850) -> bool:
    try:
        site.find_web(web, build)
    except site.GuidesError as error:
        return all(word in str(error) for word in words)
    return False


with tempfile.TemporaryDirectory() as tmp:
    tmp = Path(tmp)

    # The real PDFs.
    out = tmp / 'real'
    build = site.build_site(ROOT / 'docs' / 'pdfs', out)
    published = sorted(str(p.relative_to(out)) for p in out.rglob('*') if p.is_file())
    real_videos = sorted(p.name for p in (ROOT / 'docs' / 'videos').glob('*.mp4'))
    expected = sorted(
        ['index.html', 'guides/index.json', '404.html', 'connect/index.html', 'connect/supabase.js']
        + [f'guides/{folder}/user-guide-{role}.{kind}'
           for folder in ('generic', 'thunder') for role in site.ROLES for kind in ('html', 'pdf', 'txt')]
        + [f'videos/{name}' for name in real_videos])
    screens = [p for p in published if '/img/' in p]
    check('docs/pdfs and docs/guides-web lay out as every role three ways, at the new and old addresses, an index, the screens and nothing else',
          sorted(p for p in published if '/img/' not in p) == expected
          and all(re.fullmatch(r'guides/(generic|thunder)/img/[\w.-]+\.(webp|png|svg)', p) for p in screens))
    check('ten guides are published, each at its address and the old one', len([p for p in published if p.endswith('.pdf')]) == 20)
    check('each has a phone page and a text copy',
          len([p for p in published if p.endswith('.html') and '/' in p and not p.startswith('connect/')]) == 20
          and len([p for p in published if p.endswith('.txt')]) == 20)

    # The AI connector's approval page (docs/specs/ai-connector.md, AI-9).
    connect = ROOT / 'web' / 'connect'
    approval = (connect / 'index.html').read_bytes()
    check('the approval page is published as itself and as 404.html, for every club\'s /connect/<ref>/',
          (out / 'connect' / 'index.html').read_bytes() == approval and (out / '404.html').read_bytes() == approval
          and (out / 'connect' / 'supabase.js').read_bytes() == (connect / 'supabase.js').read_bytes())
    approval_text = approval.decode()
    check('the approval page reads the club from the address, and says "Page not found" anywhere else',
          r'^\/FirstPassHQ\/connect\/([a-z0-9]{20})\/?$' in approval_text and 'Page not found' in approval_text)
    check('the approval page asks the club for its address, approves or denies, and never holds a key itself',
          "'/connect-config'" in approval_text and 'approveAuthorization(' in approval_text
          and 'denyAuthorization(' in approval_text and 'service_role' not in approval_text
          and not re.search(r'eyJ[\w-]{10,}', approval_text))
    check('the approval page only accepts the club address it was opened for',
          "'https://' + ref + '.supabase.co'" in approval_text)
    lock = json.loads((ROOT / 'package-lock.json').read_text())
    version = lock['packages']['node_modules/@supabase/supabase-js']['version']
    check(f'the approval page\'s sign-in script is @supabase/supabase-js {version}, the version the app uses',
          f'"{version}"'.encode() in (connect / 'supabase.js').read_bytes()[:400000]
          or f'`{version}`'.encode() in (connect / 'supabase.js').read_bytes())
    for problem, change in (
        ('has no supabase.js', lambda folder: (folder / 'supabase.js').unlink()),
        ('loads something from another site',
         lambda folder: (folder / 'index.html').write_text(
             (folder / 'index.html').read_text().replace(
                 '<script src="/FirstPassHQ/connect/supabase.js">',
                 '<script src="https://cdn.example/supabase.js">'))),
    ):
        broken = tmp / ('connect-' + problem.split()[0])
        broken.mkdir()
        for name in site.CONNECT_FILES:
            (broken / name).write_bytes((connect / name).read_bytes())
        change(broken)
        try:
            site.find_connect(broken)
            ok = False
        except site.GuidesError as error:
            ok = problem in str(error)
        check(f'refuses an approval page that {problem}', ok)

    # The video tutorials.
    check('every video tutorial is published, the same bytes as in docs/videos',
          len(real_videos) > 0
          and all((out / 'videos' / name).read_bytes() == (ROOT / 'docs' / 'videos' / name).read_bytes()
                  for name in real_videos))
    check('the index lists the videos',
          json.loads((out / 'guides' / 'index.json').read_text())['videos'] == real_videos
          and all(f'href="videos/{name}"' in (out / 'index.html').read_text() for name in real_videos))
    check('every real video plays as it downloads (its index ahead of its pictures)',
          all(site.mp4_boxes(ROOT / 'docs' / 'videos' / name).index('moov')
              < site.mp4_boxes(ROOT / 'docs' / 'videos' / name).index('mdat') for name in real_videos))
    # Every video speaks its captions (Matt, 7 December 2026): its sound track is a voiceover,
    # not the silent track the first videos had, which spends about 6 bytes an audio frame.
    check('every real video has a spoken voiceover, not a silent sound track (Matt, 7 December 2026)',
          all(site.mp4_sound_bytes(ROOT / 'docs' / 'videos' / name) > 50 for name in real_videos))
    check('reads a silent sound track as silent, and a spoken one as spoken',
          site.mp4_sound_bytes(mp4_with_sound(tmp / 'sound' / 'silent.mp4', [6] * 40)) == 6
          and site.mp4_sound_bytes(mp4_with_sound(tmp / 'sound' / 'spoken.mp4', [180, 220] * 20)) == 200)
    check('a video with no sound track has no voiceover',
          site.mp4_sound_bytes(fake_mp4(tmp / 'sound' / 'none.mp4')) == 0)
    good = tmp / 'videos-good'
    fake_mp4(good / 'how-to-do-it.mp4')
    check('a whole sample video is accepted', [v.name for v in site.find_videos(good)] == ['how-to-do-it.mp4'])
    check('no videos folder publishes no videos', site.find_videos(tmp / 'no-videos') == [])
    slow = tmp / 'videos-slow'
    fake_mp4(slow / 'slow.mp4', boxes=('ftyp', 'mdat', 'moov'))
    check('refuses a video that would only play once fully downloaded', videos_refused(slow, 'slow.mp4', 'faststart'))
    not_mp4 = tmp / 'videos-not-mp4'
    not_mp4.mkdir()
    (not_mp4 / 'page.mp4').write_text('<html>Not found</html>')
    check('refuses a video that is not an MP4', videos_refused(not_mp4, 'page.mp4 is not an MP4'))
    badly_named = tmp / 'videos-badly-named'
    fake_mp4(badly_named / 'Injury Video.mp4')
    check('refuses a video named in a way the app could not link to', videos_refused(badly_named, 'Injury Video.mp4', 'not named'))
    big = tmp / 'videos-big'
    fake_mp4(big / 'big.mp4')
    with (big / 'big.mp4').open('r+b') as handle:
        handle.truncate(site.VIDEO_MAX_BYTES + 1)
    check('refuses a video too big to publish', videos_refused(big, 'big.mp4 is over 50 MB'))

    # The phone pages themselves.
    phone_ok = {'viewport': True, 'own size': True, 'nothing wider': True, 'self-contained': True,
                'screens': True, 'print and text': True, 'ai ready': True, 'one tap': True, 'wraps': True, 'build': True, 'no page furniture': True, 'small': True}
    wrapped = 0
    for folder in ('generic', 'thunder'):
        for role in site.ROLES:
            content = (out / 'guides' / folder / f'user-guide-{role}.html').read_text()
            style = re.search(r'<style>(.*?)</style>', content, re.S)[1]
            phone_ok['viewport'] &= '<meta name="viewport" content="width=device-width, initial-scale=1">' in content
            # Text sizes follow the reader's own setting: rem, never a fixed pixel or point size,
            # and the body text is at least the phone's default size.
            phone_ok['own size'] &= (not re.search(r'font(?:-size)?:[^;]*\d(px|pt|mm)\b', style)
                                     and re.search(r'body \{[^}]*font: 1\.0625rem/1\.6 ', style) is not None
                                     and 'user-scalable' not in content and 'maximum-scale' not in content)
            phone_ok['nothing wider'] &= ('.shot img { display: block; width: 100%; height: auto; }' in style
                                          and 'overflow-wrap: break-word' in style
                                          and '@media (max-width: 719px)' in style and '.table td { display: block;' in style)
            phone_ok['self-contained'] &= not site.ELSEWHERE.search(content) and 'referrer" content="no-referrer"' in content
            shown = set(site.PAGE_IMAGE.findall(content))
            phone_ok['screens'] &= bool(shown) and all((out / 'guides' / folder / image).is_file() for image in shown)
            phone_ok['print and text'] &= (f'href="user-guide-{role}.pdf"' in content and f'href="user-guide-{role}.txt"' in content)
            # The text copy is called the AI-ready version (Matt, 1 December 2026), on the page and in itself.
            phone_ok['ai ready'] &= (f'<a class="pdf" href="user-guide-{role}.txt">AI-ready version</a>' in content
                                     and 'This is the AI-ready version of the FirstPass HQ user guide' in
                                     (out / 'guides' / folder / f'user-guide-{role}.txt').read_text()[:400])
            # A text file is hard to copy from a phone's browser (Matt, 1 December 2026), so the page
            # copies the AI-ready version in one tap, or shares it as a file, from its own address.
            script = content.split('<script>')[1]
            phone_ok['one tap'] &= (f'<section class="ai" id="ai" data-text="user-guide-{role}.txt">' in content
                                    and '<button type="button" id="ai-copy">Copy the guide</button>' in content
                                    and '<button type="button" class="other" id="ai-share" hidden>Share the guide</button>' in content
                                    and '<p id="ai-said" role="status"></p>' in content
                                    and '<a href="#ai">ask an AI assistant</a>' in content
                                    and "ai.getAttribute('data-text')" in script and 'fetch(file)' in script
                                    and 'clip.writeText(text)' in script and 'navigator.share(what)' in script
                                    and 'if (navigator.share) {' in script)
            # A screen on its own sits beside the words it follows, which wrap around it.
            phone_ok['wraps'] &= ('.beside { float: right; clear: right; width: min(42%, 190px);' in style
                                  and 'class="shots one"' not in content.split('<main>')[1].replace('<div class="shots one"><figure class="shot wide">', ''))
            wrapped += content.count('<div class="beside">')
            phone_ok['build'] &= f'<meta name="guide-build" content="{build}">' in content and f'Build {build} ' in content
            phone_ok['no page furniture'] &= 'user-guide/' not in content.replace(f'user-guide-{role}', '') and '@@' not in content
            text = (out / 'guides' / folder / f'user-guide-{role}.txt').read_text()
            phone_ok['small'] &= (len(text) < 600_000 and '<img' not in text and '](' not in text
                                  and '[Screen: ' in text and text.startswith('# ') and 'made up' in text[:900])
    check('every phone page is sized to the phone', phone_ok['viewport'])
    check('every phone page uses the reader\'s own text size and never blocks zoom', phone_ok['own size'])
    check('screens and tables never run wider than the phone', phone_ok['nothing wider'])
    check('every phone page loads nothing from another site', phone_ok['self-contained'])
    check('every screen a phone page shows is published with it', phone_ok['screens'])
    check('every phone page links its print version and its text', phone_ok['print and text'])
    check('the text copy is called the AI-ready version, on the page and in itself', phone_ok['ai ready'])
    check('every phone page copies or shares its AI-ready version in one tap', phone_ok['one tap'])
    check('text wraps beside a screen on its own, on every phone page', phone_ok['wraps'] and wrapped > 200)
    check('every phone page says the build of the PDFs', phone_ok['build'])
    check('no phone page has left-over image paths or markers', phone_ok['no page furniture'])
    check('every text copy is plain text, with captions for the screens', phone_ok['small'])
    used = set()
    for folder in ('generic', 'thunder'):
        for role in site.ROLES:
            used |= {f'guides/{folder}/{image}' for image in site.PAGE_IMAGE.findall(
                (out / 'guides' / folder / f'user-guide-{role}.html').read_text())}
    check('only the screens the pages show are published', set(screens) == used)
    index = json.loads((out / 'guides' / 'index.json').read_text())
    check('index.json gives the build in the file names', index['build'] == build and build > 0)
    check('index.json lists every role, in one set',
          index['folder'] == 'generic' and index['guides'] == sorted(site.ROLES))
    same = True
    for folder in ('generic', 'thunder'):
        for source in (ROOT / 'docs' / 'pdfs' / 'user-guides').glob('*.pdf'):
            role = site.GUIDE_NAME.search(source.name)['role']
            copy = out / 'guides' / folder / f'user-guide-{role}.pdf'
            same = same and copy.stat().st_size == source.stat().st_size and copy.read_bytes()[:1024] == source.read_bytes()[:1024]
    check('each published guide is its source, unchanged', same)
    # One set for every club, in FirstPass HQ's own look (Matt, 24 December 2026: "Just have one set
    # for both").
    check('no guide names a real club (Matt, 24 December 2026)',
          not any(club in (out / 'guides' / 'generic' / f'user-guide-{role}.{kind}').read_text()
                  for club in ('Thunder', 'THUNDER', 'Warriors') for role in site.ROLES for kind in ('html', 'txt')))
    # sample-reports/ is the app's own reports (DOC-13), checked by scripts/test-sample-reports.py.
    check('the brochure, the manual and every guide are there once, in one set',
          sorted(p.name for p in (ROOT / 'docs' / 'pdfs').iterdir()) == sorted(
              ['README.md', 'sample-reports', 'user-guides'] + [f'FirstPass-HQ-{name}-build-{build}.pdf'
                                              for name in ('brochure', 'brochure-print', 'product-manual')]))
    # An app that hasn't been updated, a saved link and the public site still use guides/thunder/.
    def files_in(folder):
        base = out / 'guides' / folder
        return {str(p.relative_to(base)): p for p in base.rglob('*') if p.is_file()}
    new, old = files_in('generic'), files_in('thunder')
    check('the old West Coast Thunder addresses open the same guides, for apps not yet updated',
          'thunder' in site.OLD_FOLDERS and new.keys() == old.keys()
          and all(new[name].read_bytes() == old[name].read_bytes() for name in new))
    page = (out / 'index.html').read_text()
    links = re.findall(r'href="(guides/[^"]+)"', page)
    check('the list links every published guide once, each way',
          sorted(links) == sorted(p for p in published if p.startswith('guides/generic/') and '/img/' not in p ))
    check('the list says which build the guides describe', f'build {build}.' in page)
    check('the list runs no scripts and loads nothing from elsewhere',
          '<script' not in page and 'src=' not in page and '@import' not in page)

    same = True
    for folder in ('generic', 'thunder'):
        for source in (ROOT / 'docs' / 'guides-web').glob('user-guide-*.*'):
            same = same and (out / 'guides' / folder / source.name).read_bytes() == source.read_bytes()
    check('each published phone page and text copy is its source, unchanged', same)

    # Laying out again replaces what was there.
    (out / 'guides' / 'generic' / 'left-over.pdf').write_bytes(b'%PDF-old')
    site.build_site(ROOT / 'docs' / 'pdfs', out)
    check('laying out again clears what was there before',
          not (out / 'guides' / 'generic' / 'left-over.pdf').exists())

    # Sets that must not go out.
    whole = fake_pdfs(tmp / 'whole')
    check('a whole sample set is accepted', site.find_guides(whole)[0] == 850)

    missing = fake_pdfs(tmp / 'missing')
    next((missing / 'user-guides').glob('*-coaches-*')).unlink()
    check('refuses a set with a role missing', refused(missing, 'there is no guide for coaches'))

    twice = fake_pdfs(tmp / 'twice')
    (twice / 'user-guides' / 'Other-user-guide-athletes-build-850.pdf').write_bytes(b'%PDF-1.7')
    check('refuses two guides for one role', refused(twice, 'there are two guides for athletes'))

    unknown = fake_pdfs(tmp / 'unknown', roles=[*site.ROLES, 'umpires'])
    check('refuses a role it does not know', refused(unknown, 'umpires', 'does not know'))

    not_pdf = fake_pdfs(tmp / 'not-pdf')
    next((not_pdf / 'user-guides').glob('*-admins-*')).write_text('<html>Not found</html>')
    check('refuses a file that is not a PDF', refused(not_pdf, 'is not a PDF', 'there is no guide for admins'))

    mixed = fake_pdfs(tmp / 'mixed', roles=[role for role in site.ROLES if role != 'admins'])
    fake_pdfs(mixed, build=851, roles=['admins'])
    check('refuses guides from different builds', refused(mixed, 'different builds: 850, 851'))

    check('refuses a folder with no guides', refused(tmp / 'nowhere', 'is missing'))

    stray = fake_pdfs(tmp / 'stray')
    (stray / 'user-guides' / 'notes.pdf').write_bytes(b'%PDF-1.7')
    check('refuses a PDF that is not named like a role guide', refused(stray, 'notes.pdf'))

    # Phone pages and text copies that must not go out.
    web = fake_web(tmp / 'web')
    check('a whole sample set of phone pages is accepted', len(site.find_web(web, 850)) == 21)

    no_page = fake_web(tmp / 'no-page')
    (no_page / 'user-guide-coaches.html').unlink()
    check('refuses a set with a phone page missing', web_refused(no_page, 'there is no phone page for coaches'))

    no_text = fake_web(tmp / 'no-text')
    (no_text / 'user-guide-admins.txt').unlink()
    check('refuses a set with a text copy missing', web_refused(no_text, 'there is no text copy for admins'))

    old_page = fake_web(tmp / 'old-page', build=849)
    check('refuses phone pages from another build than the PDFs',
          web_refused(old_page, 'phone page for athletes is from build 849, not 850', 'text copy for athletes is not from build 850'))

    no_screen = fake_web(tmp / 'no-screen')
    (no_screen / 'img' / 'today.webp').unlink()
    check('refuses a page that shows a screen that is not there', web_refused(no_screen, 'img/today.webp, which is missing'))

    tracker = fake_web(tmp / 'tracker')
    with (tracker / 'user-guide-guests.html').open('a') as handle:
        handle.write('<script src="https://example.com/t.js"></script>')
    check('refuses a page that loads something from another site', web_refused(tracker, 'guests loads something from another site'))

    desktop = fake_web(tmp / 'desktop')
    page_file = desktop / 'user-guide-physios.html'
    page_file.write_text(page_file.read_text().replace('name="viewport"', 'name="x"'))
    check('refuses a page not set up for a phone', web_refused(desktop, 'physios is not set up for a phone'))

    check('refuses a folder with no phone pages', web_refused(tmp / 'nowhere', 'is missing'))

    # The command itself: a refused set publishes nothing and exits 1.
    target = tmp / 'refused-out'
    check('the command exits 1 on a refused set',
          site.main([str(target), '--pdfs', str(missing), '--web', str(web)]) == 1)
    check('and writes nothing', not target.exists())
    check('the command exits 1 when only the phone pages are short',
          site.main([str(target), '--pdfs', str(whole), '--web', str(no_page)]) == 1 and not target.exists())
    check('the command exits 0 on a whole set',
          site.main([str(tmp / 'ok-out'), '--pdfs', str(whole), '--web', str(web)]) == 0)

# The app's links (src/lib/guides.ts) and this script name the same guides.
app = (ROOT / 'src' / 'lib' / 'guides.ts').read_text()
app_files = re.findall(r"file: '([a-z-]+)'", app)
check('the app links the roles this script publishes', sorted(app_files) == sorted(site.ROLES))
check('the app builds addresses as guides/generic/user-guide-<role>.<html, pdf or txt>, whatever the club',
      "`${GUIDES_URL}/user-guide-${file}.${kind}`" in app
      and "export type GuideKind = 'html' | 'pdf' | 'txt';" in app
      and re.search(r"GUIDES_URL =\s*'https://[a-z0-9.-]+/FirstPassHQ/guides/generic'", app) is not None
      and [site.published_name('athletes', kind) for kind in ('html', 'pdf', 'txt')]
      == ['user-guide-athletes.html', 'user-guide-athletes.pdf', 'user-guide-athletes.txt'])
check('the app opens the phone page unless another kind is asked for', "kind: GuideKind = 'html'" in app)

# The app's video list (src/lib/videos.ts) and docs/videos name the same videos.
videos_app = (ROOT / 'src' / 'lib' / 'videos.ts').read_text()
listed = re.findall(r"file: '([a-z0-9-]+)'", videos_app)
on_disk = sorted(p.stem for p in (ROOT / 'docs' / 'videos').glob('*.mp4'))
check('the app lists every video in docs/videos, and only those', sorted(listed) == on_disk and len(set(listed)) == len(listed))
check('the app links videos as videos/<name>.mp4 beside the guides',
      '`${VIDEOS_URL}/${video.file}.mp4`' in videos_app
      and re.search(r"VIDEOS_URL =\s*'https://[a-z0-9.-]+/FirstPassHQ/videos'", videos_app) is not None)

# The workflow.
text = (ROOT / '.github' / 'workflows' / 'publish-guides.yml').read_text()
workflow = yaml.safe_load(text)
on = workflow.get('on', workflow.get(True)) or {}
push = on.get('push') or {}
check('Publish guides runs on merges to main that change the PDFs or the phone pages',
      push.get('branches') == ['main'] and 'docs/pdfs/**' in (push.get('paths') or [])
      and 'docs/guides-web/**' in (push.get('paths') or []))
check('Publish guides runs on merges to main that change the video tutorials',
      'docs/videos/**' in (push.get('paths') or []))
check('Publish guides runs on merges to main that change the AI connector approval page',
      'web/connect/**' in (push.get('paths') or []))
checkout = next(step for step in workflow['jobs']['publish']['steps'] if 'checkout' in step.get('uses', ''))
check('the workflow checks out the guides, their phone pages and the videos, and nothing more it does not need',
      {'docs/guides-web', 'docs/pdfs/user-guides', 'docs/videos', 'web/connect', 'scripts'} == set(checkout['with']['sparse-checkout'].split()))
check('Publish guides can be run by hand', 'workflow_dispatch' in on)
check('Publish guides never runs on pull requests or a schedule',
      'pull_request' not in on and 'pull_request_target' not in on and 'schedule' not in on)
check('Publish guides may read the code and publish to Pages, nothing more',
      workflow.get('permissions') == {'contents': 'read', 'pages': 'write', 'id-token': 'write'})
steps = workflow['jobs']['publish']['steps']
gated = [step for step in steps if step.get('id') != 'pages']
GATE = "steps.pages.outputs.on == 'true'"
FAILED_ONCE = GATE + " && steps.deploy.outcome == 'failure'"
check('every step after the Pages check waits for it',
      steps[0].get('id') == 'pages' and all(step.get('if') in (GATE, FAILED_ONCE) for step in gated))
# Publishing straight after the upload found no upload on two merges (28 November and 1 December
# 2026), so the publish waits, and tries once more in the same run if the first try fails.
upload = next(i for i, step in enumerate(steps) if 'upload-pages-artifact' in step.get('uses', ''))
first = next(i for i, step in enumerate(steps) if step.get('id') == 'deploy')
second = next((i for i, step in enumerate(steps) if step.get('id') == 'again'), None)
publishes = [step for step in steps if 'deploy-pages' in step.get('uses', '')]
check('the publish waits a moment after the upload',
      first == upload + 2 and re.fullmatch(r'sleep [1-9]\d', steps[upload + 1].get('run', '')) is not None
      and steps[upload + 1].get('if') == GATE)
check('a publish that fails is tried once more in the same run, after a wait',
      second == first + 2 and len(publishes) == 2
      and steps[first].get('continue-on-error') is True and steps[first].get('if') == GATE
      and steps[first + 1].get('if') == FAILED_ONCE and re.search(r'^sleep [1-9]\d$', steps[first + 1].get('run', ''), re.M)
      and steps[second].get('if') == FAILED_ONCE and steps[second]['uses'] == steps[first]['uses'])
check('a second try that fails still fails the run', 'continue-on-error' not in steps[second])
check('only the wait and the second try depend on the first try failing',
      [step.get('if') for step in gated].count(FAILED_ONCE) == 2)
check('the run reports the address from whichever try published',
      text.count('steps.deploy.outputs.page_url || steps.again.outputs.page_url') == 2
      and 'steps.deploy.outputs.page_url }}' not in text)
check('a run by hand fails when Pages is off', 'exit 1' in steps[0]['run'] and 'BY_HAND' in steps[0]['run'])
check('the workflow lays the guides out with the script',
      any(step.get('run') == 'python3 scripts/build-guides-site.py _site' for step in steps))
check('actions are pinned to a commit',
      all(re.fullmatch(r'[\w./-]+@[0-9a-f]{40}', step['uses']) for step in steps if 'uses' in step))

if failures:
    sys.exit(f'{len(failures)} guides site check(s) failed')
print('All guides site checks passed')
