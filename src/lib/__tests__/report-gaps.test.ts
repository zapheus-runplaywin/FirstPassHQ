/**
 * What the admin reports left out, found in the review of 22 December 2026:
 * people in safeguarding posts, squads and teams with no attendance taken, the
 * code of conduct, the registers' PDFs, the squad and team summary, and the
 * season's first day.
 */
import type { Report, ReportSection } from '@/lib/pdf';
import type { ConflictRow, RegisterPolicy } from '@/lib/registers';
import { groupSection, inScope, WHOLE_CLUB, type ReportScope } from '@/lib/report-groups';
import {
  attendanceReport,
  conductReport,
  conflictRegisterReport,
  injuryReport,
  integrityReport,
  localDay,
  medicalCheckReport,
  policyRegisterReport,
  under18sReport,
  wwccReport,
  type ConductReportRow,
  type Placement,
} from '@/lib/reports';
import type { MedicalComplianceRow } from '@/lib/medical';
import { memberMatchesFilters, NO_FILTERS } from '@/lib/member-filters';
import { memberMatchesTodo } from '@/lib/member-todos';
import { needsWwcc, safetyIssues } from '@/lib/safety';
import { seasonStartDay } from '@/lib/season-start';
import type { InjuryReportRow } from '@/lib/types';

import { NO_CHECK, noon, person, REPORT_DAY } from '../../__tests__/helpers/report-fixtures';

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn(), useFeature: jest.fn() }));

beforeEach(() => {
  jest.useFakeTimers({ now: REPORT_DAY });
});
afterEach(() => {
  jest.useRealTimers();
});

const stat = (report: Report, label: string) => report.stats?.find((s) => s.label === label);
const section = (report: Report, title: string) => report.sections.find((s) => s.title === title) as ReportSection;
const lines = (s: ReportSection) => Object.fromEntries(s.rows.map((r) => [r.cells[0], r.cells.slice(1)]));
const red = (s: ReportSection) => s.rows.filter((r) => r.flag).map((r) => r.cells[0]);

const place = (profile_id: string, team_id: string, team_role: Placement['team_role'] = 'athlete'): Placement => ({
  profile_id,
  team_id,
  team_role,
});
// A squad with two teams named from it, and a team on its own.
const SQUAD = { id: 'sq', name: '17 & Under Squad', teamIds: ['sq', 'ta', 'tb'] };
const TEAM_A = { id: 'ta', name: '17 & Under A', teamIds: ['ta'] };
const TEAM_B = { id: 'tb', name: '17 & Under B', teamIds: ['tb'] };
const OPEN = { id: 'op', name: 'Open', teamIds: ['op'] };
const GROUPS = [SQUAD, TEAM_A, TEAM_B, OPEN];
const everyone = (placements: Placement[]): ReportScope => ({ label: null, groups: GROUPS, placements });
const only = (groups: typeof GROUPS, placements: Placement[]): ReportScope => ({
  label: groups[0].name,
  groups,
  placements,
});

describe('the squads and teams a report covers', () => {
  const placements = [place('amy', 'ta'), place('ben', 'op'), place('amy', 'sq')];

  it('covers everyone for the whole club, and a squad’s teams with the squad', () => {
    expect(inScope(WHOLE_CLUB)('nobody')).toBe(true);
    const covers = inScope(only([SQUAD, TEAM_A, TEAM_B], placements));
    expect([covers('amy'), covers('ben'), covers(null)]).toEqual([true, false, false]);
  });

  it('counts a member once in each group they’re in, and a last line has whoever is in none', () => {
    const people = [
      { id: 'amy', bad: true, places: ['ta', 'sq'] },
      { id: 'ben', bad: false, places: ['op'] },
      { id: 'cal', bad: true, places: [] },
      { id: 'dee', bad: false, places: ['last-season'] },
    ];
    const summary = groupSection(everyone([]), people, (p) => p.places, 'People', [
      { label: 'Bad', counts: (p) => p.bad, problem: true },
    ])!;
    expect(lines(summary)).toEqual({
      '17 & Under Squad': ['1', '1'],
      '17 & Under A': ['1', '1'],
      '17 & Under B': ['0', '0'],
      Open: ['1', '0'],
      'Not in a squad or team': ['2', '1'],
    });
    expect(red(summary)).toEqual(['17 & Under Squad', '17 & Under A', 'Not in a squad or team']);
    expect(summary.note).toContain('Red: at least one bad.');
  });

  it('has no summary for a club with no squads or teams', () => {
    expect(groupSection(WHOLE_CLUB, [], () => [], 'People', [])).toBeNull();
  });
});

