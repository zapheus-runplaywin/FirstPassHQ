// The game day card on Today (HQ, 11 December 2026). PHASE=before|after|edit|manager (not MODE,
// which session.mjs reads).
// before: an athlete's Today at 10:00 am in Perth on Tuesday 24 November 2026, with the
// team's game against Comets at 12:15 pm and a warm-up at 11:00 am (Arrive by).
// after: the same athlete at 2:30 pm, with PlayHQ's score and the team goals.
// edit: the team's head coach changing the card (line, kit and score).
// manager: the team's manager changing it (kit and score; only coaches write the line).
// Reuses session.mjs for the rest of Today. Sample people only.
import { handle as sessionHandle } from './session.mjs';
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.PHASE ?? 'before';
const coach = mode === 'edit';
const manager = mode === 'manager';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-02-01T00:00:00Z', status: 'approved', extra_roles: [], preferred_name: null, title: null, head_physio: false, date_of_birth: '1990-05-05', wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-03-01', wwcc_exempt_reason: null, stood_down_at: null };
const me = coach
  ? { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' }
  : manager
  ? { ...base, id: uuid(3), email: 'jess@example.com', full_name: 'Jess Park', role: 'manager' }
  : { ...base, id: uuid(5), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete', date_of_birth: '2001-03-09', wwcc_number: null, wwcc_expires_on: null };
export const user = { id: me.id, email: me.email };
export const clubProfile = { ...thunderProfile, features: { gameDayCard: true } };

const team = { id: uuid(111), name: '20 & Under', sort_order: 1, kind: 'team', season: 2026, squad_id: null, selections_completed_at: null, colour: null };
const memberships = [{ team_role: coach ? 'coach' : manager ? 'manager' : 'athlete', coach_title: coach ? 'head_coach' : null, selection: null, team }];
const START = '2026-11-24T04:15:00Z';
const fixture = { id: uuid(801), team_id: team.id, team_name: team.name, opponent: 'Comets', round_name: 'Round 9', grade_name: null, starts_at: START, time_tbc: false, venue: 'State Netball Centre', court: 'Court 4', is_home: true, team: { kind: 'team' } };

const card = {
  fixture_id: fixture.id,
  team_name: team.name,
  opponent: 'Comets',
  starts_at: START,
  on_team: true,
  coach_line: 'Tight defence, quick hands. Back each other all four quarters.',
  line_by_name: 'Cam Roberts',
  line_by_title: 'Head coach',
  kit: 'Home dress, black and gold',
  usual_kit: 'Home dress, black and gold',
  game_kit: null,
  our_score: null,
  their_score: null,
  score_by_name: null,
  team_goals: mode === 'after'
    ? [
      { body: 'Win 80% of our centre passes', outcome: 'achieved' },
      { body: 'Hold them under 10 in the last quarter', outcome: 'partly' },
      { body: 'Every player gets a shot on goal', outcome: 'not_yet' },
    ]
    : [],
  team_review: mode === 'after' ? 'A big last quarter. Centre passes were the difference.' : null,
  can_edit_line: coach,
  can_edit_kit: coach || manager,
  can_add_score: coach || manager,
};

const vevent = (uid, from, to, title, where) => ['BEGIN:VEVENT', `UID:${uid}`, `DTSTART:${from}`, `DTEND:${to}`, `SUMMARY:${title}`, ...(where ? [`LOCATION:${where}`] : []), 'END:VEVENT'].join('\r\n');
export const ics = (url) => ['BEGIN:VCALENDAR', 'VERSION:2.0',
  ...(url.includes('club')
    ? [vevent('c1', '20261128T010000Z', '20261128T040000Z', 'Club presentation day', 'Thunder Clubrooms, 12 Stadium Road, Jolimont')]
    : [
      vevent('w1', '20261124T030000Z', '20261124T040000Z', 'Warm-up', 'State Netball Centre, Court 4'),
      vevent('s2', '20261126T100000Z', '20261126T113000Z', 'Thursday training', 'State Netball Centre, 200 Selby Street, Jolimont'),
    ]),
  'END:VCALENDAR'].join('\r\n');

export function handle(req) {
  const table = req.path.replace('/rest/v1/', '');
  if (table === 'profiles') return me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return [team];
  if (table === 'fixtures') return [fixture];
  if (table === 'calendars') return [
    { id: uuid(600), name: 'West Coast Thunder', url: 'https://cal.test/club.ics', color: null, team: null, calendar_audiences: [{ kind: 'everyone', role: null, post: null, team_id: null, team: null }] },
    { id: uuid(601), name: '20 & Under', url: 'https://cal.test/team.ics', color: null, team: null, calendar_audiences: [{ kind: 'team', role: null, post: null, team_id: team.id, team: { kind: 'team' } }] },
  ];
  if (table === 'rpc/game_day_card') return card;
  if (req.path === '/functions/v1/playhq') return { score: mode === 'after' ? { us: 48, them: 41 } : null };
  if (table === 'rpc/shared_session_plans' || table === 'session_plans') return [];
  return sessionHandle(req);
}

const at = { timezone: 'Australia/Perth' };
export const shots = {
  before: [{ name: 'game-day-card', path: '/', height: 844, clock: '2026-11-24T02:00:00Z', ...at }],
  after: [{ name: 'game-day-card-after', path: '/', height: 844, clock: '2026-11-24T06:30:00Z', ...at }],
  manager: [{ name: 'game-day-manager', path: '/', click: ['Add the score'], height: 1100, clock: '2026-11-24T06:30:00Z', ...at }],
  edit: [{ name: 'game-day-edit', path: '/', click: ['Add the score'], height: 1500, clock: '2026-11-24T06:30:00Z', ...at }],
}[mode];
