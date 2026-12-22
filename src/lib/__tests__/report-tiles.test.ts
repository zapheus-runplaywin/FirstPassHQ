/**
 * The figures at the top of each admin report open the people or records
 * behind them (Matt, 4 December 2026): `ReportStat.list` in src/lib/pdf.ts,
 * shown by src/components/report-view.tsx. Each list holds what its figure
 * counts, and each row opens the member's page (or the injury, session or
 * plan) for an admin. The PDF still prints every table, so tables a figure
 * now opens are marked `inTiles` and only left off the screen.
 */
import type { Report } from '@/lib/pdf';
import {
  attendanceReport,
  injuryReport,
  integrityReport,
  kpiReport,
  medicalCheckReport,
  sessionPlanReport,
  under18sReport,
  type AttendanceMarkRow,
  type AttendanceSessionRow,
  type CourseProgress,
  type KpiReportRow,
  type SessionPlanReportRow,
} from '@/lib/reports';
import type { MedicalComplianceRow } from '@/lib/medical';
import type { InjuryReportRow } from '@/lib/types';

import { noon, person, REPORT_DAY, team } from '../../__tests__/helpers/report-fixtures';

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn() }));

beforeEach(() => {
  jest.useFakeTimers({ now: REPORT_DAY });
});

afterEach(() => {
  jest.useRealTimers();
});

const member = (id: string) => ({ pathname: '/admin/[id]', params: { id } });

function tile(report: Report, label: string) {
  const found = report.stats?.find((s) => s.label === label);
  if (!found) throw new Error(`No figure ${label}`);
  return found;
}
const listed = (report: Report, label: string) => tile(report, label).list?.rows.map((r) => r.cells[0]);

/** Every figure with a list lists as many rows as it counts, except those named. */
function expectCountsMatch(report: Report, except: string[] = []) {
  for (const stat of report.stats ?? []) {
    if (!stat.list || except.includes(stat.label)) continue;
    expect([stat.label, stat.list.rows.length]).toEqual([stat.label, stat.value]);
  }
}

describe('under 18s figures', () => {
  const kid = person('kid', { full_name: 'Kit Child', role: 'athlete', date_of_birth: '2012-04-09' });
  const lou = person('lou', { full_name: 'Lou Child', role: 'athlete', date_of_birth: null, under_17: true });
  const mum = person('mum', { full_name: 'Mia Parent', role: 'guardian' });
  const report = under18sReport(
    [kid, lou, mum],
    [{ guardian_id: mum.id, athlete_id: kid.id }],
    [],
    [team('t', 'U15')],
    [{ athlete_id: kid.id, data: true, health: true, check_ins_on: true }],
    [{ subject_id: kid.id, views: 3, viewers: 2, last_viewed_at: noon('2026-10-01') }],
    [{ profile_id: lou.id, full_name: null, role: 'athlete', under_18: true, accepted_at: null, accepted_by_name: null, waiting_for_guardian: false } as never],
  );

  it('lists each figure’s athletes, as many as it counts', () => {
    expectCountsMatch(report, ['Record views (12 months)']);
    expect(listed(report, 'No verified parent or guardian')).toEqual(['Lou Child']);
    expect(listed(report, 'No date of birth')).toEqual(['Lou Child']);
    expect(listed(report, 'Full consent given')).toEqual(['Kit Child']);
    expect(listed(report, 'Consent missing')).toEqual(['Lou Child']);
    expect(listed(report, 'Code of conduct to accept')).toEqual(['Lou Child']);
    // Record views counts views; its list is the athletes whose records were opened.
    expect(tile(report, 'Record views (12 months)').value).toBe(3);
    expect(listed(report, 'Record views (12 months)')).toEqual(['Kit Child']);
  });

  it('opens the child’s member page, and leaves both tables to the figures on screen', () => {
    expect(tile(report, 'Athletes under 18').list!.rows.map((r) => r.open)).toEqual([member('kid'), member('lou')]);
    expect(report.sections.every((s) => s.inTiles)).toBe(true);
    expect(report.sections.every((s) => s.rows.every((r) => r.open?.pathname === '/admin/[id]'))).toBe(true);
  });
});

