/**
 * The other governance reports in src/lib/reports.ts, and its helpers:
 * Integrity training, Attendance (with reported absences), Award results,
 * Injuries, Session plans and Season KPIs. What each must hold is in section
 * 10 of the user guide ("Reports" and "Injury report"). The Working With
 * Children Checks and Under 18s reports have their own files.
 */
import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { formatDateString } from '@/lib/injuries';
import {
  type AbsenceMarkRow,
  type AbsenceReportRow,
  SESSIONS_PER_PAGE,
  attendanceReport,
  awardReport,
  chunk,
  fetchAll,
  fileSlug,
  injuryReport,
  integrityReport,
  kpiReport,
  localDay,
  memberName,
  rateLabel,
  sessionPlanReport,
  sharePdf,
  standings,
  type AttendanceMarkRow,
  type AttendanceSessionRow,
  type CourseProgress,
  type KpiReportRow,
  type SessionPlanReportRow,
  type TurnoutRow,
  type VoteBreakdownRow,
  medicalCheckReport,
} from '@/lib/reports';
import type { MedicalComplianceRow } from '@/lib/medical';
import type { InjuryReportRow } from '@/lib/types';

import { noon, REPORT_DAY, team } from '../../__tests__/helpers/report-fixtures';

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn() }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(async () => {}) }));
jest.mock('expo-file-system', () => {
  class MockFile {
    static written: { uri: string; bytes: Uint8Array }[] = [];
    uri: string;
    constructor(dir: string, name: string) {
      this.uri = `${dir}/${name}`;
    }
    static failWrites = false;
    // Like SDK 58's File.write(), the file is only there once the promise settles.
    async write(bytes: Uint8Array) {
      await Promise.resolve();
      if (MockFile.failWrites) throw new Error('disk full');
      MockFile.written.push({ uri: this.uri, bytes });
    }
  }
  return { File: MockFile, Paths: { cache: 'file:///cache' } };
});

beforeEach(() => {
  jest.useFakeTimers({ now: REPORT_DAY });
});

afterEach(() => {
  jest.useRealTimers();
});

const day = (d: string) => formatDateString(d);
const cellsOf = (section: { rows: { cells: string[] }[] }) => section.rows.map((r) => r.cells);
const stats = (report: { stats?: { label: string; value: string | number }[] }) =>
  Object.fromEntries((report.stats ?? []).map((s) => [s.label, s.value]));

// ---------------------------------------------------------------------------

describe('helpers', () => {
  it('fileSlug makes a file-name-safe slug', () => {
    expect(fileSlug('West Coast Thunder')).toBe('west-coast-thunder');
    expect(fileSlug('  Under 18s & their guardians! ')).toBe('under-18s-their-guardians');
    expect(fileSlug('***')).toBe('report');
  });

  it('memberName falls back to the email, then a placeholder', () => {
    expect(memberName({ full_name: 'Alex', email: 'a@x' })).toBe('Alex');
    expect(memberName({ full_name: '', email: 'a@x' })).toBe('a@x');
    expect(memberName({ full_name: null, email: null })).toBe('Unnamed member');
  });

  it('localDay gives the local day of a time', () => {
    expect(localDay(noon('2026-10-07'))).toBe(day('2026-10-07'));
  });

  it('rateLabel rounds to a whole percentage, blank when nothing was marked', () => {
    expect(rateLabel(2, 3)).toBe('67%');
    expect(rateLabel(1, 8)).toBe('13%');
    expect(rateLabel(0, 4)).toBe('0%');
    expect(rateLabel(0, 0)).toBe('');
  });

  it('chunk splits a list into pieces of at most the size', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([])).toEqual([]);
    expect(chunk(Array.from({ length: 301 }, (_, i) => i)).map((c) => c.length)).toEqual([150, 150, 1]);
  });

  describe('fetchAll', () => {
    it('asks for 1,000 rows at a time until a page comes back short', async () => {
      const asked: [number, number][] = [];
      const rows = await fetchAll<number>(async (from, to) => {
        asked.push([from, to]);
        const size = from < 2000 ? 1000 : 3;
        return { data: Array.from({ length: size }, (_, i) => from + i), error: null };
      });
      expect(asked).toEqual([
        [0, 999],
        [1000, 1999],
        [2000, 2999],
      ]);
      expect(rows).toHaveLength(2003);
      expect(rows[2002]).toBe(2002);
    });

    it('stops after an exactly full page followed by an empty one, and copes with null', async () => {
      let calls = 0;
      const rows = await fetchAll(async () => {
        calls += 1;
        return { data: calls === 1 ? Array.from({ length: 1000 }, () => 1) : null, error: null };
      });
      expect(calls).toBe(2);
      expect(rows).toHaveLength(1000);
    });

    it('fails with the database’s message', async () => {
      await expect(fetchAll(async () => ({ data: null, error: { message: 'permission denied' } }))).rejects.toThrow(
        'permission denied',
      );
    });
  });

  describe('sharePdf', () => {
    const MockFile = File as unknown as { written: { uri: string; bytes: Uint8Array }[]; failWrites: boolean };
    const written = MockFile.written;

    beforeEach(() => {
      written.length = 0;
      MockFile.failWrites = false;
      (Sharing.shareAsync as jest.Mock).mockClear();
    });

    it('on a phone, writes the file to the cache and opens the share sheet as a PDF', async () => {
      const bytes = new Uint8Array([37, 80, 68, 70]);
      await sharePdf('sample-report.pdf', bytes);
      expect(written).toEqual([{ uri: 'file:///cache/sample-report.pdf', bytes }]);
      expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///cache/sample-report.pdf', {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
        dialogTitle: 'sample-report.pdf',
      });
    });

    it('opens the share sheet only once the file has finished writing', async () => {
      let writtenWhenShared = -1;
      (Sharing.shareAsync as jest.Mock).mockImplementationOnce(async () => {
        writtenWhenShared = written.length;
      });
      await sharePdf('sample-report.pdf', new Uint8Array([1]));
      expect(writtenWhenShared).toBe(1);
    });

    it('doesn’t open the share sheet when the file can’t be written', async () => {
      MockFile.failWrites = true;
      await expect(sharePdf('sample-report.pdf', new Uint8Array([1]))).rejects.toThrow('disk full');
      expect(Sharing.shareAsync).not.toHaveBeenCalled();
    });

    it('on the web, downloads it instead', async () => {
      const os = jest.replaceProperty(Platform, 'OS', 'web');
      const link = { href: '', download: '', click: jest.fn() };
      const g = globalThis as unknown as { document?: unknown };
      const hadDocument = 'document' in g;
      const previous = g.document;
      g.document = { createElement: jest.fn(() => link) };
      const create = jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:report');
      const revoke = jest.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
      try {
        await sharePdf('sample-report.pdf', new Uint8Array([1]));
        expect(link).toMatchObject({ href: 'blob:report', download: 'sample-report.pdf' });
        expect(link.click).toHaveBeenCalled();
        expect(revoke).toHaveBeenCalledWith('blob:report');
        expect((create.mock.calls[0] as unknown as [Blob])[0].type).toBe('application/pdf');
        expect(Sharing.shareAsync).not.toHaveBeenCalled();
        expect(written).toHaveLength(0);
      } finally {
        os.restore();
        create.mockRestore();
        revoke.mockRestore();
        if (hadDocument) g.document = previous;
        else delete g.document;
      }
    });
  });
});