describe('people in a safeguarding post (SG-1)', () => {
  const parent = person('pia', { full_name: 'Pia Parent', role: 'guardian', ...NO_CHECK });
  const other = person('oli', { full_name: 'Oli Parent', role: 'guardian', ...NO_CHECK });
  const excused = person('kit', {
    full_name: 'Kit Committee',
    role: 'committee',
    ...NO_CHECK,
    wwcc_exempt_reason: 'Never with children',
  });
  const posts = [
    { profile_id: 'pia', post: 'child_safety_officer' },
    { profile_id: 'pia', post: 'complaints_manager' },
    { profile_id: 'kit', post: 'wwc_officer' },
  ];
  const report = wwccReport([parent, other, excused], [], [], [], [], [], null, [], null, [], null, posts);

  it('need a check whatever their role, even when excused from one', () => {
    expect([needsWwcc(parent), needsWwcc(parent, true), needsWwcc(excused), needsWwcc(excused, true)]).toEqual([
      false, true, false, true,
    ]);
  });

  it('are in the checks report with the posts they hold, and nobody else is', () => {
    const missing = stat(report, 'Missing')!;
    expect(missing.value).toBe(2);
    expect(missing.list!.rows.map((r) => [r.cells[0], r.cells[3], r.flag])).toEqual([
      ['Kit Committee', 'Committee\nWWC Registration Officer', true],
      ['Pia Parent', expect.stringContaining('Child Safety Officer\nComplaints Manager'), true],
    ]);
    expect(stat(report, 'Exempt with a reason')!.value).toBe(0);
  });

  it('are behind the to-do, the member list’s lines and its filters', () => {
    const context = { hasVerifiedGuardian: false, today: '2026-10-18' };
    expect(memberMatchesTodo('wwcc', parent, context)).toBe(false);
    expect(memberMatchesTodo('wwcc', parent, { ...context, holdsPost: true })).toBe(true);
    expect(safetyIssues(parent, false)).toEqual([]);
    expect(safetyIssues(parent, false, null, null, true)).toHaveLength(1);
    const missing = { ...NO_FILTERS, status: ['check-missing' as const] };
    expect(memberMatchesFilters(parent, missing, { groupIds: [], needsChecking: false })).toBe(false);
    expect(memberMatchesFilters(parent, missing, { groupIds: [], needsChecking: false, holdsPost: true })).toBe(true);
  });
});

