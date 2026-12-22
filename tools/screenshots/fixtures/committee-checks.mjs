// Committee checks required from a date (child safety audit finding 16).
// MODE=home|admin|statistician|lapsed.
//   home         - a committee member approved before checks were needed, with no check yet
//   admin        - Safeguarding settings with the Committee and Statistician checks required from dates
//   statistician - a statistician with no check yet, before the statistician checks date
//   lapsed       - an admin whose check expired over 30 days ago (no under 18s' injuries)
// Sample people only.
import * as consents from './consents.mjs';
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'home';
const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const from = day(60);
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, head_physio: false, extra_roles: [], date_of_birth: '1978-05-02', wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null, stood_down_at: null };
const member = {
  committee: { ...base, id: uuid(5), email: 'robin@example.com', full_name: 'Robin Hale', role: 'committee', title: 'Registrar' },
  statistician: { ...base, id: uuid(6), email: 'jordan@example.com', full_name: 'Jordan Pike', role: 'statistician', title: null },
  lapsed: { ...base, id: uuid(7), email: 'casey@example.com', full_name: 'Casey Moreau', role: 'admin', title: 'Club administrator', wwcc_number: '1234567A', wwcc_expires_on: day(-45) },
}[mode] ?? { ...base, id: uuid(5), email: 'robin@example.com', full_name: 'Robin Hale', role: 'committee', title: 'Registrar' };

export const user = mode === 'admin' ? consents.user : { id: member.id, email: member.email };

export function handle(req) {
  const table = req.path.replace('/rest/v1/', '');
  if (table === 'rpc/committee_checks_from') return mode === 'lapsed' ? day(-120) : from;
  if (table === 'rpc/statistician_checks_from') return day(75);
  if (table === 'rpc/my_admin_sees_children_injuries') return mode !== 'lapsed';
  if (mode === 'admin') return consents.handle(req);
  if (table === 'profiles') return req.method === 'HEAD' ? [{}] : req.single ? member : [member];
  if (table === 'rpc/my_volunteer_exemption') return null;
  if (table === 'rpc/new_concerns_count') return 0;
  if (table === 'rpc/is_safeguarding_officer') return false;
  if (table === 'rpc/is_club_captain') return false;
  if (['team_members', 'teams', 'guardianships', 'calendars', 'team_captains', 'message_recipients', 'check_ins'].includes(table)) return req.single ? null : [];
  return undefined;
}

export const shots = {
  home: [{ name: 'committee-check-due', path: '/', height: 1400 }],
  admin: [{ name: 'admin-committee-checks', path: '/admin/safeguarding', height: 700, click: ['Committee'], to: 'When checks are needed' }],
  statistician: [{ name: 'statistician-check-due', path: '/', height: 1400 }],
  lapsed: [{ name: 'admin-children-injuries-closed', path: '/', height: 1800 }],
}[mode];
