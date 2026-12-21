/**
 * Calendar events for attendance (docs/specs/attendance.md, ATT-10): the
 * group's events, recent ones with no register yet, and the day a session's
 * name mentions.
 */
import {
  dayInName,
  eventsForGroup,
  eventsOnDay,
  matchesForName,
  RECENT_LIMIT,
  recentWithoutRegister,
} from '@/lib/attendance-events';

const TODAY = '2026-12-21';
const NOW = new Date('2026-12-21T10:00:00Z'); // 6 pm in Perth

const event = (id: string, start: string, extra: Record<string, unknown> = {}) => ({
  id,
  start: new Date(start),
  allDay: false,
  clubWide: false,
  teamIds: [] as string[],
  calendarName: 'Open A',
  ...extra,
});

describe('dayInName', () => {
  it.each([
    ['Training 14/12', '2026-12-14'],
    ['Training 14/12/26', '2026-12-14'],
    ['Training 14-12-2026', '2026-12-14'],
    ['Training 2026-12-14', '2026-12-14'],
    ['Sunday 6 Dec', '2026-12-06'],
    ['6th December 2025 match', '2025-12-06'],
    ['Dec 6 training', '2026-12-06'],
    ['Session on 3 Sept', '2026-09-03'],
    ['Session 1st of March', '2026-03-01'],
  ])('reads the day in “%s”', (name, day) => {
    expect(dayInName(name, TODAY)).toBe(day);
  });

  it('takes a day with no year as the latest one not after today', () => {
    expect(dayInName('Training 28/12', TODAY)).toBe('2025-12-28');
    expect(dayInName('Training 21 Dec', TODAY)).toBe('2026-12-21');
  });

  it.each(['Tuesday training', 'Today', 'Training 6.30pm', '31/2', 'Under 17s'])('finds no day in “%s”', (name) => {
    expect(dayInName(name, TODAY)).toBeNull();
  });
});

describe('eventsForGroup', () => {
  const events = [
    event('club', '2026-12-20T10:00:00Z', { clubWide: true, calendarName: 'Club' }),
    event('mine', '2026-12-20T10:00:00Z', { teamIds: ['open-a'] }),
    event('named', '2026-12-20T10:00:00Z', { calendarName: 'Open A' }),
    event('other', '2026-12-20T10:00:00Z', { teamIds: ['u17'], calendarName: 'U17' }),
    event('allday', '2026-12-20T00:00:00Z', { allDay: true, clubWide: true }),
  ];

  it('gives a team its own events and the club’s, never all-day ones', () => {
    expect(eventsForGroup(events, { club: false, teamId: 'open-a', teamName: 'Open A' }).map((e) => e.id)).toEqual(['club', 'mine', 'named']);
  });

  it('gives the whole club only club events', () => {
    expect(eventsForGroup(events, { club: true, teamId: null, teamName: null }).map((e) => e.id)).toEqual(['club']);
  });
});

describe('recentWithoutRegister', () => {
  it('offers the last two weeks’ events with no register, newest first, up to today', () => {
    const events = [
      event('old', '2026-12-01T10:00:00Z'),
      event('taken', '2026-12-18T10:00:00Z'),
      event('a', '2026-12-15T10:00:00Z'),
      event('b', '2026-12-19T10:00:00Z'),
      event('today', '2026-12-21T11:00:00Z'),
      event('tomorrow', '2026-12-22T10:00:00Z'),
    ];
    expect(recentWithoutRegister(events, new Set(['taken']), NOW).map((e) => e.id)).toEqual(['today', 'b', 'a']);
  });

  it('offers at most a handful', () => {
    const many = Array.from({ length: 10 }, (_, i) => event(`e${i}`, `2026-12-${String(10 + i).padStart(2, '0')}T10:00:00Z`));
    expect(recentWithoutRegister(many, new Set(), NOW)).toHaveLength(RECENT_LIMIT);
  });
});

describe('matchesForName', () => {
  const events = [
    event('morning', '2026-12-14T01:00:00Z'),
    event('evening', '2026-12-14T10:00:00Z'),
    event('next', '2026-12-15T10:00:00Z'),
  ];

  it('finds the group’s events on the day the name mentions', () => {
    expect(eventsOnDay(events, '2026-12-14').map((e) => e.id)).toEqual(['morning', 'evening']);
    expect(matchesForName(events, 'Training 14/12', TODAY, new Set())).toEqual({ day: '2026-12-14', events: [events[0], events[1]] });
  });

  it('leaves out events that already have a register, and says nothing without a match', () => {
    expect(matchesForName(events, 'Training 14/12', TODAY, new Set(['morning']))?.events.map((e) => e.id)).toEqual(['evening']);
    expect(matchesForName(events, 'Training 20/12', TODAY, new Set())).toBeNull();
    expect(matchesForName(events, 'Tuesday training', TODAY, new Set())).toBeNull();
  });
});
