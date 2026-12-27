# Every report FirstPass HQ saves, as a sample with made-up people, for docs/pdfs/sample-reports/.
# Usage: BASE=<web build> python3 sample-reports.py <outDir> [name ...]
# The files are the app's own: this opens each report in the web build with a fixture's sample data
# and presses its export button. A full run also writes every PDF as one file with a contents page,
# and the folder's README.md. Needs pypdf and reportlab (tools/guides/requirements.txt). BASE as in README.md ("How to build the web app").
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
U = '00000000-0000-0000-0000-000000000'
CSV, XLSX = 'Export CSV', 'Download spreadsheet'
# (area, [(file name, title, what it shows, who can save it, fixture, its settings, its address in the app[, its button])])
ADMIN = 'Admins'
COMMITTEE = 'Admins, and committee members with a current check'
AREAS = [
    ('Child safety and compliance', [
        ('working-with-children-checks', 'Working With Children Checks', 'Everyone who needs a check, what is missing, expired or still to validate, exemptions, applications and notices.', COMMITTEE + '; the WWC Registration Officer', 'reports.mjs', {}, '/admin/reports/wwcc'),
        ('under-18s-and-guardians', 'Under 18s and their guardians', 'Each member under 18 with their parents or guardians, consents, code of conduct and how often their records were opened.', ADMIN, 'reports.mjs', {}, '/admin/reports/under-18s'),
        ('concerns-register', 'Concerns register', 'Every concern raised, its status and what was done. It leaves out any about the person saving it.', 'Child Safety Officers, Complaints Managers and admins', 'concerns.mjs', {'MODE': 'register'}, '/concerns/report'),
        ('medical-details-checks', 'Medical details checks', 'Whose medical and emergency details were checked in the last year. Never the details themselves.', COMMITTEE, 'reports.mjs', {}, '/admin/reports/medical'),
        ('injuries', 'Injuries', 'Injuries not yet cleared, then those cleared, with restrictions, expected return and who signed off.', ADMIN, 'injuries.mjs', {'MODE': 'admin'}, '/admin/injuries'),
        ('injuries', 'Injuries (spreadsheet)', 'The same list with a few more columns.', ADMIN, 'injuries.mjs', {'MODE': 'admin'}, '/admin/injuries', CSV),
        ('integrity-training', 'Integrity training', 'Who has finished each course, who hasn’t, and what is past its due date.', COMMITTEE, 'reports.mjs', {}, '/admin/reports/integrity'),
        ('integrity-course', 'One integrity course (spreadsheet)', 'Everyone who must finish one course, and who checked their certificate.', COMMITTEE, 'integrity.mjs', {'MODE': 'committee'}, f'/training/requirement/{U}903', CSV),
        ('code-of-conduct', 'Code of conduct', 'Who has accepted this season’s code of conduct, and who is still to.', ADMIN, 'reports.mjs', {}, '/admin/reports/conduct'),
        ('policy-register', 'Policy register', 'Each policy with its version, owner and next review.', COMMITTEE, 'registers.mjs', {'MODE': 'committee'}, '/registers/policies'),
        ('conflicts-of-interest-register', 'Conflicts of interest register', 'What committee members and coaches declared this season, and who is still to.', COMMITTEE, 'registers.mjs', {'MODE': 'committee'}, '/registers/conflicts'),
    ]),
    ('Selections', [
        ('selections-committee-report', 'Selections report for the committee', 'How each round was run, what the auditors found, and the squads and teams put forward. No athlete is named.', ADMIN, 'assessments.mjs', {'MODE': 'admin', 'COMMITTEE': '1'}, '/admin/assessments/committee'),
        ('selections-audit-report', 'Selection audit report', 'One round in counts and dates: selectors, auditors, how much was written about each athlete, and what was late.', 'Admins, and the round’s auditors', 'assessments.mjs', {'MODE': 'admin'}, f'/admin/assessments/audit?id={U}700'),
        ('selections-season-register', 'Selection register', 'Every round, selector, auditor and change to the criteria in a season. No athlete is named.', ADMIN, 'assessments.mjs', {'MODE': 'admin', 'COMMITTEE': '1'}, '/admin/assessments/register'),
        ('selections-athlete-summaries', 'One athlete’s selection summaries', 'Each selector’s signed ratings, recommendation and comments, side by side, with no total or ranking.', 'The round’s selectors, once they have signed their own', 'assessments.mjs', {'MODE': 'coach'}, f'/assessments/summary?round={U}700&athlete={U}202'),
    ]),
    ('Teams and the season', [
        ('attendance', 'Attendance', 'Each squad and team’s sessions, who was there, and the reasons given for absences.', COMMITTEE, 'reports.mjs', {}, '/admin/reports/attendance'),
        ('session-plans', 'Session plans', 'Which squads and teams have plans, and who added each one.', ADMIN, 'session-plans.mjs', {'MODE': 'pdf'}, '/admin/reports/session-plans'),
        ('season-kpis', 'Season KPIs', 'Coaches’ and managers’ KPIs with progress, results and reviews.', ADMIN, 'kpis.mjs', {'MODE': 'report'}, '/admin/reports/kpis'),
        ('playing-up', 'Playing up', 'Each time a coach asked for another team’s athlete, the answer and how long it took.', COMMITTEE, 'playing-up.mjs', {'MODE': 'report'}, '/admin/reports/playing-up'),
        ('community-hours', 'Community hours', 'Each athlete’s hours against their target, and the season’s opportunities.', COMMITTEE, 'community-opportunities.mjs', {'MODE': 'report'}, '/community-hours/report'),
        ('award-results', 'Award results', 'A closed award’s standings, match by match. Ballots stay secret.', COMMITTEE, 'reports.mjs', {}, f'/admin/reports/award?id={U}601'),
        ('survey-results', 'Survey results', 'How many answered, and each question’s totals and written answers.', 'Whoever sent the survey; the committee and admins for theirs and ones shared with them', 'surveys.mjs', {'MODE': 'download'}, f'/surveys/results?id={U}401', 'Download PDF summary'),
        ('survey-results', 'Survey results (spreadsheet)', 'The same results, with every answer on its own row.', 'As above', 'surveys.mjs', {'MODE': 'download'}, f'/surveys/results?id={U}401', XLSX),
    ]),
]
ENDS = {CSV: '.csv', XLSX: '.xlsx'}
BOOK = 'FirstPass-HQ-sample-reports.pdf'