describe('each report’s squad and team summary', () => {
  it('Working With Children Checks: narrows every list to the chosen groups', () => {
    const cas = person('cas', { full_name: 'Cas Coach', ...NO_CHECK });
    const dan = person('dan', { full_name: 'Dan Coach' });
    const placements = [place('cas', 'ta', 'coach'), place('dan', 'op', 'coach')];
    const standDown = (profile_id: string) => ({
      id: profile_id, profile_id, member_name: profile_id, reason: 'other' as const, note: null,
      started_at: noon('2026-09-01'), started_by_name: null, lifted_at: null, lifted_by_name: null, lift_note: null,
    });
    const build = (scope: ReportScope) =>
      wwccReport([cas, dan], placements, [], [standDown('cas'), standDown('dan')] as never, [], [], null, [], null, [], null, [], scope);
    const all = build(everyone(placements));
    expect(lines(section(all, 'By squad or team'))).toEqual({
      '17 & Under Squad': ['1', '1', '0', '0', '0'],
      '17 & Under A': ['1', '1', '0', '0', '0'],
      '17 & Under B': ['0', '0', '0', '0', '0'],
      Open: ['1', '0', '0', '0', '0'],
    });
    const open = build(only([OPEN], placements));
    expect(open.subtitle).toContain('in Open.');
    expect(stat(open, 'Need a check')!.list!.rows.map((r) => r.cells[0])).toEqual(['Dan Coach']);
    expect(stat(open, 'Stood down now')!.value).toBe(1);
  });

  it('Under 18s: puts a group with an unprotected child in red', () => {
    const amy = person('amy', { role: 'athlete', date_of_birth: '2012-03-04', ...NO_CHECK });
    const ben = person('ben', { role: 'athlete', date_of_birth: '2012-03-04', ...NO_CHECK });
    const mum = person('mum', { role: 'guardian', ...NO_CHECK });
    const placements = [place('amy', 'ta'), place('ben', 'op')];
    const links = [{ guardian_id: 'mum', athlete_id: 'amy' }];
    const all = under18sReport([amy, ben, mum], links, placements, [], [], [], [], everyone(placements));
    expect(red(section(all, 'By squad or team'))).toEqual(['Open']);
    const chosen = under18sReport([amy, ben, mum], links, placements, [], [], [], [], only([TEAM_A], placements));
    expect(chosen.subtitle).toBe('Approved members under 18 in 17 & Under A today');
    // The parent isn't in the team, and still counts for their child.
    expect(stat(chosen, 'With a verified parent or guardian')!.value).toBe(1);
    expect(stat(chosen, 'Athletes under 18')!.value).toBe(1);
  });

  it('Integrity training: counts the chosen groups’ members in every course', () => {
    const member = (profile_id: string, status: 'to_do' | 'approved') => ({
      profile_id, full_name: profile_id, status, completed_on: null, reviewed_by_name: null, reviewed_at: null,
    });
    const courses = [{ name: 'Induction', due_on: '2026-10-01', members: [member('amy', 'to_do'), member('ben', 'approved')] }];
    const placements = [place('amy', 'ta'), place('ben', 'op')];
    const all = integrityReport('2026–27', courses, '2026-10-18', everyone(placements));
    expect(lines(section(all, 'By squad or team'))['17 & Under Squad']).toEqual(['1', '0', '1', '1']);
    expect(red(section(all, 'By squad or team'))).toEqual(['17 & Under Squad', '17 & Under A']);
    const open = integrityReport('2026–27', courses, '2026-10-18', only([OPEN], placements));
    expect(stat(open, 'Members who must complete one')!.value).toBe(1);
    expect(section(open, 'Induction').note).toContain('1 of 1 approved');
  });

  it('Injuries: goes by the groups on each injury', () => {
    const injury = (id: string, team_ids: string[], extra: Partial<InjuryReportRow> = {}): InjuryReportRow => ({
      id, athlete_name: id, athlete_email: null, athlete_left_at: null, body_area: 'Ankle', injured_on: '2026-10-01',
      reported_at: noon('2026-10-02'), status: 'injured', restrictions: null, expected_return: null,
      coach_endorsed_by_name: null, cleared_by_name: null, cleared_at: null, update_count: 0, document_count: 0,
      under_18: false, concussion: false, team_ids, acceptance: null, accepted_by_name: null, ...extra,
    });
    const rows = [injury('a', ['ta'], { concussion: true, under_18: true }), injury('b', ['op'], { status: 'cleared' }), injury('c', [])];
    const summary = section(injuryReport(rows, '2026-07-18', [], false, everyone([])), 'By squad or team');
    expect(lines(summary)).toMatchObject({
      '17 & Under Squad': ['1', '1', '1', '1', '0'],
      Open: ['1', '0', '0', '0', '0'],
      'Not in a squad or team': ['1', '1', '0', '0', '0'],
    });
    // An injury isn't a failing of the group's.
    expect(red(summary)).toEqual([]);
  });
});