// ---------------------------------------------------------------------------

describe('integrityReport', () => {
  const member = (
    profile_id: string,
    status: CourseProgress['members'][number]['status'],
    extra: Partial<CourseProgress['members'][number]> = {},
  ) => ({
    profile_id,
    full_name: `Sample ${profile_id}`,
    status,
    completed_on: null,
    reviewed_by_name: null,
    reviewed_at: null,
    ...extra,
  });

  const courses: CourseProgress[] = [
    {
      name: 'Safeguarding Children',
      due_on: '2026-10-01',
      members: [
        member('cara', 'approved', { completed_on: '2026-09-10', reviewed_by_name: 'Sample admin', reviewed_at: noon('2026-09-12') }),
        member('ali', 'to_do'),
        member('bo', 'submitted', { completed_on: '2026-09-30', reviewed_by_name: 'Old reviewer' }),
      ],
    },
    {
      name: 'Anti-Doping',
      due_on: '2026-12-01',
      members: [
        member('cara', 'sent_back', { completed_on: '2026-10-02', reviewed_by_name: 'Sample admin', reviewed_at: noon('2026-10-03') }),
        member('dee', 'approved'),
        member('ali', 'to_do', { full_name: null }),
      ],
    },
  ];
  const report = integrityReport('2026–27', courses, '2026-10-18');

  it('names the season', () => {
    expect(report.title).toBe('Integrity training');
    expect(report.subtitle).toBe('Sports Integrity Australia courses for 2026–27');
  });

  it('lists everyone with a course not approved, in red once a due date has passed', () => {
    const [still] = report.sections;
    expect(still.title).toBe('Still to finish');
    expect(cellsOf(still)).toEqual([
      ['Sample ali', 'Safeguarding Children\nAnti-Doping'],
      ['Sample bo', 'Safeguarding Children (waiting to be checked)'],
      ['Sample cara', 'Anti-Doping (sent back)'],
    ]);
    // Cara's outstanding course isn't due yet.
    expect(still.rows.map((r) => r.flag)).toEqual([true, true, false]);
  });

  it('lists each course with where each member is up to and who checked it', () => {
    const [, safeguarding, antiDoping] = report.sections;
    expect(safeguarding.title).toBe('Safeguarding Children');
    expect(safeguarding.note).toBe(`Due ${day('2026-10-01')} · 1 of 3 approved`);
    expect(cellsOf(safeguarding)).toEqual([
      ['Sample ali', 'To do', '', ''],
      // Waiting to be checked: an earlier reviewer isn't shown.
      ['Sample bo', 'Waiting to be checked', '30/09/2026', ''],
      ['Sample cara', 'Approved', '10/09/2026', 'Sample admin, 12/09/2026'],
    ]);
    expect(safeguarding.rows.map((r) => r.flag)).toEqual([true, true, false]);
    expect(antiDoping.note).toBe(`Due ${day('2026-12-01')} · 1 of 3 approved`);
    expect(cellsOf(antiDoping)).toEqual([
      ['Unnamed member', 'To do', '', ''],
      ['Sample cara', 'Sent back', '02/10/2026', 'Sample admin, 03/10/2026'],
      ['Sample dee', 'Approved', '', ''],
    ]);
    expect(antiDoping.rows.every((r) => !r.flag)).toBe(true);
  });

  it('counts the courses, the members, who is done and who is overdue', () => {
    expect(stats(report)).toEqual({
      Courses: 2,
      'Members who must complete one': 4,
      'All done': 1,
      'Still to finish': 3,
      'Past a due date': 2,
    });
  });

  it('isn’t overdue on the due date itself', () => {
    const due = integrityReport('2026–27', [{ ...courses[0], due_on: '2026-10-18' }], '2026-10-18');
    expect(due.sections[0].rows.every((r) => !r.flag)).toBe(true);
    expect(stats(due)['Past a due date']).toBe(0);
  });

  it('says so when everyone has finished or nobody has to', () => {
    const empty = integrityReport('2026–27', [{ name: 'X', due_on: '2026-10-01', members: [] }], '2026-10-18');
    expect(empty.sections.map((s) => [s.rows.length, s.empty])).toEqual([
      [0, 'Everyone has finished their training.'],
      [0, 'Nobody has to complete it.'],
    ]);
  });
});

// ---------------------------------------------------------------------------

