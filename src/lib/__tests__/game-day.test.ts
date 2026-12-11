/**
 * Picking today's game for the game day card, and the words on it
 * (src/lib/game-day.ts; GAME-9 to GAME-11).
 */
import type { CalendarEvent } from '@/lib/calendar';
import { setClubTimeZone } from '@/lib/club-time';
import {
  arriveBy,
  countdown,
  fixtureIdOf,
  gameDayOf,
  parseScore,
  phaseOf,
  scoreLine,
  shownScore,
} from '@/lib/game-day';

const TEAM = 't1';
// 8 am in Perth on Saturday 12 December 2026.
const NOW = new Date('2026-12-12T00:00:00Z');
const at = (iso: string) => new Date(iso);

function event(id: string, start: string, minutes = 60, extra: Partial<CalendarEvent> = {}): CalendarEvent {
  const s = at(start);
  return {
    id,
    title: 'Open A v Comets',
    start: s,
    end: new Date(s.getTime() + minutes * 60000),
    allDay: false,
    location: 'Lakeside, Court 4',
    description: 'Round 9 · Home',
    calendarId: `fixtures:${TEAM}`,
    calendarName: 'Open A',
    clubWide: false,
    color: '#3B82F6',
    teamIds: [TEAM],
    ...extra,
  };
}

beforeAll(() => setClubTimeZone('Australia/Perth'));

describe('fixtureIdOf', () => {
  it('reads the fixture behind a PlayHQ game, and nothing else', () => {
    expect(fixtureIdOf(event('fixture:f1', '2026-12-12T02:20:00Z'))).toBe('f1');
    expect(fixtureIdOf(event('team-event:e1', '2026-12-12T02:20:00Z'))).toBeNull();
  });
});

describe('gameDayOf', () => {
  it('is today’s game, in the club’s day', () => {
    const game = gameDayOf([event('fixture:f1', '2026-12-12T02:20:00Z')], NOW);
    expect(game).toMatchObject({ fixtureId: 'f1', phase: 'before' });
  });

  it('is nothing on a day without a game', () => {
    expect(gameDayOf([event('fixture:f1', '2026-12-13T02:20:00Z')], NOW)).toBeNull();
    expect(gameDayOf([event('team-event:e1', '2026-12-12T02:20:00Z')], NOW)).toBeNull();
  });

  it('leaves out byes and games called off', () => {
    expect(gameDayOf([event('fixture:f1', '2026-12-12T02:20:00Z', 60, { title: 'Open A · Bye' })], NOW)).toBeNull();
    expect(gameDayOf([event('fixture:f1', '2026-12-12T02:20:00Z', 60, { cancelled: true })], NOW)).toBeNull();
  });

  it('counts a game late in the evening as the club’s day, wherever the phone is', () => {
    // 9 pm in Perth is 1 pm UTC the same day.
    expect(gameDayOf([event('fixture:f1', '2026-12-12T13:00:00Z')], NOW)?.fixtureId).toBe('f1');
  });

  it('moves from one game to the next as each finishes, then stays on the last', () => {
    const games = [event('fixture:early', '2026-12-12T01:00:00Z'), event('fixture:late', '2026-12-12T05:00:00Z')];
    expect(gameDayOf(games, at('2026-12-12T00:30:00Z'))?.fixtureId).toBe('early');
    expect(gameDayOf(games, at('2026-12-12T01:30:00Z'))).toMatchObject({ fixtureId: 'early', phase: 'on' });
    expect(gameDayOf(games, at('2026-12-12T02:30:00Z'))).toMatchObject({ fixtureId: 'late', phase: 'before' });
    expect(gameDayOf(games, at('2026-12-12T09:00:00Z'))).toMatchObject({ fixtureId: 'late', phase: 'over' });
  });
});

describe('phaseOf', () => {
  const game = event('fixture:f1', '2026-12-12T02:20:00Z');
  it.each([
    ['before it starts', '2026-12-12T02:19:00Z', 'before'],
    ['once it starts', '2026-12-12T02:20:00Z', 'on'],
    ['an hour on, when the calendar ends it', '2026-12-12T03:20:00Z', 'over'],
  ])('%s', (_when, now, phase) => {
    expect(phaseOf(game, at(now))).toBe(phase);
  });

  it('a game with no time yet is still to come all day', () => {
    expect(phaseOf(event('fixture:f1', '2026-12-11T16:00:00Z', 1440, { allDay: true }), at('2026-12-12T10:00:00Z'))).toBe('before');
  });
});

describe('arriveBy', () => {
  const game = event('fixture:f1', '2026-12-12T02:20:00Z');
  it('is the start of the team’s warm-up just before the game', () => {
    const warmUp = event('team-event:w', '2026-12-12T01:40:00Z', 40, { title: 'Warm-up' });
    expect(arriveBy(game, [warmUp, game])).toEqual(at('2026-12-12T01:40:00Z'));
  });

  it('ignores another team’s, one that runs into the game, one too early and one called off', () => {
    const others = [
      event('team-event:a', '2026-12-12T01:40:00Z', 40, { teamIds: ['other'] }),
      event('team-event:b', '2026-12-12T02:00:00Z', 40),
      event('team-event:c', '2026-12-11T23:00:00Z', 30),
      event('team-event:d', '2026-12-12T01:40:00Z', 40, { cancelled: true }),
    ];
    expect(arriveBy(game, [...others, game])).toBeNull();
  });

  it('is nothing for a game with no time yet', () => {
    const tbc = event('fixture:f1', '2026-12-11T16:00:00Z', 1440, { allDay: true });
    expect(arriveBy(tbc, [event('team-event:w', '2026-12-12T01:40:00Z', 40)])).toBeNull();
  });
});

describe('the words on the card', () => {
  it.each([
    ['2026-12-12T00:05:00Z', '2h 15m'],
    ['2026-12-12T00:20:00Z', '2h'],
    ['2026-12-12T01:35:00Z', '45m'],
    ['2026-12-12T02:19:30Z', 'Under a minute'],
  ])('counts down from %s', (now, words) => {
    expect(countdown(at('2026-12-12T02:20:00Z'), at(now))).toBe(words);
  });

  it.each([
    [48, 41, 'Won 48–41'],
    [30, 35, 'Lost 30–35'],
    [40, 40, 'Drew 40–40'],
  ])('says %i to %i as “%s”', (us, them, words) => {
    expect(scoreLine(us, them)).toBe(words);
  });

  it('shows PlayHQ’s score over one the club added, and the club’s when PlayHQ has none', () => {
    const added = { our_score: 47, their_score: 41, score_by_name: 'Casey Coach' };
    expect(shownScore(added, { us: 48, them: 41 })).toEqual({ us: 48, them: 41, from: 'PlayHQ' });
    expect(shownScore(added, null)).toEqual({ us: 47, them: 41, from: 'Casey Coach' });
    expect(shownScore({ our_score: null, their_score: null, score_by_name: null }, null)).toBeNull();
  });

  it.each([
    ['48', 48],
    [' 0 ', 0],
    ['300', 300],
    ['', null],
    ['301', undefined],
    ['4.5', undefined],
    ['-1', undefined],
    ['abc', undefined],
  ])('reads the score box “%s”', (text, value) => {
    expect(parseScore(text)).toBe(value);
  });
});
