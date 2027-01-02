// A club that doesn't use squads (Club settings > Squads switched off): teams
// stand on their own and athletes are picked from the whole club.
// MODE=off (default): Teams screen, choosing who is in a team, a member's
// page, the join form, seasons and the Squads switch in Club settings.
// MODE=end: ending squads straight away (Are you sure?).
// MODE=on: the Squads switch as most clubs see it, and putting a team in a squad.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const user = { id: uuid(1), email: 'admin@example.com' };
const off = process.env.MODE !== 'on';

export const clubProfile = { ...thunderProfile, features: off ? { squads: false } : {} };

const team = (n, name, sort, season = 2026) => ({
  id: uuid(100 + n), name, sort_order: sort, kind: 'team', season, squad_id: null, selections_completed_at: null,
});
const teams = [team(1, 'Thunder Gold', 1), team(2, 'Thunder Blue', 2), team(3, 'Thunder Mixed', 3)];
// MODE=on: the club has just turned squads on and added one, so its teams can be put in it.
if (!off) teams.push({ ...team(9, 'Open Squad', 0), kind: 'squad' });
// MODE=end: squads just switched off with last setup's squad still running, then "End squads now".
const end = process.env.MODE === 'end';
if (end) teams.push({ ...team(9, 'Open Squad', 0), kind: 'squad' });
const gold = teams[0];

const names = ['Alex Chen', 'Billie Moore', 'Casey Nguyen', 'Dana Rossi', 'Eli Walker', 'Frankie Singh', 'Georgie Taylor', 'Harper Kelly', 'Indy Patel', 'Jordan Lee', 'Kai Wilson', 'Logan Murphy', 'Max Brown', 'Noa Smith'];
const person = (id, full_name, role, extra = {}) => ({
  id, email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, full_name, playhq_email: null, role, status: 'approved',
  requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, date_of_birth: null,
  wwcc_number: null, wwcc_expires_on: null, rejection_reason: null, verified_at: '2026-10-01T00:00:00Z', ...extra,
});
const athletes = names.map((n, i) => person(uuid(400 + i), n, 'athlete'));
const coach = person(uuid(300), 'Sam Coach', 'coach', { wwcc_number: 'WWC0012345E', wwcc_expires_on: '2029-01-01' });
const assistant = person(uuid(302), 'Jo Assistant', 'coach', { wwcc_number: 'WWC0054321E', wwcc_expires_on: '2029-01-01' });
const manager = person(uuid(301), 'Terry Manager', 'manager', { wwcc_number: 'WWC0099999E', wwcc_expires_on: '2029-01-01' });
const admin = person(user.id, 'Matt', 'admin');
const people = [admin, coach, assistant, manager, ...athletes];

const goldRoster = [
  { profile_id: coach.id, full_name: coach.full_name, team_role: 'coach', coach_title: 'head_coach', selection: null },
  { profile_id: assistant.id, full_name: assistant.full_name, team_role: 'coach', coach_title: 'assistant_coach', selection: null },
  ...athletes.slice(0, 8).map((a) => ({ profile_id: a.id, full_name: a.full_name, team_role: 'athlete', coach_title: null, selection: 'touring' })),
  ...athletes.slice(8, 10).map((a) => ({ profile_id: a.id, full_name: a.full_name, team_role: 'athlete', coach_title: null, selection: 'training_partner' })),
];
const dana = athletes[9];

const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ method, path, params, body }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return [];
    const id = eq(params, 'id');
    if (id) return people.find((p) => p.id === id);
    return people.filter((p) => p.id !== user.id && (!params.get('role') || p.role !== 'admin'));
  }
  if (table === 'team_members') {
    const id = eq(params, 'profile_id');
    if (id === dana.id) return [{ team_id: gold.id, coach_title: null, selection: 'training_partner', team: gold }];
    if (id === user.id) return [];
    return [];
  }
  if (table === 'teams') {
    const id = eq(params, 'id');
    if (id) return teams.find((t) => t.id === id);
    if (params.get('archived') === 'eq.true') return [];
    return teams;
  }
  if (table === 'calendars') return [];
  if (table === 'guardianships') return [];
  if (table === 'message_recipients') return method === 'HEAD' ? [{}] : [];
  if (table === 'rpc/team_roster') return body.p_team_id === gold.id ? goldRoster : [];
  if (table === 'rpc/season_list') return [{ season: 2026, archived: false, squad_count: 0, team_count: 3 }];
  if (table === 'rpc/physios_get_club_messages') return false;
  // No proposal waits for an admin: the real function answers null, and the page reads anything else as one.
  if (table === 'rpc/admin_team_proposal') return null;
  if (table.startsWith('rpc/')) return [];
  return undefined;
}

export const shots = end
  ? [{ name: 'end-squads-now', path: '/admin/squads', height: 1300, click: ['End squads now instead'], scroll: 900 }]
  : off
  ? [
      { name: 'teams-no-squads', path: '/admin/squads', height: 1100 },
      { name: 'team-no-squad', path: `/admin/team/${gold.id}`, height: 1400 },
      { name: 'member-teams', path: `/admin/${dana.id}`, height: 1100 },
      { name: 'administration-teams', path: '/administration', height: 844 },
      { name: 'seasons-teams', path: '/admin/seasons', height: 844 },
      { name: 'club-settings-squads', path: '/admin/club/options', height: 1400 },
    ]
  : [
      { name: 'club-settings-squads-on', path: '/admin/club/options', height: 1400 },
      { name: 'put-team-in-squad', path: '/admin/squads', height: 1300, click: [/^Put .* in a squad$/], scroll: 600 },
    ];