describe('attendance', () => {
  const session = (id: string, held_at: string, extra: Partial<AttendanceSessionRow> = {}): AttendanceSessionRow => ({
    id,
    club_wide: false,
    team_id: 't-open-a',
    team_name: 'Open A',
    name: 'Training',
    held_at,
    taken_by_name: 'Sample coach',
    ...extra,
  });
  const sessions = [
    session('s2', noon('2026-10-08')),
    session('s1', noon('2026-10-01'), { name: 'Match prep' }),
    session('c1', noon('2026-10-04'), { club_wide: true, team_id: null, team_name: 'ignored', name: 'Club day', taken_by_name: null }),
  ];
  const mark = (session_id: string, profile_id: string, present: boolean, member_name: string | null = null): AttendanceMarkRow => ({
    session_id,
    profile_id,
    present,
    member_name,
  });
  const marks = [
    mark('s1', 'amy', true),
    mark('s2', 'amy', false),
    mark('s1', 'ben', true),
    mark('s2', 'ben', true),
    mark('s2', 'gone', true, 'Gail Left'),
    mark('c1', 'amy', true),
    mark('c1', 'nobody', false),
  ];
  const names = new Map([
    ['amy', 'Amy Sample'],
    ['ben', 'Ben Sample'],
  ]);

  // Amy's parent reported 8 Oct before the register (and withdrew it after,
  // so it still explains it); nobody reported the club day before the
  // register, and Ben's holiday covers no session. Jordan's withdrawn absence
  // explains nothing, so it isn't listed.
  const report_ = (over: Partial<AbsenceReportRow> & Pick<AbsenceReportRow, 'id' | 'athlete_id'>): AbsenceReportRow => ({
    from_day: '2026-10-08',
    to_day: '2026-10-08',
    category: 'Personal illness',
    category_order: 1,
    reported_as: 'guardian',
    reported_at: '2026-10-07T02:00:00Z',
    withdrawn_at: null,
    ...over,
  });
  const reported = [
    report_({ id: 'e1', athlete_id: 'amy', details: 'Has a\n temperature ', withdrawn_at: '2026-10-09T02:00:00Z' }),
    report_({ id: 'e2', athlete_id: 'nobody', from_day: '2026-10-04', to_day: '2026-10-04', category: 'Work commitment', category_order: 3, reported_as: 'athlete', reported_at: '2026-10-05T02:00:00Z', details: 'Extra shift' }),
    report_({ id: 'e3', athlete_id: 'jordan', withdrawn_at: '2026-10-07T03:00:00Z' }),
    report_({ id: 'e4', athlete_id: 'ben', from_day: '2026-10-20', to_day: '2026-10-22', category: 'Planned holidays', category_order: 0 }),
    report_({ id: 'e5', athlete_id: 'ben', from_day: '2026-10-25', to_day: '2026-10-25', category: null, category_order: null }),
  ];
  const absentMarks: AbsenceMarkRow[] = [
    { session_id: 's2', athlete_id: 'amy', explained_by: 'e1', reported_late_by: null },
    { session_id: 'c1', athlete_id: 'nobody', explained_by: null, reported_late_by: 'e2' },
  ];
  const report = attendanceReport(
    `${day('2026-09-20')} to ${day('2026-10-18')}`,
    'All squads, teams and club events',
    sessions,
    marks,
    names,
    { rows: reported, marks: absentMarks },
  );
  const section = (title: string) => report.sections.find((s) => s.title === title)!;

  it('names the period and groups, and prints across the page', () => {
    expect(report.title).toBe('Attendance');
    expect(report.subtitle).toBe(`${day('2026-09-20')} to ${day('2026-10-18')} · All squads, teams and club events`);
    expect(report.landscape).toBe(true);
  });

  it('totals sessions, athletes, attendance, and present, explained and unexplained marks', () => {
    expect(stats(report)).toEqual({
      Sessions: 3,
      Athletes: 4,
      Attendance: '71%',
      Present: 5,
      'Explained absences': 1,
      'Unexplained absences': 1,
      'Reported absences': 4,
    });
    expect(report.footnote).toContain('Present (5 of 7)');
    expect(report.footnote).toContain('locked in when the coach marks the athlete absent');
  });

  it('gives each group its athletes’ totals on screen, with the sessions they missed and why', () => {
    const openA = report.sections.find((s) => s.title === 'Open A' && s.only === 'screen')!;
    expect(openA.note).toBe('2 sessions');
    expect(openA.columns.map((c) => c.label)).toEqual(['Athlete', 'Present', 'Explained', 'Unexplained', 'Attendance', 'Away']);
    expect(cellsOf(openA)).toEqual([
      ['Amy Sample', '1', '1', '0', '50%', '8 Oct Training (Personal illness)'],
      ['Ben Sample', '2', '0', '0', '100%', ''],
      ['Gail Left (deleted)', '1', '0', '0', '100%', ''],
    ]);
    const club = report.sections.find((s) => s.title === 'Whole club' && s.only === 'screen')!;
    expect(cellsOf(club)).toEqual([
      ['Amy Sample', '1', '0', '0', '100%', ''],
      ['Unnamed member', '0', '0', '1', '0%', '4 Oct Club day (unexplained)'],
    ]);
    // An unexplained absence needs a look.
    expect(club.rows.map((r) => r.flag)).toEqual([false, true]);
  });

  it('prints a column per session, P, E, U or a dash, then the totals', () => {
    const grid = report.sections.find((s) => s.title === 'Open A' && s.only === 'pdf')!;
    expect(grid.columns.map((c) => c.label)).toEqual([
      'Athlete', '1 Oct\nMatch prep', '8 Oct\nTraining', 'Present', 'Explained', 'Unexplained', 'Attendance',
    ]);
    expect(cellsOf(grid)).toEqual([
      ['Amy Sample', 'P', 'E', '1', '1', '0', '50%'],
      ['Ben Sample', 'P', 'P', '2', '0', '0', '100%'],
      ['Gail Left (deleted)', '–', 'P', '1', '0', '0', '100%'],
    ]);
    expect(grid.note).toContain('P present, E explained absence, U unexplained absence, – not on that register.');
    const club = report.sections.find((s) => s.title === 'Whole club' && s.only === 'pdf')!;
    expect(cellsOf(club)).toEqual([
      ['Amy Sample', 'P', '1', '0', '0', '100%'],
      ['Unnamed member', 'U', '0', '0', '1', '0%'],
    ]);
  });

  it('splits many sessions across pages, with the totals after the last', () => {
    const many = Array.from({ length: SESSIONS_PER_PAGE + 1 }, (_, i) =>
      session(`m${i}`, noon(`2026-09-${String(i + 1).padStart(2, '0')}`)),
    );
    const long = attendanceReport('p', 'g', many, many.map((s) => mark(s.id, 'amy', true)), names);
    const grids = long.sections.filter((s) => s.only === 'pdf');
    expect(grids.map((s) => s.title)).toEqual(['Open A, sessions 1 to 12 of 13', 'Open A, sessions 13 to 13 of 13']);
    expect(grids[0].columns).toHaveLength(13);
    expect(grids[0].columns.map((c) => c.label)).not.toContain('Present');
    expect(cellsOf(grids[1])).toEqual([['Amy Sample', 'P', '13', '0', '0', '100%']]);
  });

  it('lists every session by date with its present, explained and unexplained counts', () => {
    expect(cellsOf(section('Sessions'))).toEqual([
      [day('2026-10-01'), 'Open A', 'Match prep', '2', '0', '0', '100%', 'Sample coach'],
      [day('2026-10-04'), 'Whole club', 'Club day', '1', '0', '1', '50%', ''],
      [day('2026-10-08'), 'Open A', 'Training', '2', '1', '0', '67%', 'Sample coach'],
    ]);
  });

  it('lists each absence at a session against its athlete, with the reason or a report made too late', () => {
    expect(cellsOf(section('Absences at sessions'))).toEqual([
      ['Unnamed member', day('2026-10-04'), 'Whole club', 'Club day', 'Unexplained', 'Reported after the register: Work commitment\n“Extra shift”', 'Athlete, 5 Oct'],
      ['Amy Sample', day('2026-10-08'), 'Open A', 'Training', 'Explained', 'Personal illness (withdrawn 9 Oct)\n“Has a temperature”', 'Parent or guardian, 7 Oct'],
    ]);
    expect(section('Absences at sessions').rows.map((r) => r.flag)).toEqual([true, false]);
  });

  it('lists each reported absence with its reason and the sessions it covered, and the details typed under the reason', () => {
    const list = section('Reported absences');
    expect(list.columns.map((c) => c.label)).toEqual(['Athlete', 'Days away', 'Reason', 'Reported', 'Sessions missed']);
    expect(cellsOf(list)).toEqual([
      ['Unnamed member', day('2026-10-04'), 'Work commitment\n“Extra shift”', 'Athlete, 5 Oct', '4 Oct Club day (reported after the register)'],
      ['Amy Sample', day('2026-10-08'), 'Personal illness (withdrawn 9 Oct)\n“Has a temperature”', 'Parent or guardian, 7 Oct', '8 Oct Training (explained)'],
      ['Ben Sample', `${day('2026-10-20')} to ${day('2026-10-22')}`, 'Planned holidays', 'Parent or guardian, 7 Oct', 'None in this report'],
      ['Ben Sample', day('2026-10-25'), 'Not given (reported before reasons)', 'Parent or guardian, 7 Oct', 'None in this report'],
    ]);
  });

  it('sums the reported absences by reason in the club’s order, naming the athletes', () => {
    expect(cellsOf(section('Absences by reason'))).toEqual([
      ['Planned holidays', 'Ben Sample', '1', '0'],
      ['Personal illness', 'Amy Sample', '1', '1'],
      ['Work commitment', 'Unnamed member', '1', '0'],
      ['Not given (reported before reasons)', 'Ben Sample', '1', '0'],
    ]);
  });

  it('counts an absence with nothing behind it as unexplained', () => {
    const bare = attendanceReport('p', 'g', sessions, marks, names, { rows: [], marks: [] });
    expect(stats(bare)).toMatchObject({ 'Explained absences': 0, 'Unexplained absences': 2, 'Reported absences': 0 });
  });

  it('leaves out the absence lists when no absences are given, and shows a dash with nothing marked', () => {
    const empty = attendanceReport('p', 'g', [], [], new Map());
    expect(empty.sections.map((s) => s.title)).toEqual(['Sessions']);
    expect(empty.sections[0].empty).toBe('No attendance taken in this period.');
    expect(stats(empty)).toEqual({ Sessions: 0, Athletes: 0, Attendance: '–', Present: 0, Absent: 0 });
  });
});

