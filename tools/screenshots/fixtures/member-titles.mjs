// Coach and manager titles set by the app from their team, or squad until they're
// in a team. MODE=details (a coach's home and Your details), member (an admin's
// view of that coach) or members (the admin's Members list).
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'details';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, status: 'approved', preferred_name: null, title: null, head_physio: false, wwcc_number: null, wwcc_expires_on: null, date_of_birth: null, verified_at: '2026-03-02T00:00:00Z', wwcc_validated_at: '2026-09-01T00:00:00Z', wwcc_unit_linked_at: '2026-09-01T00:00:00Z' };

const group = (n, name, sort, kind, squad_id = null) => ({ id: uuid(100 + n), name, sort_order: sort, kind, season: 2026, squad_id, archived: false, selections_completed_at: null });
const squads = [group(1, 'Open Squad', 1, 'squad'), group(2, '20 & Under Squad', 2, 'squad'), group(3, '17 & Under Squad', 3, 'squad')];
const teams = [group(11, 'Open A', 1, 'team', squads[0].id), group(12, 'Open', 2, 'team', squads[0].id), group(13, '17 & Under', 3, 'team', squads[2].id)];
const groups = [...squads, ...teams];

const admin = { ...base, id: uuid(1), email: 'sam@example.com', full_name: 'Sam Taylor', role: 'admin', extra_roles: [], title: 'Secretary', wwcc_number: 'WWC9998887E', wwcc_expires_on: '2029-08-31' };
const casey = { ...base, id: uuid(11), email: 'casey@example.com', full_name: 'Casey Nguyen', preferred_name: 'Casey', role: 'coach', extra_roles: [], wwcc_number: 'WWC7654321E', wwcc_expires_on: '2029-01-31' };
const robin = { ...base, id: uuid(12), email: 'robin@example.com', full_name: 'Robin Hale', role: 'coach', extra_roles: [], wwcc_number: 'WWC1112223E', wwcc_expires_on: '2029-06-30' };
const terry = { ...base, id: uuid(13), email: 'terry@example.com', full_name: 'Terry Moore', role: 'manager', extra_roles: [], wwcc_number: 'WWC3334445E', wwcc_expires_on: '2028-11-30' };
const kim = { ...base, id: uuid(14), email: 'kim@example.com', full_name: 'Kim Walsh', preferred_name: 'Kim', role: 'committee', extra_roles: [], title: 'President', wwcc_number: 'WWC5556667E', wwcc_expires_on: '2029-03-31' };
const alex = { ...base, id: uuid(15), email: 'alex@example.com', full_name: 'Alex Chen', role: 'athlete', extra_roles: [], date_of_birth: '2002-05-01' };
const people = [admin, casey, robin, terry, kim, alex];

const row = (profile, team, team_role, coach_title = null) => ({ profile_id: profile.id, team_id: team.id, team_role, coach_title, selection: null, team: { ...team } });
const memberships = [
  row(casey, squads[0], 'coach', 'head_coach'),
  row(casey, teams[0], 'coach', 'head_coach'),
  row(casey, squads[2], 'coach', 'assistant_coach'),
  row(casey, teams[2], 'coach', 'assistant_coach'),
  row(robin, squads[0], 'coach', 'assistant_coach'),
  row(robin, teams[0], 'coach', 'assistant_coach'),
  row(robin, teams[1], 'coach', 'assistant_coach'),
  row(terry, squads[1], 'manager'),
];

export const user = mode === 'details' ? { id: casey.id, email: casey.email } : { id: admin.id, email: admin.email };

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  const eq = (key) => params.get(key)?.replace(/^eq\./, '');
  if (table === 'profiles') {
    const id = eq('id');
    if (single || id) return people.find((p) => p.id === id) ?? null;
    if (params.get('status')) return [];
    return people;
  }
  if (table === 'teams') return groups;
  if (table === 'team_members') {
    const id = eq('profile_id');
    return id ? memberships.filter((m) => m.profile_id === id) : memberships;
  }
  if (table === 'guardianships' || table === 'team_captains' || table === 'calendars' || table === 'message_recipients' || table === 'fixtures') return [];
  if (table.startsWith('rpc/')) return [];
  return undefined;
}

export const ics = () => 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR';

export const shots = {
  details: [
    { name: 'coach-title-home', path: '/', height: 1100 },
    { name: 'your-details-coach', path: '/my-details', height: 844 },
  ],
  member: [{ name: 'member-coach-title', path: `/admin/${casey.id}`, height: 2600 }],
  members: [{ name: 'members-titles', path: '/admin', height: 1100 }],
}[mode];
