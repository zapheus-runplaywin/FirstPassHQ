// Playing up (docs/specs/playing-up.md). MODE=moves|games|game|ask|fixtures|report|reportlist.
// moves: an admin's competition, its Moves tab with two moves.
// games: the same competition's Games tab, one game to confirm and an athlete at the limit.
// game: the head coach of Open on a game, one athlete brought in and two to choose, one at the limit.
// ask: the 20 & Under head coach releasing an athlete Open's head coach asked for.
// fixtures: the admin's Fixtures list, each competition with what it's for.
// report: the Playing up report's totals (PLAY-7); reportlist: its asks that went to the admins.
// Playing up starts off, so this exports a club profile with it on, and every shot sets cachedClub.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'game';
export const clubProfile = { ...thunderProfile, features: { playingUp: true, tours: true } };

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-09-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: null, wwcc_number: 'WWC1', wwcc_expires_on: '2028-01-01',
};
const people = {
  admin: { ...base, id: uuid(1), email: 'alex@example.com', full_name: 'Alex Morgan', role: 'admin' },
  coach: { ...base, id: uuid(11), email: 'sam@example.com', full_name: 'Sam Rivera', role: 'coach' },
  coach20: { ...base, id: uuid(12), email: 'chris@example.com', full_name: 'Chris Lee', role: 'coach' },
};
const who = { moves: 'admin', games: 'admin', fixtures: 'admin', report: 'admin', reportlist: 'admin', game: 'coach', ask: 'coach20' }[mode];
const me = people[who];
export const user = { id: me.id, email: me.email };

const open = { id: uuid(102), name: 'Open', sort_order: 1, kind: 'team', season: 2026, squad_id: null, selections_completed_at: null };
const u20 = { id: uuid(103), name: '20 & Under', sort_order: 2, kind: 'team', season: 2026, squad_id: null, selections_completed_at: null };
const memberships = {
  coach: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: open }],
  coach20: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: u20 }],
}[who] ?? [];

const ymd = (days) => new Date(Date.now() + 8 * 3600000 + days * 86400000).toISOString().slice(0, 10);
const gameAt = `${ymd(3)}T06:00:00Z`;

const competition = {
  id: 'ec69e46d', name: 'WANL Winter League 2026', season: 2026, kind: 'main', tour_id: null, ask_first: true,
  tours: [{ id: uuid(500), name: 'Nationals' }],
  others: [{ id: 'aa11bb22', name: 'WANL Preseason Cup', kind: 'preseason', moves: 0 }],
  teams: [{ id: open.id, name: 'Open' }, { id: u20.id, name: '20 & Under' }, { id: uuid(104), name: 'Open A' }],
  moves: [
    { id: uuid(601), from_team_id: u20.id, from_name: '20 & Under', to_team_id: open.id, to_name: 'Open', max_games: 4 },
    { id: uuid(602), from_team_id: uuid(104), from_name: 'Open A', to_team_id: open.id, to_name: 'Open', max_games: 4 },
  ],
  athletes: [
    { profile_id: uuid(41), name: 'Holly Reid', to_team_id: open.id, to_name: 'Open', played: 4, to_confirm: 0, max_games: 4 },
    { profile_id: uuid(42), name: 'Isla Grant', to_team_id: open.id, to_name: 'Open', played: 1, to_confirm: 1, max_games: 4 },
  ],
  to_confirm: [
    { id: uuid(701), fixture_id: uuid(801), name: 'Isla Grant', team_name: 'Open', opponent: 'Wildcats', starts_at: `${ymd(-2)}T06:00:00Z`, round_name: 'Round 6' },
  ],
};

const game = {
  fixture: { id: uuid(802), team_id: open.id, team_name: 'Open', opponent: 'Comets', round_name: 'Round 7', starts_at: gameAt, venue: 'State Netball Centre', court: 'Court 2' },
  competition: { id: competition.id, name: competition.name },
  can_bring_in: who === 'coach', is_admin: false, ask_first: true, has_moves: true,
  play_ups: [
    who === 'coach'
      ? { id: uuid(901), profile_id: uuid(42), name: 'Isla Grant', from_name: '20 & Under', state: 'in', played: null, games_played: 1, max_games: 4, can_answer: false, escalated: false }
      : { id: uuid(902), profile_id: uuid(43), name: 'Nina Shaw', from_name: '20 & Under', state: 'asked', played: null, games_played: 0, max_games: 4, can_answer: true, escalated: false },
  ],
};
const choices = [
  { id: uuid(41), name: 'Holly Reid', from_team_id: u20.id, from_name: '20 & Under', played: 4, max_games: 4 },
  { id: uuid(43), name: 'Nina Shaw', from_team_id: u20.id, from_name: '20 & Under', played: 0, max_games: 4 },
  { id: uuid(44), name: 'Ella Brooks', from_team_id: uuid(104), from_name: 'Open A', played: 2, max_games: 4 },
];

