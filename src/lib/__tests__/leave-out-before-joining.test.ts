/**
 * Absences from before an athlete joined a squad or team don't count
 * (docs/specs/attendance.md, ATT-11): `leaveOutBeforeJoining` in
 * src/lib/reports.ts, which the admin Attendance report runs first.
 */
import { setClubTimeZone } from '@/lib/club-time';
import {
  type AbsenceReportRow,
  type AttendanceMarkRow,
  type AttendanceSessionRow,
  leaveOutBeforeJoining,
  type TeamJoinRow,
} from '@/lib/reports';

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn() }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(async () => {}) }));
jest.mock('expo-file-system', () => ({ File: class {}, Paths: { cache: '' } }));

const session = (id: string, day: string, team_id: string | null): AttendanceSessionRow => ({
  id,
  club_wide: team_id === null,
  team_id,
  team_name: team_id ?? 'Whole club',
  name: 'Training',
  // 10:00 UTC is the evening of the same day in Perth.
  held_at: `${day}T10:00:00Z`,
  taken_by_name: null,
});
const mark = (session_id: string, profile_id: string, present: boolean): AttendanceMarkRow => ({
  session_id,
  profile_id,
  present,
});
const absence = (id: string, athlete_id: string, from_day: string, to_day: string): AbsenceReportRow => ({
  id,
  athlete_id,
  from_day,
  to_day,
  category: 'Planned holidays',
  category_order: 0,
  reported_as: 'guardian',
  reported_at: '2026-10-01T02:00:00Z',
  withdrawn_at: null,
});

const SESSIONS = [
  session('s-oct1', '2026-10-01', 'open'),
  session('s-oct8', '2026-10-08', 'open'),
  session('s-oct15', '2026-10-15', 'open'),
  session('u17-oct1', '2026-10-01', 'u17'),
  session('club-oct1', '2026-10-01', null),
];
// Kai joined Open on 8 October and 17 & Under on 20 September; Amy has been
// in Open all along (joined before the period).
const JOINS: TeamJoinRow[] = [
  { athlete_id: 'kai', team_id: 'open', joined_on: '2026-10-08' },
  { athlete_id: 'kai', team_id: 'u17', joined_on: '2026-09-20' },
  { athlete_id: 'amy', team_id: 'open', joined_on: '2026-01-10' },
];

describe('absent marks', () => {
  const MARKS = [
    mark('s-oct1', 'kai', false),
    mark('s-oct8', 'kai', false),
    mark('s-oct15', 'kai', true),
    mark('s-oct1', 'amy', false),
    mark('u17-oct1', 'kai', false),
    mark('club-oct1', 'kai', false),
  ];
  const kept = leaveOutBeforeJoining(SESSIONS, MARKS, [], JOINS, null).marks;

  it('leaves out an absence at a team’s session from before the athlete joined that team', () => {
    expect(kept).not.toContainEqual(mark('s-oct1', 'kai', false));
  });

  it('counts the day they joined, and every session after', () => {
    expect(kept).toContainEqual(mark('s-oct8', 'kai', false));
    expect(kept).toContainEqual(mark('s-oct15', 'kai', true));
  });

  it('goes by each team’s own joining day', () => {
    expect(kept).toContainEqual(mark('u17-oct1', 'kai', false));
  });

  it('leaves an athlete who was there all along, and whole-club sessions, as they are', () => {
    expect(kept).toContainEqual(mark('s-oct1', 'amy', false));
    expect(kept).toContainEqual(mark('club-oct1', 'kai', false));
  });

  it('keeps a present mark from before joining: they came', () => {
    const early = [mark('s-oct1', 'kai', true)];
    expect(leaveOutBeforeJoining(SESSIONS, early, [], JOINS, null).marks).toEqual(early);
  });

  it('leaves an athlete with no joining day for the team (no longer in it) as they are', () => {
    const left = [mark('s-oct1', 'sam', false)];
    expect(leaveOutBeforeJoining(SESSIONS, left, [], JOINS, null).marks).toEqual(left);
  });

  it('reads the session’s day in the club’s time, not UTC', () => {
    // 20:00 UTC on 7 October is 4am on 8 October in Perth: the day Kai joined.
    setClubTimeZone('Australia/Perth');
    const late = [{ ...session('s-late', '2026-10-07', 'open'), held_at: '2026-10-07T20:00:00Z' }];
    expect(leaveOutBeforeJoining(late, [mark('s-late', 'kai', false)], [], JOINS, null).marks).toHaveLength(1);
    setClubTimeZone(null);
  });
});

describe('reported absences', () => {
  const ABSENCES = [
    absence('before', 'kai', '2026-09-01', '2026-09-10'),
    absence('across', 'kai', '2026-09-15', '2026-09-25'),
    absence('after', 'kai', '2026-10-10', '2026-10-12'),
    absence('amy', 'amy', '2026-09-01', '2026-09-02'),
  ];

  it('with every group, goes from the first squad or team the athlete joined', () => {
    const kept = leaveOutBeforeJoining(SESSIONS, [], ABSENCES, JOINS, null).absences;
    expect(kept.map((a) => [a.id, a.from_day, a.to_day])).toEqual([
      ['across', '2026-09-20', '2026-09-25'],
      ['after', '2026-10-10', '2026-10-12'],
      ['amy', '2026-09-01', '2026-09-02'],
    ]);
  });

  it('with chosen groups, goes from the first of those the athlete joined', () => {
    const kept = leaveOutBeforeJoining(SESSIONS, [], ABSENCES, JOINS, new Set(['open'])).absences;
    expect(kept.map((a) => a.id)).toEqual(['after', 'amy']);
  });

  it('leaves the rows it was given unchanged', () => {
    leaveOutBeforeJoining(SESSIONS, [], ABSENCES, JOINS, null);
    expect(ABSENCES[1].from_day).toBe('2026-09-15');
  });

  it('with no joining days, leaves everything in', () => {
    expect(leaveOutBeforeJoining(SESSIONS, [], ABSENCES, [], null).absences).toEqual(ABSENCES);
  });
});