describe('squads and teams with no attendance taken (ATT-8)', () => {
  const session = (id: string, team_id: string | null, held: string) => ({
    id, club_wide: !team_id, team_id, team_name: team_id ?? '', name: 'Training', held_at: noon(held), taken_by_name: null,
  });
  const mark = (session_id: string, present: boolean) => ({ session_id, profile_id: 'amy', present, member_name: null });
  const report = attendanceReport(
    'p', 'g',
    [session('1', 'ta', '2026-10-01'), session('2', 'ta', '2026-10-08'), session('3', null, '2026-10-09')],
    [mark('1', true), mark('2', false)],
    new Map([['amy', 'Amy']]), { rows: [], marks: [] }, GROUPS,
  );

  it('lists every squad and team, with the ones nobody took in red', () => {
    const taken = section(report, 'By squad or team');
    expect(lines(taken)).toEqual({
      // The squad has no register of its own, but its team does, so it isn't a gap.
      '17 & Under Squad': ['0', 'Taken by its teams', ''],
      '17 & Under A': ['2', localDay(noon('2026-10-08')), '50%'],
      '17 & Under B': ['0', 'None taken', ''],
      Open: ['0', 'None taken', ''],
    });
    expect(red(taken)).toEqual(['17 & Under B', 'Open']);
  });

  it('counts them in a figure that opens them', () => {
    const none = stat(report, 'Squads and teams with none taken')!;
    expect(none.value).toBe(2);
    expect(none.list!.rows.map((r) => r.cells[0])).toEqual(['17 & Under B', 'Open']);
  });

  it('leaves both out when only whole-club events are chosen', () => {
    const club = attendanceReport('p', 'g', [], [], new Map(), { rows: [], marks: [] }, []);
    expect(stat(club, 'Squads and teams with none taken')).toBeUndefined();
    expect(section(club, 'By squad or team')).toBeUndefined();
  });
});

describe('the code of conduct report (REG-2)', () => {
  const row = (id: string, extra: Partial<ConductReportRow> = {}): ConductReportRow => ({
    profile_id: id, full_name: id, role: 'coach', under_18: false, accepted_at: null, accepted_by_name: null,
    accepted_for_child: false, policy_version: null, waiting_for_guardian: false, ...extra,
  });
  const rows = [
    row('Cas'),
    row('Dan', { accepted_at: noon('2026-06-01'), accepted_by_name: 'Dan', policy_version: '2' }),
    row('Amy', { role: 'athlete', under_18: true, accepted_at: noon('2026-06-02'), accepted_by_name: 'Pia', accepted_for_child: true, policy_version: '2' }),
    row('Ben', { role: 'athlete', under_18: true, waiting_for_guardian: true }),
  ];

  it('has adults and under 18s, with who accepted, when and which version', () => {
    const report = conductReport('2026–27', rows, true);
    expect(report.stats!.map((s) => [s.label, s.value, s.list!.rows.length])).toEqual([
      ['Members asked', 4, 4], ['Accepted', 2, 2], ['Still to accept', 2, 2], ['Waiting for a verified parent', 1, 1],
    ]);
    expect(section(report, 'Accepted').rows.map((r) => r.cells)).toEqual([
      ['Amy', 'Athlete', 'Yes', localDay(noon('2026-06-02')), 'Pia (parent or guardian)', '2'],
      ['Dan', 'Coach', '', localDay(noon('2026-06-01')), 'Dan', '2'],
    ]);
    expect(section(report, 'Still to accept').rows.map((r) => [r.cells[0], r.cells[3], r.flag])).toEqual([
      ['Ben', 'Waiting for a verified parent or guardian', true], ['Cas', 'Not yet', true],
    ]);
  });

  it('an earlier season has who accepted, and says who didn’t isn’t kept', () => {
    const report = conductReport('2025–26', rows.filter((r) => r.accepted_at), false);
    expect(report.stats!.map((s) => s.label)).toEqual(['Accepted']);
    expect(section(report, 'Still to accept')).toBeUndefined();
    expect(report.footnote).toContain('isn’t kept');
  });

  it('sums up and narrows to squads and teams', () => {
    const placements = [place('Cas', 'ta', 'coach'), place('Dan', 'op', 'coach')];
    const all = conductReport('2026–27', rows, true, everyone(placements));
    expect(red(section(all, 'By squad or team'))).toEqual(['17 & Under Squad', '17 & Under A', 'Not in a squad or team']);
    expect(stat(conductReport('2026–27', rows, true, only([OPEN], placements)), 'Members asked')!.value).toBe(1);
  });

  it('says nobody is asked while the club doesn’t ask', () => {
    expect(section(conductReport('2026–27', [], true), 'Still to accept').empty).toBe('Nobody is asked to accept it.');
  });
});