describe('integrity training figures', () => {
  const m = (profile_id: string, status: CourseProgress['members'][number]['status']) => ({
    profile_id,
    full_name: `Sample ${profile_id}`,
    status,
    completed_on: null,
    reviewed_by_name: null,
    reviewed_at: null,
  });
  const report = integrityReport(
    '2026–27',
    [
      { name: 'Safeguarding', due_on: '2026-10-01', members: [m('ali', 'to_do'), m('cara', 'approved')] },
      { name: 'Anti-Doping', due_on: '2026-12-01', members: [m('bo', 'submitted'), m('cara', 'approved')] },
    ],
    '2026-10-18',
  );

  it('lists who must complete one, who is done, who isn’t and who is late', () => {
    expectCountsMatch(report);
    expect(tile(report, 'Courses').list).toBeUndefined();
    expect(listed(report, 'All done')).toEqual(['Sample cara']);
    expect(listed(report, 'Still to finish')).toEqual(['Sample ali', 'Sample bo']);
    expect(listed(report, 'Past a due date')).toEqual(['Sample ali']);
    expect(tile(report, 'All done').list!.rows[0].cells[1]).toBe('All approved');
  });

  it('opens member pages, and keeps each course as its own line on screen', () => {
    expect(tile(report, 'Still to finish').list!.rows[0].open).toEqual(member('ali'));
    expect(report.sections.filter((s) => !s.inTiles).map((s) => s.title)).toEqual(['Safeguarding', 'Anti-Doping']);
    expect(report.sections[1].rows[0].open).toEqual(member('ali'));
  });
});

describe('attendance figures', () => {
  const session = (id: string, team_name: string): AttendanceSessionRow => ({
    id,
    club_wide: false,
    team_id: `t-${team_name}`,
    team_name,
    name: `Training ${id}`,
    held_at: noon('2026-10-06'),
    taken_by_name: null,
  });
  const mark = (session_id: string, profile_id: string, present: boolean, member_name: string | null = null): AttendanceMarkRow => ({
    session_id,
    profile_id,
    present,
    member_name,
  });
  const names = new Map([
    ['amy', 'Amy Sample'],
    ['ben', 'Ben Sample'],
  ]);
  const report = attendanceReport(
    'October',
    'All',
    [session('s1', 'Open A'), session('s2', 'U12')],
    [mark('s1', 'amy', true), mark('s2', 'amy', false), mark('s1', 'ben', false, 'Ben Sample')],
    names,
    {
      rows: [{ id: 'e1', athlete_id: 'amy', from_day: '2026-10-06', to_day: '2026-10-06', category: 'Illness', category_order: 1, reported_as: 'athlete', reported_at: '2026-10-05T02:00:00Z', withdrawn_at: null }],
      marks: [
        { session_id: 's2', athlete_id: 'amy', explained_by: 'e1', reported_late_by: null },
        { session_id: 's1', athlete_id: 'ben', explained_by: null, reported_late_by: null },
      ],
    },
  );

  it('lists sessions, athletes across every group, and each kind of absence', () => {
    expect(listed(report, 'Sessions')).toHaveLength(2);
    expect(tile(report, 'Sessions').list!.rows[0].open).toEqual({ pathname: '/attendance/[id]', params: { id: 's1' } });
    const athletes = tile(report, 'Athletes').list!;
    expect(athletes.rows.map((r) => r.cells)).toEqual([
      ['Amy Sample', '1', '1', '0', '50%', '6 Oct Training s2 (Illness)'],
      ['Ben Sample', '0', '0', '1', '0%', '6 Oct Training s1 (unexplained)'],
    ]);
    expect(athletes.rows[0].open).toEqual(member('amy'));
    // Ben's account is deleted: the name stays on his mark, with no page to open.
    expect(athletes.rows[1].open).toBeUndefined();
    expect(listed(report, 'Reported absences')).toEqual(['Amy Sample']);
    expect(tile(report, 'Explained absences').list!.rows.map((r) => r.cells[0])).toEqual(['Amy Sample']);
    expect(tile(report, 'Unexplained absences').list!.rows.map((r) => r.cells[0])).toEqual(['Ben Sample']);
    expect(tile(report, 'Present').list).toBeUndefined();
    expect(tile(report, 'Attendance').list).toBeUndefined();
  });

  it('keeps each squad and team, and the reasons, as a line, and leaves sessions and absences to the figures', () => {
    expect(report.sections.filter((s) => !s.inTiles && s.only !== 'pdf').map((s) => s.title)).toEqual(['Open A', 'U12', 'Absences by reason']);
    expect(report.sections[0].rows.map((r) => r.open)).toEqual([member('amy'), undefined]);
  });
});