// ---------------------------------------------------------------------------
describe('award results', () => {
  const vote = (
    nominee_key: string,
    rank: number,
    votes: number,
    points: number,
    extra: Partial<VoteBreakdownRow> = {},
  ): VoteBreakdownRow => ({
    team_id: null,
    fixture_id: null,
    fixture_label: null,
    starts_at: null,
    preseason: false,
    nominee_key,
    nominee_name: `Sample ${nominee_key}`,
    rank,
    votes,
    points,
    ...extra,
  });

  describe('standings', () => {
    it('adds the points, counts votes at each place and shares equal places', () => {
      const table = standings(
        [vote('a', 1, 2, 6), vote('a', 3, 1, 1), vote('b', 1, 1, 3), vote('b', 2, 2, 4), vote('c', 2, 1, 2), vote('d', 3, 2, 2)],
        3,
        0,
      );
      expect(table.map((t) => [t.place, t.name, t.score, t.votes, t.byRank])).toEqual([
        ['=1', 'Sample a', 7, 3, [2, 0, 1]],
        ['=1', 'Sample b', 7, 3, [1, 2, 0]],
        ['=3', 'Sample c', 2, 1, [0, 1, 0]],
        ['=3', 'Sample d', 2, 2, [0, 0, 2]],
      ]);
    });

    it('weighs the preseason vote and the matches by their shares of the points', () => {
      const table = standings(
        [
          vote('a', 1, 1, 3, { preseason: true }),
          vote('b', 2, 1, 1, { preseason: true }),
          vote('a', 1, 1, 1),
          vote('b', 1, 3, 3),
        ],
        1,
        40,
      );
      // a: 40 × 3/4 + 60 × 1/4 = 45; b: 40 × 1/4 + 60 × 3/4 = 55.
      expect(table.map((t) => [t.place, t.name, t.score, t.pre, t.main])).toEqual([
        ['1', 'Sample b', 55, 1, 3],
        ['2', 'Sample a', 45, 3, 1],
      ]);
    });

    it('rounds a weighted score to one decimal, and copes with no match points', () => {
      const table = standings([vote('a', 1, 1, 1, { preseason: true }), vote('b', 1, 2, 2, { preseason: true })], 1, 50);
      expect(table.map((t) => t.score)).toEqual([33.3, 16.7]);
    });
  });

  const award = { name: 'Best and Fairest', closes_at: noon('2026-10-10'), points: [3, 2, 1], by_match: true, preseason_weight: 0 };
  const turnout: TurnoutRow[] = [
    { team_id: 't1', fixture_id: 'f1', fixture_label: 'Round 1 v Sample Rivals', starts_at: noon('2026-09-05'), preseason: false, ballots: 2, voters: 3 },
    { team_id: 't1', fixture_id: 'f2', fixture_label: null, starts_at: null, preseason: false, ballots: 1, voters: 3 },
    { team_id: 't2', fixture_id: 'f9', fixture_label: 'Round 1', starts_at: noon('2026-09-06'), preseason: false, ballots: 0, voters: 4 },
  ];
  const breakdown = [
    vote('amy', 1, 2, 6, { team_id: 't1', fixture_id: 'f1' }),
    vote('ben', 2, 2, 4, { team_id: 't1', fixture_id: 'f1' }),
    vote('ben', 1, 1, 3, { team_id: 't1', fixture_id: 'f2' }),
    vote('amy', 3, 1, 1, { team_id: 't1', fixture_id: 'f2' }),
  ];
  const report = awardReport({
    award,
    seasonName: '2026–27',
    summary: 'Match award · Open A and Open B',
    groups: [
      { id: 't1', name: 'Open A' },
      { id: 't2', name: 'Open B' },
    ],
    breakdown,
    turnout,
  });

  it('names the award, season, closing day and what it was', () => {
    expect(report.title).toBe('Best and Fairest results');
    expect(report.subtitle).toBe(`2026–27 · Closed ${day('2026-10-10')} · Match award · Open A and Open B`);
    expect(report.landscape).toBe(false);
  });

  it('counts ballots, nominees and groups', () => {
    expect(stats(report)).toEqual({ 'Ballots cast': 3, 'Nominees voted for': 2, 'Squads and teams': 2 });
  });

  it('gives each group standings with points, votes and votes at each place', () => {
    const [standingsA, matchesA, standingsB] = report.sections;
    expect(standingsA.title).toBe('Standings · Open A');
    expect(standingsA.note).toBe('3 ballots over 2 matches.');
    expect(standingsA.columns.map((c) => c.label)).toEqual(['Place', 'Nominee', 'Points', 'Votes', '1st (3)', '2nd (2)', '3rd (1)']);
    // Equal points share the place.
    expect(cellsOf(standingsA)).toEqual([
      ['=1', 'Sample amy', '7', '3', '2', '0', '1'],
      ['=1', 'Sample ben', '7', '3', '1', '2', '0'],
    ]);
    expect(matchesA.title).toBe('Match by match · Open A');
    expect(cellsOf(matchesA)).toEqual([
      ['Round 1 v Sample Rivals', day('2026-09-05'), '2 of 3', 'Sample amy 6 · Sample ben 4'],
      ['Match', '', '1 of 3', 'Sample ben 3 · Sample amy 1'],
    ]);
    expect(standingsB.title).toBe('Standings · Open B');
    expect(standingsB.rows).toHaveLength(0);
    expect(standingsB.empty).toBe('No votes.');
    expect(cellsOf(report.sections[3])).toEqual([['Round 1', day('2026-09-06'), '0 of 4', 'No votes']]);
  });

  it('keeps ballots secret: no voter is named anywhere', () => {
    expect(report.footnote).toBe(
      'Ballots are secret: this shows how many votes each nominee got at each place, not who voted for whom.',
    );
    const shown = JSON.stringify(report.sections);
    expect(shown).not.toMatch(/voter|ballot_id|voted by/i);
  });

  it('shows the turnout of a one-off award, and a single Votes column when there is one place', () => {
    const once = awardReport({
      award: { ...award, by_match: false, points: [1] },
      seasonName: '2026–27',
      summary: 'Club award',
      groups: [{ id: null, name: 'Club' }],
      breakdown: [vote('amy', 1, 4, 4), vote('ben', 1, 2, 2)],
      turnout: [{ team_id: null, fixture_id: null, fixture_label: null, starts_at: null, preseason: false, ballots: 6, voters: 20 }],
    });
    expect(once.sections).toHaveLength(1);
    expect(once.sections[0].title).toBe('Standings');
    expect(once.sections[0].note).toBe('6 of 20 who could vote cast a ballot.');
    expect(once.sections[0].columns.map((c) => c.label)).toEqual(['Place', 'Nominee', 'Points', 'Votes']);
    expect(cellsOf(once.sections[0])).toEqual([
      ['1', 'Sample amy', '4', '4'],
      ['2', 'Sample ben', '2', '2'],
    ]);
    expect(stats(once)).toEqual({ 'Ballots cast': 6, 'Nominees voted for': 2 });
  });

  it('shows a weighted award’s score, both kinds of points and how it is worked out, across the page', () => {
    const weighted = awardReport({
      award: { ...award, preseason_weight: 40, points: [1] },
      seasonName: '2026–27',
      summary: 'Match award',
      groups: [{ id: null, name: 'Club' }],
      breakdown: [vote('a', 1, 3, 3, { preseason: true }), vote('b', 1, 1, 1, { preseason: true }), vote('a', 1, 1, 1, { fixture_id: 'f1' }), vote('b', 1, 3, 3, { fixture_id: 'f1' })],
      turnout: [
        { team_id: null, fixture_id: null, fixture_label: null, starts_at: null, preseason: true, ballots: 4, voters: 5 },
        { team_id: null, fixture_id: 'f1', fixture_label: 'Round 1', starts_at: null, preseason: false, ballots: 4, voters: 5 },
      ],
    });
    expect(weighted.landscape).toBe(true);
    const [table, matches] = weighted.sections;
    expect(table.note).toBe('8 ballots over 1 matches and the preseason vote.');
    expect(table.columns.map((c) => c.label)).toEqual(['Place', 'Nominee', 'Score', 'Preseason points', 'Match points', 'Votes']);
    expect(cellsOf(table)).toEqual([
      ['1', 'Sample b', '55.0%', '1', '3', '4'],
      ['2', 'Sample a', '45.0%', '3', '1', '4'],
    ]);
    expect(cellsOf(matches).map((r) => r[0])).toEqual(['Preseason vote', 'Round 1']);
    expect(cellsOf(matches)[0][3]).toBe('Sample a 3 · Sample b 1');
    expect(weighted.footnote).toMatch(/^Score is 40% the share of preseason points and 60% the share of match points\./);
  });

  it('gives a score card points, how many scores and the average, with no places', () => {
    const card = awardReport({
      award: { ...award, by_match: false, points: [1], score_max: 10 },
      seasonName: '2026–27',
      summary: 'Score card',
      groups: [{ id: 't1', name: 'Open A' }],
      // A score card's rank is only the order on the card: 1 to 7 here.
      breakdown: [
        vote('amy', 1, 1, 9, { team_id: 't1' }),
        vote('amy', 2, 1, 7, { team_id: 't1' }),
        vote('ben', 7, 1, 0, { team_id: 't1' }),
        vote('ben', 1, 1, 5, { team_id: 't1' }),
        vote('ben', 3, 1, 6, { team_id: 't1' }),
      ],
      turnout: [{ team_id: 't1', fixture_id: null, fixture_label: null, starts_at: null, preseason: false, ballots: 3, voters: 4 }],
    });
    const [table] = card.sections;
    expect(table.columns.map((c) => c.label)).toEqual(['Place', 'Nominee', 'Points', 'Scores', 'Average']);
    expect(cellsOf(table)).toEqual([
      ['1', 'Sample amy', '16', '2', '8'],
      ['2', 'Sample ben', '11', '3', '3.7'],
    ]);
    expect(card.landscape).toBe(false);
    expect(card.footnote).toBe(
      'Score card out of 10: points are the total of every score a nominee got, and the average is that total over the number of scores. Ballots are secret: this shows the scores each nominee got, not who gave them.',
    );
  });

  it('counts nothing by place on a score card, however long the card', () => {
    const table = standings([vote('a', 12, 1, 4), vote('a', 1, 1, 6)], 0, 0);
    expect(table.map((t) => [t.score, t.votes, t.byRank])).toEqual([[10, 2, []]]);
  });

  it('prints across the page with more than three places', () => {
    expect(
      awardReport({ award: { ...award, points: [5, 4, 3, 2, 1] }, seasonName: 's', summary: 's', groups: [], breakdown: [], turnout: [] }).landscape,
    ).toBe(true);
  });
});