describe('the registers as PDFs', () => {
  const policy = (id: string, extra: Partial<RegisterPolicy> = {}): RegisterPolicy => ({
    id, title: id, owner_id: 'o', owner_name: 'Olive Owner', version: '1', link: 'https://example.com', review_on: '2027-06-01',
    notes: null, last_reviewed_at: noon('2026-06-01'), last_reviewed_by_name: 'Olive Owner', updated_at: noon('2026-06-01'), ...extra,
  });

  it('policies: soonest review first, with overdue and ownerless ones in red', () => {
    const report = policyRegisterReport(
      [policy('Privacy'), policy('Conduct', { review_on: '2026-10-01' }), policy('Safety', { review_on: '2026-11-01', owner_id: null, owner_name: null, last_reviewed_at: null })],
      '2026-10-18',
    );
    expect(report.stats!.map((s) => s.value)).toEqual([3, 1, 1, 1]);
    expect(report.sections[0].rows.map((r) => [r.cells[0], r.cells[2], r.cells[4], r.cells[5], !!r.flag])).toEqual([
      ['Conduct', 'Olive Owner', 'Overdue for review', `${localDay(noon('2026-06-01'))}\nby Olive Owner`, true],
      ['Safety', 'Nobody yet', 'Due within 30 days', 'Never', true],
      ['Privacy', 'Olive Owner', 'Up to date', `${localDay(noon('2026-06-01'))}\nby Olive Owner`, false],
    ]);
  });

  it('conflicts: what was declared, and this season who still has to', () => {
    const entry = (name: string, extra: Partial<ConflictRow>): ConflictRow => ({
      profile_id: name, name, roles: ['committee'], declared: true, has_conflict: false, details: null,
      declared_at: noon('2026-06-01'), changed_by_name: null, ...extra,
    });
    const rows = [
      entry('Cal', { has_conflict: true, details: 'Child trials for Open', changed_by_name: 'Alex Admin' }),
      entry('Dee', {}),
      entry('Eve', { declared: false, declared_at: null }),
    ];
    const report = conflictRegisterReport('2026–27', rows, true);
    expect(report.stats!.map((s) => s.value)).toEqual([1, 1, 1]);
    expect(section(report, 'Declared a conflict').rows[0].cells).toEqual([
      'Cal', 'Committee', 'Child trials for Open', `${localDay(noon('2026-06-01'))}\nchanged by Alex Admin`,
    ]);
    expect(red(section(report, 'Still to declare'))).toEqual(['Eve']);
    const earlier = conflictRegisterReport('2025–26', rows.slice(0, 2), false);
    expect(section(earlier, 'Still to declare')).toBeUndefined();
    expect(earlier.footnote).toContain('isn’t kept');
  });
});

describe('the season’s first day', () => {
  it.each([
    ['a season under way', 2026, 5, '2026-12-22', '2026-05-01'],
    ['a club that starts in September', 2026, 9, '2026-12-22', '2026-09-01'],
    ['on its first day', 2026, 5, '2026-05-01', '2026-05-01'],
    ['next season’s squads set up early', 2027, 5, '2026-12-22', '2026-05-01'],
  ])('%s', (_, season, month, today, start) => {
    expect(seasonStartDay(season, month, today)).toBe(start);
  });
});

it('the medical checks report puts an athlete with no emergency contacts in red', () => {
  const athlete = (id: string, has_contacts: boolean) =>
    ({
      athlete_id: id, athlete_name: id, teams: null, minor: false, has_verified_guardian: false, has_contacts,
      checked_at: noon('2026-09-01'), checked_by_name: id, due_on: '2027-09-01', status: 'current',
    }) as MedicalComplianceRow;
  const report = medicalCheckReport([athlete('Amy', true), athlete('Ben', false)]);
  expect(red({ ...stat(report, 'Athletes')!.list!, title: '' })).toEqual(['Ben']);
});
