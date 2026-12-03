// Administration area. Admin signed in with requests waiting.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null, status: 'approved' };
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' };
const squad = { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
export const user = { id: admin.id, email: admin.email };

export function handle({ method, path }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return method === 'HEAD' ? [{}, {}] : admin;
  if (table === 'team_members') return [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }];
  if (table === 'teams') return [squad];
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return method === 'HEAD' ? [{}] : [];
  return undefined;
}

export const shots = [
  { name: '1-home', path: '/', height: 844 },
  { name: '2-administration', path: '/administration', height: 844 },
];
