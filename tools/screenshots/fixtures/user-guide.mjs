// Extra screens for the user guide (docs/user-guide.md) that other fixtures don't cover.
// MODE=signin|new|athlete|manager|guest|physio|coach|members.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: '1980-01-01', wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-03-01', wwcc_exempt_reason: null, stood_down_at: null };
const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();

const people = {
  signin: { ...base, id: uuid(20), email: 'new@example.com', full_name: '', role: 'guest', status: 'pending' },
  new: { ...base, id: uuid(20), email: 'robin@example.com', full_name: '', role: 'guest', status: 'pending' },
  athlete: { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete' },
  manager: { ...base, id: uuid(4), email: 'jess@example.com', full_name: 'Jess Patel', role: 'manager' },
  guest: { ...base, id: uuid(5), email: 'pat@example.com', full_name: 'Pat Morgan', role: 'guest' },
  physio: { ...base, id: uuid(6), email: 'ria@example.com', full_name: 'Ria Kaur', role: 'physio' },
  // A head coach with one clearance to review (`coach-home.png`).
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' },
  members: { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' },
};
const me = people[mode];
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const team = { id: uuid(201), name: 'Mixed Open', sort_order: 1, kind: 'team', season: 2026, squad_id: uuid(101) };
const memberships = {
  athlete: [
    { team_role: 'athlete', coach_title: null, selection: null, team: squad },
    { team_role: 'athlete', coach_title: null, selection: 'touring', team },
  ],
  manager: [{ team_role: 'manager', coach_title: null, selection: null, team: squad }],
  physio: [{ team_role: 'physio', coach_title: null, selection: null, team: squad }],
  // In the squad and the team named from it, so the Team tab shows its switch.
  coach: [
    { team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad },
    { team_role: 'coach', coach_title: 'head_coach', selection: null, team },
  ],
}[mode] ?? [];

// The squad's people, for the Team tab: the database's order (coaches, managers, physios, athletes).
const athleteNames = ['Alex Nguyen', 'Priya Shah', 'Bo Tran', 'Jordan Kim', 'Kai Thompson', 'Lena Ortiz', 'Mia Chen', 'Noah Davies', 'Olive Reid', 'Quinn Harper', 'Rosa Silva', 'Tess Walker'];
const rosterOf = (teamId) => [
  { profile_id: uuid(2), full_name: 'Cam Roberts', team_role: 'coach', coach_title: 'head_coach', selection: null },
  { profile_id: uuid(4), full_name: 'Jess Patel', team_role: 'manager', coach_title: null, selection: null },
  { profile_id: uuid(6), full_name: 'Ria Kaur', team_role: 'physio', coach_title: null, selection: null },
  ...athleteNames
    .slice(0, teamId === uuid(201) ? 9 : 12)
    .map((full_name, i) => ({ profile_id: uuid(10 + i), full_name, team_role: 'athlete', coach_title: null, selection: teamId === uuid(201) ? (i < 8 ? 'touring' : 'training_partner') : null })),
];

// A team's next game (in 3 days) and its last one (4 days ago), for game goals in the Team tab.
const at = (days) => new Date(Date.now() + days * 86400000).toISOString();
const goalGames = [
  { fixture_id: uuid(901), round_name: 'Round 6', opponent: 'Comets', starts_at: at(3), time_tbc: false, goals_close_at: at(3), played_at: at(3.1) },
  { fixture_id: uuid(900), round_name: 'Round 5', opponent: 'Rockets', starts_at: at(-4), time_tbc: false, goals_close_at: at(-4), played_at: at(-3.9) },
];

const calendars = [
  { id: uuid(600), name: 'West Coast Thunder', url: 'https://cal.test/club.ics', team: null, team_id: null, committee_only: false, color: null },
  ...(memberships.length > 0
    ? [{ id: uuid(601), name: 'Squad', url: 'https://cal.test/mixed.ics', team: { name: 'Mixed Open Squad', kind: 'squad' }, team_id: uuid(101), committee_only: false, color: null }]
    : []),
  ...(mode === 'athlete'
    ? [{ id: uuid(603), name: 'Team', url: 'https://cal.test/team.ics', team: { name: 'Mixed Open', kind: 'team' }, team_id: uuid(201), committee_only: false, color: null }]
    : []),
];

const person = (n, full_name, email, extra) => ({ ...base, id: uuid(n), full_name, email, ...extra });
const members = [
  person(30, 'Robin New', 'robin@example.com', { status: 'pending', requested_role: 'athlete', requested_team_id: uuid(101), join_requested_at: ago(1) }),
  person(31, 'Sam Lee', 'sam.l@gmail.example', { status: 'pending', requested_role: 'guardian', playhq_email: 'sam.lee@example.com', join_requested_at: ago(0.5), verified_at: ago(0.2) }),
  person(10, 'Alex Nguyen', 'alex@example.com', { role: 'athlete' }),
  person(2, 'Cam Roberts', 'cam@example.com', { role: 'coach' }),
  // No WWCC for Cam and one expiring soon for Jess, for the "Needs checking" list.
  person(4, 'Jess Patel', 'jess@example.com', { role: 'manager', wwcc_number: 'WWC0123456E', wwcc_expires_on: new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10) }),
  person(3, 'Kim Walsh', 'kim@example.com', { role: 'committee' }),
  person(1, 'Matt', 'matt@example.com', { role: 'admin' }),
  person(32, null, 'someone@example.com', { status: 'pending', role: 'guest' }),
  person(33, 'Drew Unknown', 'drew@example.com', { status: 'rejected', rejection_reason: 'not_registered', join_requested_at: ago(4) }),
  // Two athletes under 18 with a verified parent, and the parent, for the filters (`members-filters.png`).
  person(11, 'Priya Shah', 'priya@example.com', { role: 'athlete', date_of_birth: '2010-04-12', wwcc_number: null, wwcc_expires_on: null }),
  person(12, 'Bo Tran', 'bo@example.com', { role: 'athlete', date_of_birth: '2011-09-30', wwcc_number: null, wwcc_expires_on: null }),
  person(34, 'Lee Shah', 'lee@example.com', { role: 'guardian', wwcc_number: null, wwcc_expires_on: null }),
];
// Who is in which squad and team, for the Members list's filters.
const memberPlaces = [
  [10, squad], [10, team], [11, squad], [11, team], [12, squad],
  [2, squad], [2, team], [4, squad],
].map(([n, group]) => ({
  profile_id: uuid(n),
  team_id: group.id,
  team_role: n === 2 ? 'coach' : n === 4 ? 'manager' : 'athlete',
  coach_title: n === 2 ? 'head_coach' : null,
  team: group,
}));

export function handle({ method, path, single, body, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'rpc/team_roster') return rosterOf(body?.p_team_id);
  // Game goals in the Team tab (27 November 2026): a coach's team goals and each athlete's
  // goals for the next game, and an athlete's own next and last game.
  if (table === 'rpc/coach_team_games') return mode === 'coach' ? goalGames.map((g, i) => ({ team_id: uuid(201), team_name: 'Mixed Open', team_kind: 'team', ...g, is_next: i === 0, goal_count: 2, reviewed_count: i === 0 ? 0 : 1 })) : [];
  if (table === 'rpc/goal_board') return mode === 'coach' ? athleteNames.slice(0, 9).map((athlete_name, i) => ({ team_id: uuid(201), team_name: 'Mixed Open', team_kind: 'team', athlete_id: uuid(10 + i), athlete_name, next_fixture_id: goalGames[0].fixture_id, next_label: 'Round 6 v Comets', next_starts_at: goalGames[0].starts_at, next_goal_count: [2, 3, 0, 1, 2, 0, 3, 1, 2][i], reflections_to_answer: i === 2 ? 1 : 0 })) : [];
  if (table === 'rpc/goal_next_game') return mode === 'athlete' ? [{ ...goalGames[0], team_id: uuid(201), team_name: 'Mixed Open', venue: null, court: null, is_home: true, goal_count: 2, reflected_count: 0, comment_count: 0 }] : [];
  if (table === 'rpc/goal_past_games') return mode === 'athlete' ? [{ ...goalGames[1], team_id: uuid(201), team_name: 'Mixed Open', venue: null, court: null, is_home: false, goal_count: 3, reflected_count: 3, comment_count: 2 }] : [];
  if (table === 'team_captains') return path.includes('team_id') ? [{ team_id: uuid(201), profile_id: uuid(13), captain_role: 'captain' }] : [];
  // A coach's tiles: 10 of 12 checked in with one flagged, and 88% at sessions in four weeks.
  if (table === 'rpc/check_in_summary' && mode === 'coach') return [{ team_id: uuid(101), team_name: 'Mixed Open Squad', team_kind: 'squad', squad_id: null, athlete_count: 12, checked_in_count: 10, flagged_count: 1 }];
  if (table === 'rpc/check_in_overview' && mode === 'physio') return [{ team_id: uuid(101), team_name: 'Mixed Open Squad', team_kind: 'squad', season: 2026, athlete_count: 12, checked_in_count: 10, flagged_count: 1, avg_sleep: 3.8, avg_soreness: 3.4, avg_stress: 3.6, avg_mood: 4.1 }];
  if (table === 'rpc/athlete_attendance_summary') return athleteNames.map((full_name, i) => ({ profile_id: uuid(10 + i), full_name, session_count: 8, present_count: i < 4 ? 8 : i < 10 ? 7 : 6, last_present_at: ago(2) }));
  if (table === 'rpc/club_policies') return { privacy_policy_url: 'https://example.com/privacy', safeguarding_policy_url: 'https://example.com/safeguarding', code_of_conduct_url: 'https://example.com/conduct', policy_version: '2026-1' };
  if (table === 'profiles') {
    if (method === 'HEAD') return members.filter((m) => m.status === 'pending' && m.join_requested_at);
    // A member's page (beside the list on a tablet) asks for that member by id.
    const id = params?.get('id')?.replace(/^eq\./, '');
    if (single) return (mode === 'members' && members.find((m) => m.id === id)) || me;
    return mode === 'members' ? members : me;
  }
  if (table === 'team_members') return mode === 'members' ? memberPlaces : memberships;
  if (table === 'guardianships' && mode === 'members') return [uuid(11), uuid(12)].map((athlete_id) => ({ guardian_id: uuid(34), athlete_id }));
  if (table === 'teams') return [squad, team];
  if (table === 'calendars') return mode === 'coach' ? [] : calendars;
  if (table === 'message_recipients') return method === 'HEAD' && mode !== 'coach' ? [{}] : [];
  if (table === 'check_ins') return single ? { id: uuid(700), athlete_id: me.id, day: new Date().toISOString().slice(0, 10), sleep: 4, soreness: 4, stress: 3, mood: 4, note: null } : [];
  // My attendance in an athlete's Me tab: at 11 of the last 12 sessions.
  if (table === 'rpc/athlete_attendance') return Array.from({ length: 12 }, (_, i) => ({ session_id: `s${i}`, team_name: 'Mixed Open Squad', name: 'Training', held_at: new Date(Date.now() - (i * 2 + 1) * 86400000).toISOString(), present: i !== 4 }));
  if (table === 'rpc/visible_injuries') return mode === 'physio' || mode === 'coach' ? physioInjuries : [];
  // Injured or Cleared beside a name for the squad's staff (team_injury_markers, 5 December 2026):
  // Alex and Priya are injured, and Sam (12) was cleared two days ago.
  if (table === 'rpc/team_injury_markers') return ['coach', 'physio', 'manager'].includes(mode) ? [
    { athlete_id: uuid(10), marker: 'injured', since: day(-16) },
    { athlete_id: uuid(11), marker: 'injured', since: day(-25) },
    { athlete_id: uuid(12), marker: 'cleared', since: day(-2) },
  ] : [];
  if (table === 'rpc/my_verification_code') return '482917';
  if (table === 'rpc/join_password_required') return true;
  return undefined;
}

const day = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const physioInjuries = [
  { id: uuid(802), athlete_id: uuid(11), athlete_name: 'Priya Shah', body_area: 'Right hamstring', description: 'Strain during sprints.', injured_on: day(-25), restrictions: 'No sprinting', expected_return: day(0), status: 'clearance_requested', coach_endorsed_by: null, cleared_at: null, created_at: ago(25), last_update_at: ago(1), can_report: false, waiting_for_me: true },
  { id: uuid(801), athlete_id: uuid(10), athlete_name: 'Alex Nguyen', body_area: 'Left ankle', description: 'Rolled it at training.', injured_on: day(-16), restrictions: 'Light jumping only', expected_return: day(5), status: 'injured', coach_endorsed_by: null, cleared_at: null, created_at: ago(16), last_update_at: ago(2), can_report: false, waiting_for_me: false },
];

export const shots = {
  // sign-in-guide: the guide's `sign-in.png`, a short screen (610 high) with the club's look saved on the device.
  signin: [{ name: 'sign-in', path: '/', signedOut: true }, { name: 'sign-in-guide', path: '/', signedOut: true, cachedClub: true, height: 610 }],
  new: [{ name: 'new-member-home', path: '/' }],
  athlete: [
    { name: 'athlete-home', path: '/', height: 1300 },
    { name: 'calendar-athlete', path: '/calendar', wait: 3500, height: 1100 },
    { name: 'event', path: '/calendar', wait: 3500, click: ['Come and try day'] },
  ],
  manager: [{ name: 'manager-home', path: '/', height: 1200, wait: 3500 }],
  guest: [{ name: 'guest-home', path: '/', height: 1300, wait: 3500 }],
  physio: [{ name: 'physio-home', path: '/', height: 1200, wait: 3500 }],
  coach: [{ name: 'coach-home', path: '/', height: 1200, wait: 3500 }],
  members: [
    { name: 'members', path: '/admin', height: 1300 },
    // Filters open, with Athletes and Under 18 chosen (`members-filters.png`).
    { name: 'members-filters', path: '/admin', height: 1300, click: ['Filters', 'Athletes', 'Under 18'], to: 'Filters (2)' },
  ],
}[mode];