// ---------------------------------------------------------------------------

describe('injuryReport', () => {
  const injury = (id: string, extra: Partial<InjuryReportRow> = {}): InjuryReportRow => ({
    id,
    athlete_name: `Sample ${id}`,
    athlete_email: null,
    athlete_left_at: null,
    body_area: 'Left ankle',
    injured_on: '2026-10-01',
    reported_at: noon('2026-10-02'),
    status: 'injured',
    restrictions: null,
    expected_return: null,
    coach_endorsed_by_name: null,
    cleared_by_name: null,
    cleared_at: null,
    update_count: 4,
    document_count: 2,
    under_18: false,
    concussion: false,
    team_ids: [],
    acceptance: null,
    accepted_by_name: null,
    ...extra,
  });
  const report = injuryReport(
    [
      injury('old', { injured_on: '2026-08-01' }),
      injury('new', { injured_on: '2026-10-10', concussion: true, under_18: true, team_ids: ['t-u17'], status: 'coach_endorsed', restrictions: 'No jumping', expected_return: '2026-11-01', coach_endorsed_by_name: 'Sample coach' }),
      injury('gone', { athlete_name: null, athlete_email: 'gone@example.test', athlete_left_at: noon('2026-09-01') }),
      injury('ok', { status: 'cleared', cleared_by_name: 'Sample physio', cleared_at: noon('2026-10-12'), coach_endorsed_by_name: 'Sample coach', acceptance: 'waiting' }),
    ],
    '2026-07-18',
    [team('t-u17', '17 & Under A')],
  );

  it('covers the period and every injury not yet cleared, across the page', () => {
    expect(report.subtitle).toBe(`Injuries reported or cleared since ${day('2026-07-18')}, and every injury not yet cleared`);
    expect(report.landscape).toBe(true);
    expect(stats(report)).toEqual({
      Injuries: 4,
      'Not cleared': 3,
      Cleared: 1,
      'Suspected concussions': 1,
      'Under 18': 1,
      // One endorsed by a coach, one a physio cleared.
      'Waiting for the committee': 2,
    });
  });

  it('lists injuries not cleared first, newest first, then those cleared, with who signed them off', () => {
    const [open, cleared] = report.sections;
    expect(open.title).toBe('Not cleared');
    expect(cellsOf(open).map((r) => r[0])).toEqual(['Sample new\nUnder 18', 'gone@example.test (left the club)', 'Sample old']);
    expect(cellsOf(open)[0]).toEqual([
      'Sample new\nUnder 18',
      '17 & Under A',
      'Left ankle\nSuspected concussion',
      '10/10/2026',
      '02/10/2026',
      'Waiting for the committee',
      'No jumping',
      '01/11/2026',
      'Endorsed: Sample coach',
    ]);
    expect(cellsOf(cleared)).toHaveLength(1);
    expect(cellsOf(cleared)[0][5]).toBe('Cleared to play');
    expect(cellsOf(open)[1][5]).toBe('Injured');
    expect(cellsOf(cleared)[0][8]).toBe(
      'Endorsed: Sample coach\nCleared: Sample physio, 12/10/2026\nWaiting for the committee to accept it',
    );
  });

  it('says how a physio’s clearance was accepted for the record', () => {
    const signedOff = (extra: Partial<InjuryReportRow>) =>
      cellsOf(injuryReport([injury('x', { status: 'cleared', ...extra })], '2026-07-18').sections[1])[0][8];
    expect(signedOff({ acceptance: 'accepted', accepted_by_name: 'Sample committee' })).toBe('Accepted: Sample committee');
    expect(signedOff({ acceptance: 'accepted' })).toBe('Accepted by the committee');
    expect(signedOff({ acceptance: 'automatic' })).toBe('Accepted automatically by HQ');
    expect(signedOff({})).toBe('');
  });

  it('says when under 18s are left out, so the totals aren’t read as everyone’s', () => {
    expect(report.footnote).not.toContain('left out');
    expect(injuryReport([], '2026-07-18', [], true).subtitle).toContain(
      'Under 18s are left out, because the admin who made this report can’t see their injuries',
    );
  });

  it('leaves out medical documents and updates', () => {
    expect(report.sections[0].columns.map((c) => c.label)).not.toContain('Documents');
    expect(report.footnote).toBe('Medical documents aren’t included. Open an injury in the app to see its updates and documents.');
  });
});

