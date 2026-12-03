// Members with more than one role (PR #74). MODE=member (admin's view of an
// athlete who also coaches) or MODE=home (a coach who is also a guardian).
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'member';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, status: 'approved', preferred_name: null, title: null, wwcc_number: null, wwcc_expires_on: null, date_of_birth: null, verified_at: '2026-03-02T00:00:00Z' };

const squad = (n, name, sort) => ({ id: uuid(100 + n), name, sort_order: sort, kind: 'squad', season: 2026, squad_id: null, archived: false, selections_completed_at: null });
const squads = [squad(1, 'Mixed Open Squad', 1), squad(2, 'Open Squad', 2), squad(3, '20 & Under Squad', 3), squad(4, '17 & Under Squad', 4), squad(5, 'Lightning Academy', 5)];

const admin = { ...base, id: uuid(1), email: 'sam@example.com', full_name: 'Sam Taylor', role: 'admin', extra_roles: [] };
const jordan = { ...base, id: uuid(10), email: 'jordan@example.com', full_name: 'Jordan Lee', preferred_name: 'Jordo', role: 'athlete', extra_roles: ['coach'], date_of_birth: '2001-04-12', wwcc_number: 'WWC1234567E', wwcc_expires_on: '2029-04-30' };
const casey = { ...base, id: uuid(11), email: 'casey@example.com', full_name: 'Casey Nguyen', preferred_name: 'Casey', role: 'coach', extra_roles: ['guardian'], wwcc_number: 'WWC7654321E', wwcc_expires_on: '2029-01-31' };

export const user = mode === 'home' ? { id: casey.id, email: casey.email } : { id: admin.id, email: admin.email };

const memberships = {
  [jordan.id]: [
    { team_id: squads[1].id, team_role: 'athlete', coach_title: null, selection: null, team: { ...squads[1] } },
    { team_id: squads[4].id, team_role: 'coach', coach_title: 'assistant_coach', selection: null, team: { ...squads[4] } },
  ],
  [casey.id]: [
    { team_id: squads[3].id, team_role: 'coach', coach_title: 'head_coach', selection: null, team: { ...squads[3] } },
  ],
};

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  const eq = (key) => params.get(key)?.replace(/^eq\./, '');
  if (table === 'profiles') {
    const id = eq('id');
    if (single) return [admin, jordan, casey].find((p) => p.id === id) ?? null;
    return [admin, jordan, casey];
  }
  if (table === 'teams') return squads;
  if (table === 'team_members') return memberships[eq('profile_id')] ?? [];
  if (table === 'guardianships') return mode === 'home' ? [{ guardian_id: casey.id, athlete_id: uuid(20) }] : [];
  if (table === 'rpc/my_athletes') return [{ profile_id: uuid(20), full_name: 'Mia Nguyen' }];
  if (table === 'team_captains' || table === 'calendars' || table === 'message_recipients' || table === 'fixtures') return [];
  if (table === 'rpc/visible_injuries' || table === 'rpc/award_slots') return [];
  return undefined;
}

export const ics = () => 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR';

export const shots = mode === 'home'
  ? [{ name: 'home-two-roles', path: '/', height: 1100 }]
  : [{ name: 'member-roles', path: `/admin/${jordan.id}`, height: 1900 }];