const seasons = [
  { playhq_season_id: 'ec69e46d', name: 'WANL Winter League 2026', url: 'https://www.playhq.com/netball-australia/org/wanl/winter-2026/ec69e46d', season: 2026, imported_at: `${ymd(-1)}T02:00:00Z`, kind: 'main', playhq_teams: [{ playhq_team_id: 'p1', playhq_name: 'Thunder Open', team_id: open.id }, { playhq_team_id: 'p2', playhq_name: 'Thunder 20U', team_id: u20.id }] },
  { playhq_season_id: 'aa11bb22', name: 'WANL Preseason Cup', url: 'https://www.playhq.com/netball-australia/org/wanl/pre-2026/aa11bb22', season: 2026, imported_at: `${ymd(-20)}T02:00:00Z`, kind: 'preseason', playhq_teams: [{ playhq_team_id: 'p3', playhq_name: 'Thunder Open', team_id: open.id }] },
];

const at = (days, hour) => `${ymd(days)}T${String(hour - 8).padStart(2, '0')}:00:00Z`;
const reportLine = (over) => ({
  fixture_id: uuid(802), game_day: ymd(3), opponent: 'Comets', competition: 'WANL Winter League 2026', team: 'Open',
  from_team: '20 & Under', athlete_id: uuid(41), asked: true, asked_by: 'Sam Rivera', escalates_at: null,
  answer: null, answered_by: null, answered_at: null, answered_by_admin: false, went_to_admins: false,
  ended: null, ended_by: null, ended_at: null, played: null, ...over,
});
const reportLines = [
  reportLine({ id: uuid(951), athlete: 'Nina Shaw', athlete_id: uuid(43), asked_at: at(0, 18) }),
  reportLine({ id: uuid(952), athlete: 'Isla Grant', athlete_id: uuid(42), asked_at: at(0, 9), answer: 'released', answered_by: 'Chris Lee', answered_at: at(0, 11) }),
  reportLine({ id: uuid(953), game_day: ymd(-4), opponent: 'Wildcats', athlete: 'Isla Grant', athlete_id: uuid(42), asked_at: at(-6, 19), answer: 'released', answered_by: 'Chris Lee', answered_at: at(-6, 20), played: true }),
  reportLine({ id: uuid(954), game_day: ymd(-4), opponent: 'Wildcats', athlete: 'Holly Reid', asked_at: at(-7, 8), answer: 'declined', answered_by: 'Alex Morgan', answered_by_admin: true, answered_at: at(-5, 9), went_to_admins: true }),
  reportLine({ id: uuid(955), game_day: ymd(-11), opponent: 'Flyers', athlete: 'Holly Reid', asked_at: at(-13, 17), answer: 'released', answered_by: 'Chris Lee', answered_at: at(-12, 8), went_to_admins: false, played: true }),
  reportLine({ id: uuid(956), game_day: ymd(-11), opponent: 'Flyers', from_team: 'Open A', athlete: 'Ella Brooks', athlete_id: uuid(44), asked_at: at(-12, 10), ended: 'taken_back', ended_by: 'Sam Rivera', ended_at: at(-12, 12) }),
  reportLine({ id: uuid(957), game_day: ymd(-18), opponent: 'Diamonds', from_team: 'Open A', athlete: 'Ella Brooks', athlete_id: uuid(44), asked: false, asked_by: 'Alex Morgan', asked_at: at(-19, 9), played: true }),
];

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [] : me;
  if (table === 'team_members') return memberships;
  if (table === 'team_captains' || table === 'club_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'teams') return params.get('select') === 'season' ? [{ season: 2026 }] : [open, u20];
  if (table === 'calendars' || table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'rpc/admin_safety_todos') return [{ wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0 }];
  if (table === 'rpc/admin_competition') return competition;
  if (table === 'rpc/game_play_ups') return game;
  if (table === 'rpc/play_up_choices') return choices;
  if (table === 'rpc/play_ups_home') return { to_answer: [], told: [], to_confirm: [] };
  if (table === 'rpc/play_up_report') return reportLines;
  if (table === 'rpc/play_up_report_seasons') return [2026];
  if (table === 'playhq_seasons') return seasons;
  if (table === 'fixtures') return [];
  return undefined;
}

const compPath = `/admin/competition?id=${competition.id}`;
export const shots = {
  moves: [{ name: 'playing-up-moves', path: compPath, height: 1300, cachedClub: true, click: ['Moves (2)'] }],
  games: [{ name: 'playing-up-games', path: compPath, height: 1300, cachedClub: true, click: ['Games (1 to confirm)'] }],
  game: [{ name: 'playing-up-game', path: `/playing-up/${uuid(802)}`, height: 1400, cachedClub: true }],
  ask: [{ name: 'playing-up-ask', path: `/playing-up/${uuid(802)}`, height: 900, cachedClub: true }],
  fixtures: [{ name: 'playing-up-fixtures', path: '/admin/fixtures', height: 1100, cachedClub: true }],
  report: [{ name: 'playing-up-report', path: '/admin/reports/playing-up', height: 1300, cachedClub: true }],
  reportlist: [{ name: 'playing-up-report-list', path: '/admin/reports/playing-up', height: 1300, cachedClub: true, click: ['Asks'] }],
}[mode];
