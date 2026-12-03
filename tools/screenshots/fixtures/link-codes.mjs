// Linking a parent to their child with the child's link code.
// MODE=waiting|locked|join|guardian|admin|parent.
// waiting: a 13-year-old asking to join, with their link code to share (crop to waiting-under-18.png).
// locked: an approved child with no verified parent linked yet: only the code, help and leaving (locked-child.png).
// join: a parent asking to join, with the child's code field and no squad (join-guardian.png).
// guardian: the parent waiting for approval, having entered the code (guardian-enter-code.png).
// admin: the admin opening the child's page: locked, and the parent who entered the code (member-link-request.png).
// parent: the admin opening the parent's page: the child whose code they entered (member-link-parent.png).
// linked: the admin opening the child's page once a verified parent is linked (member-under-18.png).
// Sample people only.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'waiting';
const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: null, status: 'approved', date_of_birth: null, declared_date_of_birth: null,
  guardian_email: null, wwcc_number: null, wwcc_expires_on: null, extra_roles: [], preferred_name: null, title: null,
  head_physio: false, stood_down_at: null,
};
const p = (n, full_name, role, extra = {}) => ({ ...base, id: uuid(n), email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, full_name, role, ...extra });

const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString();
const admin = p(1, 'Matt', 'admin', { verified_at: '2026-09-01T00:00:00Z' });
const squad = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, archived: false };
const teams = [{ ...squad, id: uuid(101), name: 'Mixed Open Squad', sort_order: 1 }, squad];
const waitingKid = p(10, 'Riley Lee', 'guest', {
  status: 'pending', requested_role: 'athlete', requested_team_id: squad.id, join_requested_at: '2026-10-12T02:00:00Z',
  declared_date_of_birth: '2013-03-14', guardian_email: 'sam.lee@example.com',
});
// Approved by an admin, in the 17 & Under Squad, with no verified parent linked yet.
const lockedKid = p(11, 'Riley Lee', 'athlete', { date_of_birth: '2013-03-14', verified_at: null });
const newParent = p(20, 'Sam Lee', 'guest', { email: 'sam.lee@example.com', status: 'pending' });
const pendingParent = p(20, 'Sam Lee', 'guest', {
  email: 'sam.lee@example.com', status: 'pending', requested_role: 'guardian', playhq_email: 'sam.lee@example.com',
  join_requested_at: '2026-10-13T02:00:00Z', declared_date_of_birth: '1984-07-02',
});
const linkedMum = p(21, 'Sam Lee', 'guardian', { email: 'sam.lee@example.com', verified_at: '2026-10-14T01:00:00Z', date_of_birth: '1984-07-02' });
const people = mode === 'linked' ? [admin, lockedKid, linkedMum] : [admin, lockedKid];

const me = { waiting: waitingKid, locked: lockedKid, join: newParent, guardian: pendingParent, admin, parent: admin, linked: admin }[mode];
export const user = { id: me.id, email: me.email };
const eq = (params, key) => (params.get(key)?.startsWith('eq.') ? params.get(key).slice(3) : undefined);
const inList = (params, key) => params.get(key)?.match(/^in\.\((.*)\)$/)?.[1].split(',').map((s) => s.replace(/"/g, ''));

const linkCode = { waiting: true, code: '7KQ4MD', expires_at: inDays(6), parents_waiting: [] };
const request = { guardian_id: pendingParent.id, athlete_id: lockedKid.id };

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'rpc/club_policies') return { privacy_policy_url: 'https://example.com/privacy', safeguarding_policy_url: 'https://example.com/safeguarding', code_of_conduct_url: 'https://example.com/conduct', policy_version: '2026-1' };
  if (table === 'rpc/join_password_required') return false;
  if (table === 'rpc/my_verification_code') return '482915';
  if (table === 'rpc/my_link_code') {
    const row = me === waitingKid || me === lockedKid ? linkCode : { waiting: false, code: null, expires_at: null, parents_waiting: [] };
    return single ? row : [row];
  }
  if (table === 'rpc/my_link_requests') {
    return me === pendingParent ? [{ athlete_id: lockedKid.id, athlete_name: 'Riley Lee', requested_at: '2026-10-13T02:05:00Z' }] : [];
  }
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
  if (table === 'team_members') {
    // The locked child is in the 17 & Under Squad; nobody else is placed.
    const ids = inList(params, 'profile_id');
    if (ids) return ids.includes(lockedKid.id) ? [{ profile_id: lockedKid.id, team_id: squad.id }] : [];
    if (eq(params, 'profile_id') === lockedKid.id && (mode === 'admin' || mode === 'linked')) {
      return [{ team_id: squad.id, team_role: 'athlete', coach_title: null, selection: null, team: { archived: false } }];
    }
    return [];
  }
  if (table === 'guardian_link_requests') return mode === 'admin' || mode === 'parent' ? [request] : [];
  if (table === 'guardianships') return mode === 'linked' ? [{ guardian_id: linkedMum.id, athlete_id: lockedKid.id }] : [];
  if (table === 'guardianship_history') return [];
  if (table === 'rpc/admin_volunteer_exemptions') return [];
  if (table === 'rpc/admin_date_of_birth_record') return single ? { recorded_by_name: 'Matt', recorded_at: '2026-10-14T01:00:00Z' } : [];
  if (table === 'calendars' || table === 'message_recipients' || table === 'policy_acknowledgements') return [];
  if (table === 'stand_downs' || table === 'screening_notices') return [];
  if (table === 'rpc/log_record_view') return null;
  return undefined;
}

export const shots = {
  waiting: [{ name: '1-waiting-under-18', path: '/', height: 2400, settle: 800 }],
  locked: [{ name: '2-locked-child', path: '/', height: 2200, settle: 800 }],
  join: [{
    name: '3-join-guardian', path: '/join', height: 1700, fill: { 'DD/MM/YYYY': '02/07/1984' }, click: ['Guardian'],
    then: { fill: { 'Email used to register with PlayHQ': 'sam.lee@example.com', '7KQ-4MD': '7KQ-4MD' } },
  }],
  guardian: [{ name: '4-guardian-enter-code', path: '/', height: 2000, settle: 800 }],
  admin: [{ name: '5-member-link-request', path: `/admin/${lockedKid.id}`, height: 3600, settle: 800 }],
  linked: [{ name: '7-member-under-18', path: `/admin/${lockedKid.id}`, height: 3600, settle: 800 }],
  parent: [{ name: '6-member-link-parent', path: `/admin/${pendingParent.id}`, height: 3600, settle: 800 }],
}[mode];