// ---------------------------------------------------------------------------

describe('sessionPlanReport', () => {
  const plan = (id: string, extra: Partial<SessionPlanReportRow> = {}): SessionPlanReportRow => ({
    id,
    team_id: 't1',
    team_name: 'Open A',
    title: 'Footwork',
    session_on: '2026-10-07',
    starts_at: '18:00:00',
    author_name: 'Sample coach',
    author_position: 'Head Coach',
    run_by: null,
    has_notes: true,
    file_count: 0,
    created_at: noon('2026-10-05'),
    edited_at: null,
    ...extra,
  });
  const rows = [
    plan('p3', { session_on: '2026-10-14', file_count: 1 }),
    plan('p1', { starts_at: '19:30:00', title: 'Late', has_notes: false, file_count: 3, edited_at: noon('2026-10-06') }),
    plan('p2', { title: 'Early', starts_at: '17:00:00', has_notes: false }),
    plan('p4', { team_id: 't2', team_name: '17 & Under A', title: 'Conditioning', starts_at: null, author_name: 'Sample admin', author_position: 'Admin', run_by: 'Sample S&C partner' }),
  ];
  const report = sessionPlanReport('Last 3 months', 'All squads and teams', rows, [
    { id: 't1', name: 'Open A' },
    { id: 't2', name: '17 & Under A' },
    { id: 't3', name: 'Under 12' },
  ]);

  it('counts plans, days and groups with a plan', () => {
    expect(report.subtitle).toBe('Last 3 months · All squads and teams');
    expect(stats(report)).toEqual({ Plans: 4, 'Days with a plan': 2, 'Squads and teams with a plan': 2 });
  });

  it('shows each group’s plans, days and latest session, in red with none', () => {
    const [byGroup] = report.sections;
    expect(cellsOf(byGroup)).toEqual([
      ['Open A', '3', '2', '14/10/2026'],
      ['17 & Under A', '1', '1', '07/10/2026'],
      ['Under 12', '0', '0', 'None'],
    ]);
    expect(byGroup.rows.map((r) => r.flag)).toEqual([false, false, true]);
  });

  it('lists every plan by day, group and time, with what it holds, empty plans in red', () => {
    const every = report.sections[1];
    expect(cellsOf(every)).toEqual([
      ['07/10/2026', '17 & Under A', 'Conditioning', 'Sample admin\nAdmin', 'Sample S&C partner', 'Written plan', '05/10/2026', ''],
      ['07/10/2026 17:00', 'Open A', 'Early', 'Sample coach\nHead Coach', '', 'Empty', '05/10/2026', ''],
      ['07/10/2026 19:30', 'Open A', 'Late', 'Sample coach\nHead Coach', '', '3 files', '05/10/2026', '06/10/2026'],
      ['14/10/2026 18:00', 'Open A', 'Footwork', 'Sample coach\nHead Coach', '', 'Written plan, 1 file', '05/10/2026', ''],
    ]);
    expect(every.rows.map((r) => r.flag)).toEqual([false, true, false, false]);
  });

  it('never includes the plans themselves', () => {
    expect(report.footnote).toContain('The plans themselves aren’t included');
    expect(report.sections[1].columns.map((c) => c.label)).toEqual([
      'Day',
      'Squad or team',
      'Session',
      'Added by',
      'Run by',
      'Holds',
      'Added',
      'Last changed',
    ]);
  });

  it('says so with no plans or no groups', () => {
    const empty = sessionPlanReport('p', 'g', [], []);
    expect(empty.sections.map((s) => s.empty)).toEqual(['No squads or teams chosen.', 'No session plans in this period.']);
  });
});

