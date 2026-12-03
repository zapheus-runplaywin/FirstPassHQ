// Sample club data: an admin, the 2026 squads, a named Mixed Open team.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const user = { id: uuid(1), email: 'admin@example.com' };

const squad = (n, name, sort) => ({ id: uuid(100 + n), name, sort_order: sort, kind: 'squad', season: 2026, squad_id: null });
const squads = [
  squad(1, 'Mixed Open Squad', 1),
  squad(2, 'Open Squad', 2),
  squad(3, '20 & Under Squad', 3),
  squad(4, '17 & Under Squad', 4),
  squad(5, 'Lightning Academy', 5),
];
const mixedTeam = { id: uuid(201), name: 'Mixed Open', sort_order: 1, kind: 'team', season: 2026, squad_id: squads[0].id };
const teams = [...squads, mixedTeam];

const names = ['Alex Chen', 'Billie Moore', 'Casey Nguyen', 'Dana Rossi', 'Eli Walker', 'Frankie Singh', 'Georgie Taylor', 'Harper Kelly', 'Indy Patel', 'Jordan Lee', 'Kai Wilson', 'Logan Murphy', 'Max Brown', 'Noa Smith', 'Oakley Jones', 'Parker White', 'Quinn Davis', 'Riley Martin'];
const coach = { profile_id: uuid(300), full_name: 'Sam Coach', team_role: 'coach', coach_title: 'head_coach', selection: null };
const manager = { profile_id: uuid(301), full_name: 'Terry Manager', team_role: 'manager', coach_title: null, selection: null };
const athletes = names.map((full_name, i) => ({ profile_id: uuid(400 + i), full_name, team_role: 'athlete', coach_title: null, selection: null }));
const squadRoster = [coach, manager, ...athletes];
const teamRoster = [
  coach,
  ...athletes.slice(0, 13).map((a) => ({ ...a, selection: 'touring' })),
  ...athletes.slice(13).map((a) => ({ ...a, selection: 'training_partner' })),
];

const profile = (id, full_name, role, extra = {}) => ({
  id, email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, full_name, playhq_email: null, role, status: 'approved',
  requested_role: null, requested_team_id: null, join_requested_at: null, ...extra,
});
const profiles = {
  [user.id]: profile(user.id, 'Matt', 'admin'),
  [uuid(500)]: profile(uuid(500), 'Robin New', 'guest', { status: 'pending', requested_role: 'athlete', requested_team_id: squads[0].id, join_requested_at: '2026-10-07T00:00:00Z' }),
  [athletes[13].profile_id]: profile(athletes[13].profile_id, athletes[13].full_name, 'athlete'),
};

const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ method, path, params, body, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    const id = eq(params, 'id');
    if (id) return profiles[id];
    return Object.values(profiles).filter((p) => p.id !== user.id);
  }
  if (table === 'team_members') {
    const id = eq(params, 'profile_id');
    if (id === athletes[13].profile_id) {
      return [
        { team_id: squads[0].id, coach_title: null, selection: null },
        { team_id: mixedTeam.id, coach_title: null, selection: 'training_partner' },
      ];
    }
    return [];
  }
  if (table === 'teams') {
    const id = eq(params, 'id');
    if (id) return teams.find((t) => t.id === id);
    return teams;
  }
  if (table === 'calendars') return [];
  if (table === 'rpc/team_roster') return body.p_team_id === mixedTeam.id ? teamRoster : squadRoster;
  return undefined;
}

export const shots = [
  { name: '1-home', path: '/' },
  { name: '2-squads-and-teams', path: '/admin/squads', height: 1100 },
  { name: '3-name-team', path: `/admin/team/${mixedTeam.id}`, height: 2400 },
  { name: '4-team-roster', path: `/team/${mixedTeam.id}`, height: 1500 },
  { name: '5-new-member', path: `/admin/${uuid(500)}`, height: 1000 },
  { name: '6-member-in-team', path: `/admin/${athletes[13].profile_id}`, height: 1100 },
  { name: '7-join', path: '/join', click: ['Athlete'] },
];
