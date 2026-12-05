// Children who won't use the app, run by their parent (HQ, 19 November 2026).
// MODE=join|home|admin.
// join: a parent asking to join, saying their child won't use the app (no-app-child-join.png).
// home: the parent waiting for approval, with the child they asked the club to add (no-app-child-home.png).
// admin: the admin on the parent's page, checking and adding the child (no-app-child-admin.png).
// account: the parent, once the child has their own account, saying whose link code it is (no-app-child-account.png).
// Sample people only.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'join';
const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: null, status: 'approved', date_of_birth: null, declared_date_of_birth: null,
  guardian_email: null, wwcc_number: null, wwcc_expires_on: null, extra_roles: [], preferred_name: null, title: null,
  head_physio: false, stood_down_at: null, no_sign_in: false,
};
const p = (n, full_name, role, extra = {}) => ({ ...base, id: uuid(n), email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, full_name, role, ...extra });

const admin = p(1, 'Matt', 'admin', { verified_at: '2026-09-01T00:00:00Z', wwcc_number: 'WWC0001', wwcc_expires_on: '2028-01-01' });
const squad = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, archived: false };
const team = { ...squad, id: uuid(105), name: '17 & Under', kind: 'team', squad_id: squad.id, sort_order: 5 };
const teams = [{ ...squad, id: uuid(101), name: 'Mixed Open Squad', sort_order: 1 }, squad, team];
const newParent = p(20, 'Sam Lee', 'guest', { email: 'sam.lee@example.com', status: 'pending' });
const pendingParent = p(20, 'Sam Lee', 'guest', {
  email: 'sam.lee@example.com', status: 'pending', requested_role: 'guardian', playhq_email: 'sam.lee@example.com',
  join_requested_at: '2026-11-19T02:00:00Z', declared_date_of_birth: '1984-07-02',
  verified_at: mode === 'admin' ? '2026-11-19T03:00:00Z' : null, verification_method: mode === 'admin' ? 'playhq' : null,
});
const request = {
  id: uuid(900), guardian_id: pendingParent.id, full_name: 'Charlie Lee', date_of_birth: '2016-05-04',
  team_id: squad.id, team_name: squad.name, requested_at: '2026-11-19T02:01:00Z',
};
const people = [admin];
const approvedParent = p(21, 'Sam Lee', 'guardian', { email: 'sam.lee@example.com', verified_at: '2026-11-19T03:00:00Z' });
const child = { id: uuid(30), full_name: 'Charlie Lee' };

const me = { join: newParent, home: pendingParent, admin, account: approvedParent }[mode];
export const user = { id: me.id, email: me.email };
const eq = (params, key) => (params.get(key)?.startsWith('eq.') ? params.get(key).slice(3) : undefined);
const inList = (params, key) => params.get(key)?.match(/^in\.\((.*)\)$/)?.[1].split(',').map((s) => s.replace(/"/g, ''));

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'rpc/club_policies') return { privacy_policy_url: 'https://example.com/privacy', safeguarding_policy_url: 'https://example.com/safeguarding', code_of_conduct_url: 'https://example.com/conduct', policy_version: '2026-1' };
  if (table === 'rpc/join_password_required') return false;
  if (table === 'rpc/my_verification_code') return '482915';
  if (table === 'rpc/my_link_code') {
    const row = { waiting: false, code: null, expires_at: null, parents_waiting: [] };
    return single ? row : [row];
  }
  if (table === 'rpc/my_link_requests') return [];
  if (table === 'rpc/my_no_app_children') return mode === 'account' ? [child] : [];
  if (table === 'rpc/my_child_consents') {
    return mode === 'account' ? [{ athlete_id: child.id, full_name: child.full_name, data: true, health: true, publish: false, can_consent: true }] : [];
  }
  if (table === 'rpc/my_no_app_child_requests') {
    return me === pendingParent ? [{ id: request.id, full_name: request.full_name, date_of_birth: request.date_of_birth, team_name: request.team_name, requested_at: request.requested_at }] : [];
  }
  if (table === 'rpc/admin_no_app_child_requests') return [request];
  if (table === 'rpc/safeguarding_contacts') return {
    child_safety_officer_id: uuid(40), child_safety_officer_name: 'Jo Harris', complaints_manager_id: uuid(41), complaints_manager_name: 'Pat Nguyen',
    governing_body_name: 'Netball WA', governing_body_phone: '08 9380 3700', governing_body_url: 'https://example.com/complaints', policy_url: 'https://example.com/safeguarding',
  };
  if (table === 'profiles') {
    const id = eq(params, 'id');
    const everyone = [...people, pendingParent];
    if (id) return everyone.find((x) => x.id === id) ?? me;
    const ids = inList(params, 'id');
    if (ids) return everyone.filter((x) => ids.includes(x.id));
    return single ? me : people.filter((x) => x.status === 'approved');
  }
  if (table === 'teams') return teams;
  if (table === 'team_members' || table === 'guardian_link_requests' || table === 'guardianships') return [];
  if (table === 'guardianship_history') return [];
  if (table === 'rpc/admin_volunteer_exemptions') return [];
  if (table === 'rpc/admin_date_of_birth_record') return single ? null : [];
  if (table === 'calendars' || table === 'message_recipients' || table === 'policy_acknowledgements') return [];
  if (table === 'stand_downs' || table === 'screening_notices') return [];
  if (table === 'rpc/log_record_view') return null;
  return undefined;
}

export const shots = {
  join: [{
    name: '1-no-app-child-join', path: '/join', height: 2400, fill: { 'DD/MM/YYYY': '02/07/1984' }, click: ['Guardian'],
    then: {
      fill: { 'Email used to register with PlayHQ': 'sam.lee@example.com' },
      click: ['No, they won’t use the app'],
    },
  }],
  home: [{ name: '2-no-app-child-home', path: '/', height: 2400, settle: 800 }],
  admin: [{ name: '3-no-app-child-admin', path: `/admin/${pendingParent.id}`, height: 3600, settle: 800, click: ['Check and add Charlie Lee'] }],
  account: [{ name: '4-no-app-child-account', path: '/children', height: 2400, settle: 800, click: ['Charlie Lee’s new account'] }],
}[mode];