// ---------------------------------------------------------------------------

describe('kpiReport', () => {
  const row = (profile_id: string, extra: Partial<KpiReportRow> = {}): KpiReportRow => ({
    team_id: 't1',
    team_name: 'Open A',
    profile_id,
    full_name: `Sample ${profile_id}`,
    team_role: 'coach',
    coach_title: 'head_coach',
    left_at: null,
    kpi_id: `k-${profile_id}`,
    format: 'kpi',
    title: 'Win rate',
    measures: [{ title: null, kind: 'number', target: 60, unit: '%', lower_is_better: false, current_value: 55, done: false }],
    result: null,
    result_note: null,
    set_by_name: 'Sample admin',
    reviews: [
      { name: 'Mid-season', due_on: '2026-10-01', written: true, confirmed: true },
      { name: 'End of season', due_on: '2027-03-01', written: false, confirmed: false },
    ],
    ...extra,
  });
  const overdue = [
    { name: 'Mid-season', due_on: '2026-10-01', written: false, confirmed: false },
    { name: 'Pre-finals', due_on: '2026-11-01', written: true, confirmed: false },
  ];
  const rows = [
    row('hc', { result: 'met', result_note: 'Top of the ladder' }),
    row('hc', {
      kpi_id: 'k2',
      format: 'okr',
      title: 'Grow the squad',
      set_by_name: null,
      measures: [
        { title: 'New players', kind: 'number', target: 3, unit: null, lower_is_better: true, current_value: null, done: false },
        { title: 'Camp run', kind: 'yes_no', target: null, unit: null, lower_is_better: false, current_value: null, done: true },
      ],
      result: 'partly_met',
    }),
    row('ac', { coach_title: 'assistant_coach', reviews: overdue, result: 'not_met' }),
    row('mgr', { team_role: 'manager', coach_title: null, kpi_id: null, format: null, title: null, measures: [], set_by_name: null, reviews: overdue }),
    row('u12', { team_id: 't2', team_name: 'Under 12' }),
  ];
  const report = kpiReport('2026–27', rows, '2026-10-18');

  it('covers coaches and managers for the season, across the page', () => {
    expect(report.subtitle).toBe('Coaches’ and managers’ KPIs and OKRs for 2026–27');
    expect(report.landscape).toBe(true);
    expect(report.footnote).toContain('Athletes’ KPIs aren’t in this report.');
  });

  it('keeps a coach who deleted their account, with the day they left', () => {
    const gone = kpiReport('2026–27', [row('gone', { left_at: noon('2026-09-15') })], '2026-10-18');
    expect(cellsOf(gone.sections[0])[0][0]).toBe(`Sample gone\nHead Coach\nLeft the club ${localDay(noon('2026-09-15'))}`);
    expect(gone.footnote).toContain('Coaches and managers who have deleted their account stay on it, with the day they left.');
  });

  it('counts people, KPIs, results and overdue reviews', () => {
    expect(stats(report)).toEqual({
      'Coaches and managers': 4,
      'Without KPIs': 1,
      'KPIs and OKRs': 4,
      Met: 1,
      'Partly met': 1,
      'Not met': 1,
      'No result yet': 1,
      // A person with no KPIs is counted as without KPIs, not overdue.
      'With a review overdue': 1,
    });
  });

  it('gives each squad or team its people with each KPI, progress, result and reviews', () => {
    const [openA, u12] = report.sections;
    expect(report.sections.map((s) => s.title)).toEqual(['Open A', 'Under 12']);
    expect(cellsOf(openA)).toEqual([
      [
        'Sample hc\nHead Coach',
        'KPI: Win rate\nSet by Sample admin',
        '55% so far (target 60%)',
        'Met\nTop of the ladder',
        'Mid-season: done, confirmed\nEnd of season: due ' + day('2027-03-01'),
      ],
      [
        'Sample hc\nHead Coach',
        'OKR: Grow the squad',
        // The PDF's fonts have no tick, so "Done" is written out.
        'New players: No progress recorded yet (target 3 or fewer)\nCamp run: Done',
        'Partly met',
        'Mid-season: done, confirmed\nEnd of season: due ' + day('2027-03-01'),
      ],
      ['Sample ac\nAssistant Coach', 'KPI: Win rate\nSet by Sample admin', '55% so far (target 60%)', 'Not met', 'Mid-season: overdue\nPre-finals: written, not yet confirmed'],
      ['Sample mgr\nManager', 'No KPIs set', '', '', ''],
    ]);
    expect(openA.rows.map((r) => r.flag)).toEqual([false, false, true, true]);
    expect(cellsOf(u12)[0][3]).toBe('Not yet');
  });

  it('never shows a tick the PDF can’t draw', () => {
    expect(JSON.stringify(report)).not.toContain('✓');
  });
});

