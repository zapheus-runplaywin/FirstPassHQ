#!/usr/bin/env python3
"""Checks docs/pdfs/sample-reports/ has a sample of every report the app saves
(docs/specs/docs-and-pdfs.md, DOC-13). tools/screenshots/sample-reports.py lists
and makes them. Needs only Python's own library."""

import importlib.util
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / 'src' / 'app'
FOLDER = ROOT / 'docs' / 'pdfs' / 'sample-reports'
spec = importlib.util.spec_from_file_location('sample_reports', ROOT / 'tools' / 'screenshots' / 'sample-reports.py')
samples = importlib.util.module_from_spec(spec)
sys.dont_write_bytecode = True
spec.loader.exec_module(samples)
failures = []


def check(message, ok, detail=''):
    print(('PASS ' if ok else 'FAIL ') + message + (f': {detail}' if detail and not ok else ''))
    if not ok:
        failures.append(message)


# What a screen saves: the button on the screen, by how the screen makes the file.
SAVES = {
    '.pdf': r'<ReportView\b|<SelectionAuditReport\b|\breportPdf\(',
    '.csv': r'\bshareCsv\(',
    '.xlsx': r'\bshareXlsx\(',
}
# Another way to the same report: the auditor's own tab of it.
SAME = {('audits/round.tsx', '.pdf'): 'admin/assessments/audit.tsx'}


def screen_of(address):
    """The file in src/app/ behind an address in the app."""
    parts = address.split('?')[0].strip('/').split('/')
    exact = APP / ('/'.join(parts) + '.tsx')
    if exact.is_file():
        return str(exact.relative_to(APP))
    return next((str(f.relative_to(APP)) for f in (APP / '/'.join(parts[:-1])).glob('[[]*.tsx')), None)


def missing(screens, reports):
    """The screens that save a kind of file no sample was made from."""
    made = {(screen_of(r[6]), Path(samples.file_of(r)).suffix) for r in reports}
    return [f'{name} ({end})' for name, text in screens for end, pattern in SAVES.items()
            if re.search(pattern, text) and (SAME.get((name, end), name), end) not in made]


screens = [(str(f.relative_to(APP)), f.read_text()) for f in sorted(APP.rglob('*.tsx'))]
gaps = missing(screens, samples.REPORTS)
check('every screen that saves a report has a sample', not gaps, ', '.join(gaps))
check('a new report with no sample is caught',
      missing([('admin/reports/new.tsx', '<ReportView report={newReport()} />')], samples.REPORTS) == ['admin/reports/new.tsx (.pdf)'])
lost = [r[6] for r in samples.REPORTS if not screen_of(r[6])]
check('every sample is of a screen the app still has', not lost, ', '.join(lost))

expected = {samples.file_of(r) for r in samples.REPORTS} | {samples.BOOK, 'README.md'}
held = {f.name for f in FOLDER.iterdir()}
check('the folder holds each sample, the file of them all and the page about them, and nothing else',
      held == expected, ', '.join(sorted(held ^ expected)))
check('the page about the samples matches the list', (FOLDER / 'README.md').read_text() == samples.readme())


def words(file):
    """The text of a file. The app's PDFs aren't compressed; the one of them all is made from them."""
    if file.suffix == '.xlsx':
        with zipfile.ZipFile(file) as z:
            return ' '.join(z.read(n).decode('utf-8', 'ignore') for n in z.namelist())
    return file.read_bytes().decode('latin-1')


REAL = r'Thunder|Warriors|West Coast|WANL|Netball WA|\bMatt\b'
files = [f for f in sorted(FOLDER.iterdir()) if f.name not in (samples.BOOK, 'README.md')]
named = [f'{f.name}: {m.group()}' for f in files if (m := re.search(REAL, words(f)))]
check('no real club, league or person is named in a sample', not named, ', '.join(named))
unread = [f.name for f in files if f.suffix == '.pdf' and '(Bayside Netball Club)' not in words(f)]
check('every PDF carries the made-up club at the top, in text this check can read', not unread, ', '.join(unread))

if failures:
    sys.exit(f'{len(failures)} sample report check(s) failed')
print('All sample report checks passed')
