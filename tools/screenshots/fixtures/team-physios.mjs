// Team physios and the Head Physio, and the home screen without "My squads
// and teams" for committee members (2026-10-12).
// MODE=member (admin's view of a physio placed in two squads),
// MODE=head (admin's view of the Head Physio), MODE=roster (a squad's roster
// with its physio), MODE=committee (a committee member's home, full page).
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'member';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, status: 'approved', preferred_name: null, title: null, head_physio: false, wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, date_of_birth: null, verified_at: '2026-03-02T00:00:00Z' };

const squad = (n, name, sort) => ({ id: uuid(100 + n), name, sort_order: sort, kind: 'squad', season: 2026, squad_id: null, archived: false, selections_completed_at: null });
const squads = [squad(1, 'Mixed Open Squad', 1), squad(2, 'Open Squad', 2), squad(3, '20 & Under Squad', 3), squad(4, '17 & Under Squad', 4), squad(5, 'Lightning Academy', 5)];

const admin = { ...base, id: uuid(1), email: 'sam@example.com', full_name: 'Sam Taylor', role: 'admin', extra_roles: [] };
const riley = { ...base, id: uuid(10), email: 'riley@example.com', full_name: 'Riley Shaw', role: 'physio', extra_roles: [], wwcc_number: 'WWC2345678E', wwcc_expires_on: '2029-06-30' };
const jess = { ...base, id: uuid(11), email: 'jess@example.com', full_name: 'Jess Morgan', role: 'physio', extra_roles: [], head_physio: true, wwcc_number: 'WWC8765432E', wwcc_expires_on: '2028-11-30' };
const kim = { ...base, id: uuid(12), email: 'kim@example.com', full_name: 'Kim Patel', preferred_name: 'Kim', title: 'President', role: 'committee', extra_roles: [], wwcc_number: 'WWC1112223E', wwcc_expires_on: '2029-02-28' };
const athlete = { ...base, id: uuid(13), email: 'alex@example.com', full_name: 'Alex Rivers', role: 'athlete', extra_roles: [] };
const people = [admin, riley, jess, kim, athlete];

export const user = mode === 'committee' ? { id: kim.id, email: kim.email } : mode === 'roster' ? { id: athlete.id, email: athlete.email } : { id: admin.id, email: admin.email };

const place = (s, team_role, coach_title = null) => ({ team_id: s.id, team_role, coach_title, selection: null, team: { ...s } });
const memberships = {
  [riley.id]: [place(squads[3], 'physio'), place(squads[4], 'physio')],
  [athlete.id]: [place(squads[3], 'athlete')],
};

const roster = [
  { profile_id: uuid(20), full_name: 'Casey Nguyen', team_role: 'coach', coach_title: 'head_coach', selection: null },
  { profile_id: uuid(21), full_name: 'Drew Fox', team_role: 'coach', coach_title: 'assistant_coach', selection: null },
  { profile_id: uuid(22), full_name: 'Morgan Ellis', team_role: 'manager', coach_title: null, selection: null },
  { profile_id: riley.id, full_name: 'Riley Shaw', team_role: 'physio', coach_title: null, selection: null },
  { profile_id: athlete.id, full_name: 'Alex Rivers', team_role: 'athlete', coach_title: null, selection: null },
  { profile_id: uuid(23), full_name: 'Billie Stone', team_role: 'athlete', coach_title: null, selection: null },
  { profile_id: uuid(24), full_name: 'Charlie Wade', team_role: 'athlete', coach_title: null, selection: null },
  { profile_id: uuid(25), full_name: 'Dana Lowe', team_role: 'athlete', coach_title: null, selection: null },
];

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  const eq = (key) => params.get(key)?.replace(/^eq\./, '');
  if (table === 'profiles') {
    const id = eq('id');
    if (single) return people.find((p) => p.id === id) ?? null;
    return people;
  }
  if (table === 'teams') {
    const id = eq('id');
    if (single) return squads.find((s) => s.id === id) ?? null;
    return squads;
  }
  if (table === 'team_members') return memberships[eq('profile_id')] ?? [];
  if (table === 'rpc/team_roster') return roster;
  if (table === 'guardianships') return [];
  if (table === 'rpc/check_in_overview') return [];
  if (table === 'team_captains' || table === 'club_captains' || table === 'calendars' || table === 'message_recipients' || table === 'fixtures') return [];
  if (table.startsWith('rpc/')) return [];
  return undefined;
}

export const ics = () => 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR';

export const shots = {
  member: [{ name: 'member-physio', path: `/admin/${riley.id}`, height: 1400 }],
  head: [{ name: 'member-head-physio', path: `/admin/${jess.id}`, height: 1400 }],
  roster: [{ name: 'team-roster-physio', path: `/team/${squads[3].id}`, height: 1100 }],
  committee: [{ name: 'committee-home-full', path: '/', height: 844, fullPage: true }],
}[mode];
