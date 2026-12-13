/**
 * The season's community hours report (docs/specs/community-hours.md, CH-19):
 * every athlete against their target and the season's opportunities in
 * numbers, with no logs and no names on an opportunity.
 */
import type { CommunityHoursProgress } from '@/lib/community-hours';
import { communityHoursReport } from '@/lib/community-hours-report';
import type { OpportunityReportRow } from '@/lib/community-opportunities';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useFeature: jest.fn(), useClub: jest.fn() }));

const athlete = (extra: Partial<CommunityHoursProgress> = {}): CommunityHoursProgress => ({
  profile_id: 'kai',
  full_name: 'Kai Senior',
  is_child: false,
  groups: 'Open Squad, Open A',
  target_hours: 4,
  extra_hours: 0,
  approved_hours: 4,
  pending_hours: 0,
  ...extra,
});

const row = (extra: Partial<OpportunityReportRow> = {}): OpportunityReportRow => ({
  id: 'o1',
  title: 'Junior clinic helpers',
  place: 'Club courts',
  day: '2026-10-11',
  hours: 2,
  places: 3,
  outside: false,
  cancelled: false,
  ended: true,
  signed_up: 3,
  waiting: 1,
  came: 2,
  absent: 1,
  unconfirmed: 0,
  ...extra,
});

const athletes = [
  athlete(),
  athlete({ profile_id: 'jordan', full_name: 'Jordan Junior', is_child: true, approved_hours: 1, pending_hours: 2 }),
  athlete({ profile_id: 'ash', full_name: 'Ash Extra', extra_hours: 6, approved_hours: 5.5 }),
];
const opportunities = [
  row(),
  row({ id: 'o2', title: 'Canteen', ended: true, came: 1, absent: 0, unconfirmed: 2, signed_up: 3, waiting: 0, places: null }),
  row({ id: 'o3', title: 'Working bee', ended: false, came: 0, absent: 0, signed_up: 1, waiting: 0, outside: true }),
  row({ id: 'o4', title: 'Fun run', cancelled: true, came: 0, absent: 0 }),
];

const report = () => communityHoursReport('2026–27', 'AUS team', athletes, opportunities);
const stat = (label: string) => report().stats!.find((s) => s.label === label)!;

describe('the community hours report', () => {
  it('names the season', () => {
    expect(report().title).toBe('Community hours');
    expect(report().subtitle).toBe('Athletes’ hours and opportunities for 2026–27');
  });

  it('counts athletes, who reached their target and who has more to do', () => {
    expect(stat('Athletes').value).toBe(3);
    expect(stat('Reached their target').value).toBe(1);
    expect(stat('Reached their target').list!.rows.map((r) => r.cells[0])).toEqual(['Kai Senior']);
    expect(stat('Still to do').value).toBe(2);
  });

  it('adds up approved and waiting hours', () => {
    expect(stat('Hours approved').value).toBe('10.5');
    expect(stat('Hours waiting').value).toBe('2');
  });

  it('marks under 18s, shows extra hours with the club’s label and flags who is short', () => {
    const [kai, jordan, ash] = report().sections[0].rows;
    expect(kai.flag).toBe(false);
    expect(kai.cells[5]).toBe('Reached');
    expect(jordan.cells[0]).toBe('Jordan Junior\nUnder 18');
    expect(jordan.flag).toBe(true);
    expect(jordan.cells[5]).toBe('3');
    expect(ash.cells[2]).toBe('10\n4 + 6 AUS team');
    expect(ash.cells[5]).toBe('4.5');
  });

  it('opens an athlete’s own page from their row', () => {
    expect(report().sections[0].rows[0].open).toEqual({
      pathname: '/community-hours/person',
      params: { profile: 'kai' },
    });
  });

  it('counts opportunities, and the finished ones with who came still to confirm', () => {
    expect(stat('Opportunities').value).toBe(4);
    expect(stat('Who came to confirm').value).toBe(1);
    expect(stat('Who came to confirm').list!.rows.map((r) => r.cells[0])).toEqual(['Canteen\nClub courts']);
  });

  it('gives hours only for who came, and none for a cancelled one', () => {
    // 2 came × 2 hours + 1 came × 2 hours.
    expect(stat('Hours from opportunities').value).toBe('6');
    const cancelled = report().sections[1].rows[3];
    expect(cancelled.cells[1]).toMatch(/\nCancelled$/);
    expect(cancelled.cells[4]).toBe('');
    expect(cancelled.cells[5]).toBe('');
    expect(cancelled.flag).toBe(false);
  });

  it('says places taken, the waiting list, who came and who didn’t in numbers only', () => {
    const [clinic, canteen, bee] = report().sections[1].rows;
    expect(clinic.cells[3]).toBe('3 of 3 taken\n1 waiting');
    expect(clinic.cells[4]).toBe('2 came\n1 didn’t');
    expect(clinic.flag).toBe(false);
    expect(canteen.cells[3]).toBe('3 taken');
    expect(canteen.cells[4]).toBe('1 came\n2 to confirm');
    expect(canteen.flag).toBe(true);
    expect(bee.cells[0]).toBe('Working bee\nClub courts\nRun outside the club');
    expect(bee.cells[4]).toBe('Not yet');
    expect(bee.open).toEqual({ pathname: '/community-hours/opportunity', params: { id: 'o3' } });
  });

  it('carries no names on an opportunity', () => {
    const text = JSON.stringify(report().sections[1]);
    for (const a of athletes) expect(text).not.toContain(a.full_name);
  });

  it('says so when there is nothing yet', () => {
    const empty = communityHoursReport('2026–27', 'Extra', [], []);
    expect(empty.sections[0].empty).toBe('No athletes.');
    expect(empty.sections[1].empty).toBe('No opportunities posted this season.');
    expect(empty.stats!.find((s) => s.label === 'Hours approved')!.value).toBe('0');
  });
});

// CH-22: once coaches or managers have community hours, the report says members.
describe('the report once coaches or managers have hours', () => {
  const members = () => communityHoursReport('2026–27', 'AUS team', athletes, opportunities, true);

  it('says members, not athletes', () => {
    const r = members();
    expect(r.subtitle).toBe('Members’ hours and opportunities for 2026–27');
    expect(r.stats!.map((s) => s.label)).toContain('Members');
    expect(r.stats!.map((s) => s.label)).not.toContain('Athletes');
    expect(r.sections![0].title).toBe('Members');
    expect(r.sections![0].columns[0].label).toBe('Member');
  });

  it('still says athletes by default', () => {
    expect(report().subtitle).toBe('Athletes’ hours and opportunities for 2026–27');
    expect(report().sections![0].columns[0].label).toBe('Athlete');
  });
});
