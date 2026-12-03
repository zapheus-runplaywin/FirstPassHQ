// Club password: an admin for the admin screen, and a new member on the join screen (AS_NEW=1).
// AS_NEW=apple: a new member who signed in with Apple and Hide My Email (`join-hidden-email.png`).
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const apple = process.env.AS_NEW === 'apple';
const asNew = process.env.AS_NEW === '1' || apple;
export const user = apple ? { id: uuid(2), email: 'x7k2m9qp4d@privaterelay.appleid.com' } : asNew ? { id: uuid(2), email: 'new@example.com' } : { id: uuid(1), email: 'admin@example.com' };

const profile = {
  id: user.id, email: user.email, full_name: apple ? 'Sample Apple Member' : asNew ? '' : 'Matt', playhq_email: null,
  role: asNew ? 'guest' : 'admin', status: asNew ? 'pending' : 'approved',
  requested_role: null, requested_team_id: null, join_requested_at: null,
};
const squads = [
  { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null },
  { id: uuid(102), name: 'Open Squad', sort_order: 2, kind: 'squad', season: 2026, squad_id: null },
];

export function handle({ path }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'rpc/club_policies') return { privacy_policy_url: 'https://example.com/privacy', safeguarding_policy_url: 'https://example.com/safeguarding', code_of_conduct_url: 'https://example.com/conduct', policy_version: '2026-1' };
  if (table === 'profiles') return profile;
  if (table === 'teams') return squads;
  if (table === 'rpc/join_password_required') return !apple;
  if (table === 'calendars' || table === 'team_members') return [];
  return undefined;
}

export const shots = apple
  ? [{ name: 'join-hidden-email', path: '/join', height: 1500, fill: { 'DD/MM/YYYY': '02/07/1999' }, click: ['Athlete'] }]
  : asNew
  ? [{ name: '2-join', path: '/join', height: 1500, fill: { 'DD/MM/YYYY': '02/07/1999' }, click: ['Athlete'] }]
  : [{ name: '3-admin-club-password', path: '/admin/club-password' }, { name: '4-home-admin', path: '/', height: 1100 }];
