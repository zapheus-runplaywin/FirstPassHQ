// Club captains and team captains (captains are per team only since #253). MODE=admin|coach|captain.
// Sample people only.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'admin';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null, status: 'approved', date_of_birth: null, wwcc_number: null, wwcc_expires_on: null };
const people = {
  admin: { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' },
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach', wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-03-01' },
  // A 16-year-old club captain who is also vice captain of her team, 17 & Under A.
  captain: { ...base, id: uuid(14), email: 'mia@example.com', full_name: 'Mia Torres', role: 'athlete', date_of_birth: '2010-03-02' },
};
const me = people[mode];
export const user = { id: me.id, email: me.email };

const openSquad = { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null };
const u17 = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null };
const openTeam = { id: uuid(111), name: 'Mixed Open', sort_order: 1, kind: 'team', season: 2026, squad_id: uuid(101), selections_completed_at: null };
const u17Team = { id: uuid(114), name: '17 & Under A', sort_order: 1, kind: 'team', season: 2026, squad_id: uuid(104), selections_completed_at: null };
const teams = [openSquad, u17, openTeam, u17Team];

const memberships = {
  admin: [],
  coach: [
    { team_role: 'coach', coach_title: 'head_coach', selection: null, team: openSquad },
    { team_role: 'coach', coach_title: 'head_coach', selection: null, team: openTeam },
  ],
  captain: [
    { team_role: 'athlete', coach_title: null, selection: null, team: u17 },
    { team_role: 'athlete', coach_title: null, selection: 'touring', team: u17Team },
  ],
}[mode];

const athlete = (n, full_name, selection = 'touring') => ({ profile_id: uuid(n), full_name, team_role: 'athlete', coach_title: null, selection });
const roster = [
  { profile_id: uuid(2), full_name: 'Cam Roberts', team_role: 'coach', coach_title: 'head_coach', selection: null },
  { profile_id: uuid(4), full_name: 'Robin Hale', team_role: 'coach', coach_title: 'assistant_coach', selection: null },
  { profile_id: uuid(5), full_name: 'Sam Lee', team_role: 'manager', coach_title: null, selection: null },
  athlete(10, 'Alex Nguyen'),
  athlete(11, 'Jordan Kim'),
  athlete(12, 'Lena Ortiz'),
  athlete(13, 'Priya Shah'),
  athlete(15, 'Tom Becker'),
  athlete(16, 'Riley Evans', 'training_partner'),
];
const teamCaptains = [
  // Co-captains: a team can have any number of captains and vice captains.
  { team_id: uuid(111), profile_id: uuid(12), captain_role: 'captain' },
  { team_id: uuid(111), profile_id: uuid(11), captain_role: 'captain' },
  { team_id: uuid(111), profile_id: uuid(10), captain_role: 'vice_captain' },
  { team_id: uuid(111), profile_id: uuid(15), captain_role: 'vice_captain' },
  { team_id: uuid(114), profile_id: uuid(14), captain_role: 'vice_captain' },
];
const clubCaptains = [{ season: 2026, profile_id: uuid(12) }, { season: 2026, profile_id: uuid(14) }];
const choices = [
  ['Alex Nguyen', 10], ['Jordan Kim', 11], ['Lena Ortiz', 12], ['Mia Torres', 14, true], ['Noah Grant', 17, true],
  ['Priya Shah', 13], ['Riley Evans', 16], ['Tom Becker', 15],
].map(([full_name, n, minor]) => ({ profile_id: uuid(n), full_name, is_captain: clubCaptains.some((c) => c.profile_id === uuid(n)), is_minor: !!minor }));

const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ method, path, params }) {
  const table = path.replace('/rest/v1/', '');
  // Two join requests waiting, for the admin's Members card.
  if (table === 'profiles') return method === 'HEAD' ? [{}, {}] : me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return teams;
  if (table === 'calendars') return [];
  if (table === 'team_captains') {
    const team = eq(params, 'team_id');
    const profile = eq(params, 'profile_id');
    return teamCaptains.filter((c) => (!team || c.team_id === team) && (!profile || c.profile_id === profile));
  }
  if (table === 'club_captains') return clubCaptains;
  if (table === 'rpc/is_club_captain') return clubCaptains.some((c) => c.profile_id === me.id);
  if (table === 'rpc/team_roster') return roster;
  if (table === 'rpc/club_captain_choices') return choices;
  if (table === 'message_recipients') return [];
  return undefined;
}

export const shots = {
  admin: [
    { name: 'captains-admin-menu', path: '/administration', height: 700, scroll: 300 },
    { name: 'captains-club', path: '/admin/captains', height: 844 },
  ],
  coach: [
    { name: 'captains-team-roster', path: `/team/${uuid(111)}`, height: 700, scroll: 2000 },
    { name: 'captains-choose', path: `/team/captains/${uuid(111)}`, height: 700 },
  ],
  captain: [
    { name: 'captains-new-message', path: '/messages/new', height: 844 },
    { name: 'captains-new-message-squad', path: '/messages/new', height: 844, click: ['A squad or team'] },
    // Another team's roster as an athlete sees it: captain labels, no Choose captains.
    { name: 'team-roster', path: `/team/${uuid(111)}`, height: 700, scroll: 400 },
  ],
}[mode];
