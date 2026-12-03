// A new club's first admin: the join screen of a club with no admin yet and a
// setup code waiting (first_admin_setup_open), with the name and code typed.
// Crop 0-1100 px to docs/user-guide/join-first-admin.png.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const user = { id: uuid(2), email: 'sam.first@example.com' };

const profile = {
  id: user.id, email: user.email, full_name: 'Sam First', playhq_email: null,
  role: 'guest', status: 'pending',
  requested_role: null, requested_team_id: null, join_requested_at: null,
};

export function handle({ path }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return profile;
  if (table === 'rpc/first_admin_setup_open') return true;
  if (table === 'rpc/join_password_required') return false;
  if (table === 'teams' || table === 'calendars' || table === 'team_members') return [];
  return undefined;
}

export const shots = [
  { name: 'join-first-admin', path: '/join', height: 1100, fill: { '7KQ4-MD2P-XY9Z': '7KQ4-MD2P-XY9Z' } },
];
