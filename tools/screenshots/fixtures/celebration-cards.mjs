// The celebration cards on Today (HQ, 23 December 2026, UI-21). PHASE=game|days (not MODE,
// which session.mjs reads).
// game: an athlete's Today on Tuesday 24 November 2026, their birthday and a game day: the game
// day card, then their birthday card one swipe along (celebration-cards-swipe taps its dot).
// days: the same athlete two days before Christmas, on Christmas Day, at 8:45 pm on New Year's Eve
// and on New Year's Day.
// Reuses game-day-card.mjs for the rest of Today. Sample people only.
process.env.PHASE_CELEBRATION = process.env.PHASE ?? 'game';
process.env.PHASE = 'before';
const game = await import('./game-day-card.mjs');

export const user = game.user;
export const ics = game.ics;
export const clubProfile = { ...game.clubProfile, features: { gameDayCard: true, celebrations: true } };

export function handle(req) {
  const answer = game.handle(req);
  return req.path === '/rest/v1/profiles' ? { ...answer, date_of_birth: '2001-11-24' } : answer;
}

const at = { path: '/', height: 844, timezone: 'Australia/Perth' };
const day = { ...at, clock: '2026-11-24T02:00:00Z' };
export const shots = process.env.PHASE_CELEBRATION === 'days'
  ? [
    { name: 'celebration-christmas-coming', ...at, clock: '2026-12-23T02:00:00Z' },
    { name: 'celebration-christmas', ...at, clock: '2026-12-25T02:00:00Z' },
    { name: 'celebration-new-years-eve', ...at, clock: '2026-12-31T12:45:00Z' },
    { name: 'celebration-new-year', ...at, clock: '2027-01-01T02:00:00Z' },
  ]
  : [
    { name: 'celebration-cards-game', ...day },
    { name: 'celebration-cards-swipe', ...day, then: { press: ['Happy birthday, Alex, card 2 of 2'] } },
  ];
