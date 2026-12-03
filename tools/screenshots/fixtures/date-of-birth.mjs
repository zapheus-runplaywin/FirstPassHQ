// Date of birth at Join (child-safety finding 6). MODE=join|waiting|admin|under13.
// under13: a child under 13 turned away at Join (W11), with the Delete account link.
// join: a 13-year-old asking to join as an athlete, with a parent's email.
// waiting: the same child waiting for approval, asked to have a parent join.
// admin: the admin opening the child's request, with Date of birth started
// from the date they gave (the guardian search starts from the parent's email).
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'join';
const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: null, status: 'approved', date_of_birth: null, declared_date_of_birth: null,
  guardian_email: null, wwcc_number: null, wwcc_expires_on: null, extra_roles: [],
};
const p = (n, full_name, role, extra = {}) => ({ ...base, id: uuid(n), email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, full_name, role, ...extra });

const admin = p(1, 'Matt', 'admin', { verified_at: '2026-09-01T00:00:00Z' });
const squad = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, archived: false };
const teams = [{ ...squad, id: uuid(101), name: 'Mixed Open Squad', sort_order: 1 }, squad];
const kid = p(10, 'Riley Lee', 'guest', {
  status: 'pending', requested_role: 'athlete', requested_team_id: squad.id, join_requested_at: '2026-10-12T02:00:00Z',
  declared_date_of_birth: '2013-03-14', guardian_email: 'sam.lee@example.com',
});
const mum = p(20, 'Sam Lee', 'guardian', { email: 'sam.lee@example.com', playhq_email: 'sam.lee@example.com', verified_at: '2026-09-02T00:00:00Z' });
const newcomer = p(30, 'Riley Lee', 'guest', { email: 'riley@example.com', status: 'pending' });
const people = [admin, kid, mum];

const me = { join: newcomer, waiting: kid, admin, request: admin, under13: newcomer }[mode];
export const user = { id: me.id, email: me.email };
const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'rpc/club_policies') return { privacy_policy_url: 'https://example.com/privacy', safeguarding_policy_url: 'https://example.com/safeguarding', code_of_conduct_url: 'https://example.com/conduct', policy_version: '2026-1' };
  if (table === 'rpc/join_password_required') return false;
  if (table === 'rpc/my_verification_code') return '482915';
  if (table === 'rpc/safeguarding_contacts') return {
    child_safety_officer_id: uuid(40), child_safety_officer_name: 'Jo Harris', complaints_manager_id: uuid(41), complaints_manager_name: 'Pat Nguyen',
    governing_body_name: 'Netball WA', governing_body_phone: '08 9380 3700', governing_body_url: 'https://example.com/complaints', policy_url: 'https://example.com/safeguarding',
  };
  if (table === 'profiles') {
    const id = eq(params, 'id');
    if (id) return people.find((x) => x.id === id) ?? me;
    return single ? me : people.filter((x) => x.status === 'approved');
  }
  if (table === 'teams') return teams;
  if (table === 'team_members' || table === 'guardianships') return [];
  if (table === 'rpc/admin_volunteer_exemptions') return [];
  if (table === 'rpc/admin_date_of_birth_record') return null;
  if (table === 'calendars' || table === 'message_recipients') return [];
  return undefined;
}

export const shots = {
  join: [{
    name: '1-join-under-18', path: '/join', height: 1500, fill: { 'DD/MM/YYYY': '14/03/2013' }, click: ['Athlete'],
    then: { fill: { 'The email they’ll sign in with': 'sam.lee@example.com' } },
  }],
  waiting: [{ name: '2-waiting-under-18', path: '/', height: 2200, settle: 800 }],
  under13: [{
    name: '5-join-under-13', path: '/join', height: 1700, fill: { 'DD/MM/YYYY': '14/03/2015' }, click: ['Athlete'],
    then: { click: ['Send request'] }, settle: 500,
  }],
  // The full record behind the request's summary (redesign item 8).
  admin: [
    { name: '3-member-date-of-birth', path: `/admin/${kid.id}`, height: 1600, click: ['Full record'] },
    { name: '4-member-date-checked', path: `/admin/${kid.id}`, height: 2000, click: ['Full record'], settle: 500 },
  ],
  // The request as one decision: its summary, Don't approve's reasons, and the full record's top.
  request: [
    { name: 'join-request', path: `/admin/${kid.id}`, height: 676, settle: 500 },
    { name: 'join-request-decline', path: `/admin/${kid.id}`, height: 700, click: ["Don't approve"], scroll: 2000, settle: 500 },
    { name: 'member-new', path: `/admin/${kid.id}`, height: 700, click: ['Full record'], settle: 500 },
  ],
}[mode];