def file_of(report):
    return report[0] + ENDS.get(report[7] if len(report) > 7 else '', '.pdf')


REPORTS = [r for _, reports in AREAS for r in reports]


def readme():
    lines = [
        '# Sample reports', '',
        'One sample of every report FirstPass HQ saves, for showing a club, a committee or a governing body what they look like. The club, the people and the numbers are made up; the files are the app’s own, saved with its export buttons. A club’s own reports carry its name and colour at the top. Anything in red needs attention.', '',
        f'**All the PDFs in one file, with a contents page: [{BOOK}]({BOOK})**', '',
    ]
    for area, reports in AREAS:
        lines += [f'## {area}', '', '| Report | What it shows | Who can save it |', '| --- | --- | --- |']
        lines += [f'| [{r[1]}]({file_of(r)}) | {r[2]} | {r[3]} |' for r in reports] + ['']
    lines += ['Made by `tools/screenshots/sample-reports.py`, which writes this page too: change its list, not this file.', '']
    return '\n'.join(lines)


def take(report, out):
    name, _, _, _, fix, settings, address, *button = report
    env = {k: v for k, v in os.environ.items() if k not in ('ONLY', 'SHOTS', 'FEATURES', 'MODE')}
    env.update(settings, FIX=fix, NAME=name, PATH_IN_APP=address, BUTTON=(button or ['Export PDF'])[0])
    base = [os.environ['BASE']] if os.environ.get('BASE') else []
    r = subprocess.run(['node', 'shoot.mjs', 'fixtures/sample-report.mjs', out, *base], cwd=HERE, env=env,
                       capture_output=True, text=True)
    return name, env['BUTTON'], r.returncode, (r.stderr or r.stdout)[-700:]


def book(out):
    """Every PDF in one file, behind a contents page whose lines open each report."""
    import io
    from pypdf import PdfReader, PdfWriter
    from pypdf.annotations import Link
    from pypdf.generic import Fit
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.utils import simpleSplit
    from reportlab.pdfgen import canvas

    writer, page, links = PdfWriter(), 2, []
    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    y = height - 52
    c.setFillColorRGB(0.97, 0.36, 0.01)
    c.rect(40, y + 8, 48, 4, stroke=0, fill=1)
    c.setFillGray(0.1)
    c.setFont('Helvetica-Bold', 20)
    c.drawString(40, y - 18, 'FirstPass HQ: sample reports')
    c.setFillGray(0.4)
    c.setFont('Helvetica', 9)
    c.drawString(40, y - 34, 'Saved from the app with a made-up club and people. A club’s own carry its name and colour. Red needs attention.')
    y -= 62
    readers = []
    for area, reports in AREAS:
        c.setFillGray(0.1)
        c.setFont('Helvetica-Bold', 12)
        c.drawString(40, y, area)
        y -= 17
        for r in reports:
            if not file_of(r).endswith('.pdf'):
                continue
            reader = PdfReader(os.path.join(out, file_of(r)))
            c.setFillGray(0.1)
            c.setFont('Helvetica-Bold', 9)
            c.drawString(40, y, r[1])
            c.drawRightString(width - 40, y, str(page))
            c.setFillGray(0.4)
            c.setFont('Helvetica', 8)
            top = y + 10
            for line in simpleSplit(r[2], 'Helvetica', 8, width - 110):
                y -= 10.5
                c.drawString(40, y, line)
            links.append((40, y - 3, width - 40, top, page))
            y -= 15
            readers.append((r[1], reader))
            page += len(reader.pages)
        y -= 6
    assert y > 40, 'the contents no longer fit one page'
    c.save()
    writer.append(PdfReader(buffer))
    for title, reader in readers:
        writer.append(reader, outline_item=title, import_outline=False)
    for x1, y1, x2, y2, to in links:
        writer.add_annotation(0, Link(rect=(x1, y1, x2, y2), target_page_index=to - 1, fit=Fit.fit(), border=[0, 0, 0]))
    writer.add_metadata({'/Title': 'FirstPass HQ: sample reports'})
    writer.write(os.path.join(out, BOOK))


if __name__ == '__main__':
    out, only = os.path.abspath(sys.argv[1]), set(sys.argv[2:])
    os.makedirs(out, exist_ok=True)
    jobs = [r for r in REPORTS if not only or r[0] in only]
    with ThreadPoolExecutor(int(os.environ.get('JOBS', 3))) as pool:
        results = list(pool.map(lambda r: take(r, out), jobs))
    failed = [r for r in results if r[2]]
    for name, button, _, log in failed:
        print('FAIL', name, button, log)
    print(f'{len(results) - len(failed)} of {len(results)} saved to {out}')
    if failed:
        sys.exit(1)
    if not only:
        book(out)
        with open(os.path.join(out, 'README.md'), 'w') as f:
            f.write(readme())