describe('medicalCheckReport', () => {
  const row = (name: string, extra: Partial<MedicalComplianceRow> = {}): MedicalComplianceRow => ({
    athlete_id: name,
    athlete_name: name,
    minor: false,
    has_verified_guardian: false,
    teams: 'Open A',
    has_contacts: true,
    checked_at: '2026-03-01T02:00:00Z',
    checked_by_name: 'Checker',
    due_on: '2027-03-01',
    status: 'current',
    ...extra,
  });
  const stat = (report: ReturnType<typeof medicalCheckReport>, label: string) =>
    report.stats?.find((s) => s.label === label)?.value;

  it('puts each athlete in their status, alphabetically, and flags those needing action', () => {
    const report = medicalCheckReport(
      [
        row('Zed', { status: 'overdue', due_on: '2026-09-01' }),
        row('Amy', { status: 'overdue', due_on: '2026-08-01' }),
        row('Kit', { minor: true, has_verified_guardian: false }),
        row('Lu', { status: 'missing', checked_at: null, checked_by_name: null, due_on: null, has_contacts: false, teams: null }),
      ],
      REPORT_DAY,
    );
    expect(report.sections.map((s) => s.title)).toEqual(['Overdue', 'Nothing saved', 'Due within 30 days', 'Up to date']);
    expect(report.sections[0].rows.map((r) => r.cells[0])).toEqual(['Amy', 'Zed']);
    expect(report.sections[0].rows.every((r) => r.flag)).toBe(true);
    expect(report.sections[1].rows[0].cells).toEqual(['Lu', 'None', 'Athlete', 'None', 'Never', 'Now']);
    expect(report.sections[1].rows[0].flag).toBe(true);
    expect(report.sections[2].rows).toEqual([]);
    expect(report.sections[3].rows[0].cells[2]).toBe('No verified parent or guardian');
    expect(report.sections[3].rows[0].flag).toBe(true);
    expect(stat(report, 'Athletes')).toBe(4);
    expect(stat(report, 'Checked in the last year')).toBe('25%');
    expect(stat(report, 'Overdue')).toBe(2);
    expect(stat(report, 'Nothing saved')).toBe(1);
    expect(stat(report, 'No emergency contacts')).toBe(1);
    expect(stat(report, 'Under 18s with no verified parent')).toBe(1);
  });

  it('shows who checked last and when the next is due, unflagged when up to date', () => {
    const report = medicalCheckReport([row('Ada', { minor: true, has_verified_guardian: true, status: 'due_soon' })], REPORT_DAY);
    const [only] = report.sections[2].rows;
    expect(only.cells).toEqual([
      'Ada',
      'Open A',
      'Parent or guardian',
      'Yes',
      `${formatDateString('2026-03-01')}\nChecker`,
      formatDateString('2027-03-01'),
    ]);
    expect(only.flag).toBe(false);
    expect(stat(report, 'Checked in the last year')).toBe('100%');
  });

  it('names the chosen squads and teams in the subtitle', () => {
    expect(medicalCheckReport([], REPORT_DAY, '17 & Under Squad, Open A').subtitle).toBe(
      `Approved athletes in 17 & Under Squad, Open A on ${formatDateString('2026-10-18')}`,
    );
    expect(medicalCheckReport([], REPORT_DAY).subtitle).toBe(`Approved athletes on ${formatDateString('2026-10-18')}`);
  });

  it('copes with no athletes', () => {
    const report = medicalCheckReport([], REPORT_DAY);
    expect(stat(report, 'Checked in the last year')).toBe('0%');
    expect(report.sections.every((s) => s.rows.length === 0 && !!s.empty)).toBe(true);
  });
});