describe('injury figures', () => {
  const injury = (id: string, status: InjuryReportRow['status']): InjuryReportRow => ({
    id,
    athlete_name: `Sample ${id}`,
    athlete_email: null,
    athlete_left_at: null,
    body_area: 'Knee',
    injured_on: '2026-10-01',
    reported_at: noon('2026-10-02'),
    status,
    restrictions: null,
    expected_return: null,
    coach_endorsed_by_name: null,
    cleared_by_name: null,
    cleared_at: null,
    update_count: 0,
    document_count: 0,
    under_18: false,
    concussion: false,
    team_ids: [],
    acceptance: null,
    accepted_by_name: null,
  });
  const report = injuryReport([injury('a', 'injured'), injury('b', 'cleared')], '2026-07-18');

  it('lists the injuries behind each figure, each opening the injury', () => {
    expectCountsMatch(report);
    expect(listed(report, 'Not cleared')).toEqual(['Sample a']);
    expect(listed(report, 'Cleared')).toEqual(['Sample b']);
    expect(tile(report, 'Injuries').list!.rows[0].open).toEqual({ pathname: '/injuries/[id]', params: { id: 'a' } });
    expect(report.sections.every((s) => s.inTiles)).toBe(true);
  });
});

describe('session plan figures', () => {
  const plan = (id: string, team_id: string, team_name: string): SessionPlanReportRow => ({
    id,
    team_id,
    team_name,
    title: `Plan ${id}`,
    session_on: '2026-10-07',
    starts_at: null,
    author_name: 'Sample coach',
    author_position: 'Head Coach',
    run_by: null,
    has_notes: true,
    file_count: 0,
    created_at: noon('2026-10-05'),
    edited_at: null,
  });
  const report = sessionPlanReport('October', 'All', [plan('p1', 't1', 'Open A')], [
    { id: 't1', name: 'Open A' },
    { id: 't2', name: 'U12' },
  ]);

  it('lists every plan, each opening the plan, and the groups that have one', () => {
    expectCountsMatch(report);
    expect(tile(report, 'Plans').list!.rows[0].open).toEqual({ pathname: '/session-plans/[id]', params: { id: 'p1' } });
    expect(listed(report, 'Squads and teams with a plan')).toEqual(['Open A']);
    expect(tile(report, 'Days with a plan').list).toBeUndefined();
    // By squad or team stays a line on screen: it shows the groups with none, in red.
    expect(report.sections.filter((s) => !s.inTiles).map((s) => s.title)).toEqual(['By squad or team']);
  });
});

describe('season KPI figures', () => {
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
    measures: [],
    result: null,
    result_note: null,
    set_by_name: null,
    reviews: [],
    ...extra,
  });
  const report = kpiReport(
    '2026–27',
    [
      row('met', { result: 'met' }),
      row('none', { kpi_id: null, format: null, title: null }),
      row('late', { reviews: [{ name: 'Mid', due_on: '2026-10-01', written: false, confirmed: false }] }),
      row('gone', { left_at: noon('2026-09-01'), result: 'not_met' }),
    ],
    '2026-10-18',
  );
  const people = (label: string) => listed(report, label)!.map((c) => c.split('\n')[0]);

  it('lists the people behind each figure, naming their squad or team', () => {
    expectCountsMatch(report);
    expect(people('Without KPIs')).toEqual(['Sample none']);
    expect(people('With a review overdue')).toEqual(['Sample late']);
    expect(listed(report, 'Without KPIs')![0]).toBe('Sample none\nOpen A · Head Coach');
  });

  it('opens their KPIs in that squad or team, but not for someone who has left', () => {
    const rows = tile(report, 'Coaches and managers').list!.rows;
    expect(rows[0].open).toEqual({ pathname: '/kpis/person', params: { profile: 'met', team: 't1' } });
    expect(rows.find((r) => r.cells[0].startsWith('Sample gone'))!.open).toBeUndefined();
  });
});

describe('medical details check figures', () => {
  const row = (name: string, extra: Partial<MedicalComplianceRow> = {}): MedicalComplianceRow => ({
    athlete_id: name,
    athlete_name: name,
    minor: false,
    has_verified_guardian: false,
    teams: 'Open A',
    has_contacts: true,
    checked_at: noon('2026-03-01'),
    checked_by_name: 'Checker',
    due_on: '2027-03-01',
    status: 'current',
    ...extra,
  });
  const report = medicalCheckReport(
    [
      row('Amy', { status: 'overdue' }),
      row('Bo', { status: 'missing', has_contacts: false }),
      row('Cy', { status: 'due_soon', minor: true }),
      row('Di'),
    ],
    REPORT_DAY,
  );

  it('lists each figure’s athletes, opening their member page', () => {
    expectCountsMatch(report, ['Checked in the last year']);
    expect(listed(report, 'Checked in the last year')).toEqual(['Cy', 'Di']);
    expect(listed(report, 'No emergency contacts')).toEqual(['Bo']);
    expect(listed(report, 'Under 18s with no verified parent')).toEqual(['Cy']);
    expect(tile(report, 'Athletes').list!.rows[0].open).toEqual(member('Amy'));
    // Up to date has no figure of its own, so it stays a line on screen.
    expect(report.sections.filter((s) => !s.inTiles).map((s) => s.title)).toEqual(['Up to date']);
  });
});
