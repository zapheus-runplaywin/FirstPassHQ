/** Where the change-over to a new season is up to (src/lib/season-steps.ts). */
import { changeover, type SeasonRow } from '@/lib/season-steps';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const row = (season: number, archived = false): SeasonRow => ({ season, archived, squad_count: 2, team_count: 1 });

const states = (seasons: SeasonRow[], toPlace: number | null = null) =>
  changeover(seasons, toPlace, 'squad')!.steps.map((s) => [s.key, s.state, s.status]);

describe('the change-over', () => {
  it('has nothing to show a club with no season running', () => {
    expect(changeover([], null, 'squad')).toBeNull();
    expect(changeover([row(2025, true)], null, 'squad')).toBeNull();
  });

  it('is always the same three steps, in order', () => {
    expect(changeover([row(2026)], null, 'squad')!.steps.map((s) => s.title)).toEqual([
      'Start the new season',
      'Place returning members',
      'Archive the season before',
    ]);
  });

  describe('with one season running', () => {
    it('is the next one, not yet started', () => {
      const c = changeover([row(2026), row(2025, true)], null, 'squad')!;
      expect([c.from, c.to, c.started]).toEqual([2026, 2027, false]);
      expect(c.summary).toBe('0 of 3 done');
      expect(states([row(2026)])).toEqual([
        ['start', 'next', 'Next'],
        ['place', 'later', null],
        ['archive', 'later', null],
      ]);
    });

    it('says what starting does, under that step only', () => {
      const [start, place, archive] = changeover([row(2026)], null, 'squad')!.steps;
      expect(start.detail).toBe(
        'Creates empty 2027–28 squads with the same names and squad calendars as 2026–27. Nobody is moved, and 2026–27 keeps running.',
      );
      expect([place.detail, archive.detail]).toEqual([null, null]);
    });

    it('ignores who is still to place: there is nowhere to place them yet', () => {
      expect(states([row(2026)], 12)).toEqual(states([row(2026)]));
      expect(states([row(2026)], 0)).toEqual(states([row(2026)]));
    });

    it('talks about teams in a club without squads', () => {
      expect(changeover([row(2026)], null, 'team')!.steps[0].detail).toBe(
        'Creates empty 2027–28 teams with the same names and team calendars as 2026–27. Nobody is moved, and 2026–27 keeps running.',
      );
    });
  });

  describe('with last season still running beside the new one', () => {
    const both = [row(2027), row(2026), row(2025, true)];

    it('is under way, whatever order the seasons come in', () => {
      for (const seasons of [both, [...both].reverse()]) {
        const c = changeover(seasons, 5, 'squad')!;
        expect([c.from, c.to, c.started]).toEqual([2026, 2027, true]);
      }
    });

    it('counts who is still to place, and says where to place them', () => {
      expect(states(both, 12)).toEqual([
        ['start', 'done', 'Done'],
        ['place', 'next', '12 not placed yet'],
        ['archive', 'later', null],
      ]);
      const c = changeover(both, 12, 'squad')!;
      expect(c.summary).toBe('1 of 3 done');
      expect(c.steps[1].detail).toBe(
        'Open each 2027–28 squad below and pick who’s coming back from 2026–27. Anyone not coming back stays unplaced.',
      );
      expect(c.steps[2].detail).toBeNull();
    });

    it('says Next while the count isn’t known', () => {
      expect(states(both, null)[1]).toEqual(['place', 'next', 'Next']);
    });

    it('moves on to archiving once everyone is placed', () => {
      expect(states(both, 0)).toEqual([
        ['start', 'done', 'Done'],
        ['place', 'done', 'Everyone placed'],
        ['archive', 'next', 'Next'],
      ]);
      const c = changeover(both, 0, 'team')!;
      expect(c.summary).toBe('2 of 3 done');
      expect(c.steps[1].detail).toBeNull();
      expect(c.steps[2].detail).toBe(
        'Once 2026–27 has finished, archive it below. Its teams leave everyone’s tabs, and nothing is deleted.',
      );
    });
  });

  it('starts over for the season after once the old one is archived', () => {
    const c = changeover([row(2027), row(2026, true)], 0, 'squad')!;
    expect([c.from, c.to, c.started]).toEqual([2027, 2028, false]);
    expect(c.summary).toBe('0 of 3 done');
  });
});
