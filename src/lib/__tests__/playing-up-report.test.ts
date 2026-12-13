/**
 * The playing up report (docs/specs/playing-up.md, PLAY-7): every ask with
 * its answer, who gave it, how long it took and whether it went to the
 * admins, and every athlete brought in without an ask.
 */
import { setClubTimeZone } from '@/lib/club-time';
import type { PlayUpReportLine } from '@/lib/playing-up';
import { askOutcome, playUpReport, waitLabel } from '@/lib/reports';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn(), useFeature: jest.fn() }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(async () => {}) }));
jest.mock('expo-file-system', () => ({ File: class {}, Paths: { cache: 'file:///cache' } }));

// Set before the describe blocks build their reports.
setClubTimeZone('Australia/Perth');
afterAll(() => setClubTimeZone(null));

function line(over: Partial<PlayUpReportLine>): PlayUpReportLine {
  return {
    id: 'p1',
    fixture_id: 'f1',
    game_day: '2026-12-19',
    opponent: 'Wildcats',
    competition: 'Winter League',
    team: 'Open',
    from_team: '21 & Under',
    athlete_id: 'a1',
    athlete: 'Kai Senior',
    asked: true,
    asked_by: 'Casey Coach',
    asked_at: '2026-12-15T02:00:00Z',
    escalates_at: '2026-12-16T02:00:00Z',
    answer: null,
    answered_by: null,
    answered_at: null,
    answered_by_admin: false,
    went_to_admins: false,
    ended: null,
    ended_by: null,
    ended_at: null,
    played: null,
    ...over,
  };
}

const stat = (report: ReturnType<typeof playUpReport>, label: string) =>
  report.stats?.find((s) => s.label === label);

describe('playUpReport', () => {
  const lines = [
    line({ id: 'released', answer: 'released', answered_by: 'Morgan Coach', answered_at: '2026-12-15T05:00:00Z', played: true }),
    line({ id: 'kept', athlete: 'Riley Reserve', answer: 'declined', answered_by: 'Alex Admin', answered_by_admin: true, answered_at: '2026-12-16T03:00:00Z', went_to_admins: true }),
    line({ id: 'waiting', athlete: 'Sam Spare', went_to_admins: true }),
    line({ id: 'back', athlete: 'Riley Reserve', ended: 'taken_back', ended_by: 'Casey Coach', ended_at: '2026-12-15T03:00:00Z' }),
    line({ id: 'direct', asked: false, asked_by: 'Alex Admin', escalates_at: null, ended: 'taken_off', ended_by: 'Alex Admin', ended_at: '2026-12-15T04:00:00Z' }),
  ];
  const report = playUpReport('2026–27', lines);

  it('counts asks by how they ended, and those brought in without one', () => {
    expect(stat(report, 'Asks')?.value).toBe(4);
    expect(stat(report, 'Released')?.value).toBe(1);
    expect(stat(report, 'Kept by their head coach')?.value).toBe(1);
    expect(stat(report, 'Not answered')?.value).toBe(1);
    expect(stat(report, 'Went to the admins')?.value).toBe(2);
    expect(stat(report, 'Taken back')?.value).toBe(1);
    expect(stat(report, 'Brought in without an ask')?.value).toBe(1);
  });

  it('gives the middle time to answer', () => {
    // 3 hours and 25 hours: the middle of two is the shorter.
    expect(stat(report, 'Typical time to answer')?.value).toBe('3 h');
  });

  it('names who asked and who answered, in club time, and flags asks that went to the admins', () => {
    const kept = stat(report, 'Kept by their head coach')?.list?.rows[0];
    expect(kept?.cells[1]).toBe('Riley Reserve\n21 & Under to Open');
    expect(kept?.cells[2]).toBe('Casey Coach\nTue, Dec 15, 2026 10:00');
    expect(kept?.cells[3]).toBe('Kept\nAlex Admin (admin), Wed, Dec 16, 2026 11:00');
    expect(kept?.cells[4]).toBe('25 h');
    expect(kept?.cells[5]).toBe('Yes');
    expect(kept?.flag).toBe(true);
    expect(kept?.open).toEqual({ pathname: '/admin/[id]', params: { id: 'a1' } });
    const released = stat(report, 'Released')?.list?.rows[0];
    expect(released?.cells[6]).toBe('Played');
    expect(released?.flag).toBe(false);
    expect(stat(report, 'Not answered')?.list?.rows[0].flag).toBe(true);
    expect(stat(report, 'Taken back')?.list?.rows[0].cells[3]).toBe('Taken back\nCasey Coach, Tue, Dec 15, 2026 11:00');
  });

  it('lists who was brought in without an ask, and who took them off', () => {
    const row = stat(report, 'Brought in without an ask')?.list?.rows[0];
    expect(row?.cells[2]).toBe('Alex Admin\nTue, Dec 15, 2026 10:00');
    expect(row?.cells[3]).toBe('Alex Admin, Tue, Dec 15, 2026 12:00');
    expect(row?.cells[4]).toBe('-');
  });

  it('prints both tables in the PDF', () => {
    expect(report.sections.map((s) => [s.title, s.rows.length])).toEqual([
      ['Asks', 4],
      ['Brought in without an ask', 1],
    ]);
    expect(playUpReport('2026–27', []).sections[0].empty).toBe('No asks this season.');
    expect(stat(playUpReport('2026–27', []), 'Typical time to answer')?.value).toBe('-');
  });
});

describe('askOutcome and waitLabel', () => {
  it('says where an ask ended up', () => {
    expect(askOutcome(line({ answer: 'released', ended: 'taken_off' }))).toBe('Released, then taken off');
    expect(askOutcome(line({}))).toBe('Not answered');
  });

  it('says how long an answer took', () => {
    expect(waitLabel('2026-12-15T02:00:00Z', '2026-12-15T02:40:00Z')).toBe('40 min');
    expect(waitLabel('2026-12-15T02:00:00Z', '2026-12-18T02:00:00Z')).toBe('3 days');
  });
});
