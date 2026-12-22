// Policy and conflict registers (customer review R9). MODE=committee|owner|admin|conflict|coach.
// committee: a committee member's Registers menu, the policy register and this season's conflicts.
// owner: the committee member recording a review of a policy they own.
// admin: an admin adding a policy (owner chosen). conflict: an admin changing a conflict entry.
// coach: a coach declaring a conflict of interest for the season. settings: the switch in Club settings.
// The registers start off, so this exports a club profile with them on, and every shot sets cachedClub.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'committee';
export const clubProfile = { ...thunderProfile, features: { registers: true } };

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-09-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: '1980-01-01', wwcc_number: 'WWC1', wwcc_expires_on: '2028-01-01', stood_down_at: null,
};
const people = {
  committee: { ...base, id: uuid(3), email: 'kim@example.com', full_name: 'Kim Walsh', role: 'committee', preferred_name: 'Kim', title: 'Secretary' },
  admin: { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' },
  coach: { ...base, id: uuid(11), email: 'sam@example.com', full_name: 'Sam Rivera', role: 'coach' },
  manager: { ...base, id: uuid(13), email: 'priya@example.com', full_name: 'Priya Shah', role: 'manager' },
  president: { ...base, id: uuid(4), email: 'lee@example.com', full_name: 'Lee Grant', role: 'committee', title: 'President' },
};
const who = { owner: 'committee', conflict: 'admin', settings: 'admin' }[mode] ?? mode;
const me = people[who];
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null };
const memberships = who === 'coach' ? [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }] : [];

const day = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();

const policy = (n, title, owner, version, review_on, extra = {}) => ({
  id: uuid(900 + n), title, owner_id: owner ? owner.id : null, owner_name: owner ? owner.full_name : null, version,
  link: `https://westcoastthunder.example/policies/${n}.pdf`, review_on, notes: null,
  last_reviewed_at: null, last_reviewed_by_name: null, updated_at: ago(30), ...extra,
});
const policies = [
  policy(1, 'Privacy Policy', people.president, '1.2', day(-6), { last_reviewed_at: ago(371), last_reviewed_by_name: 'Lee Grant' }),
  policy(2, 'Child Safeguarding Policy', people.committee, '3.0', day(21), { last_reviewed_at: ago(344), last_reviewed_by_name: 'Kim Walsh', notes: 'Based on the Netball WA template. Approved by the committee.' }),
  policy(3, 'Code of Conduct', people.coach, '2.1', day(140)),
  policy(4, 'Concussion Policy', people.manager, '1.0', day(250), { link: null }),
];

const conflict = (n, name, roles, has_conflict, details, declared) => ({
  profile_id: uuid(n), name, roles, declared, has_conflict: declared ? has_conflict : null,
  details, declared_at: declared ? ago(declared) : null, changed_by_name: null,
});
const conflicts = [
  conflict(11, 'Sam Rivera', ['coach'], true, 'My daughter Mia trials for the 17 & Under team I select. I step out of the panel when she is discussed.', 12),
  conflict(4, 'Lee Grant', ['committee'], true, 'Lee Grant Physio sponsors the club and treats some athletes privately.', 20),
  conflict(3, 'Kim Walsh', ['committee'], false, null, 15),
  conflict(14, 'Tom Becker', ['coach'], false, null, 9),
  conflict(12, 'Jess Okafor', ['coach'], null, null, 0),
  conflict(5, 'Alex Morgan', ['committee'], null, null, 0),
];

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? Object.values(people) : me;
  if (table === 'team_members') return memberships;
  if (table === 'team_captains' || table === 'club_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'teams') return [squad];
  if (table === 'calendars' || table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'rpc/conduct_season') return 2026;
  if (table === 'rpc/policy_register_list') return policies;
  if (table === 'rpc/my_policy_reviews') return policies.filter((p) => p.owner_id === me.id && p.review_on <= day(30));
  if (table === 'rpc/conflict_register_seasons') return [2026, 2025];
  if (table === 'rpc/conflict_register') return conflicts;
  if (table === 'rpc/my_conflict_declaration') {
    return single
      ? { required: true, season: 2026, has_conflict: null, details: null, declared_at: null }
      : [{ required: true, season: 2026, has_conflict: null, details: null, declared_at: null }];
  }
  if (table === 'check_ins') return single ? null : [];
  if (table === 'rpc/record_retention') return { enabled: false, check_ins_months: 12, goals_months: 12, messages_months: 36, attendance_months: 12, certificates_months: 12, access_log_months: 84, updated_by_name: null, updated_at: null };
  return undefined;
}

export const shots = {
  committee: [
    { name: 'registers', path: '/registers', height: 900, cachedClub: true },
    { name: 'registers-policies', path: '/registers/policies', height: 1800, cachedClub: true },
    { name: 'registers-conflicts', path: '/registers/conflicts', height: 1800, cachedClub: true },
  ],
  owner: [{ name: 'registers-review', path: `/registers/review?id=${uuid(902)}`, height: 1500, cachedClub: true }],
  admin: [{
    name: 'registers-policy', path: '/registers/policy', height: 1900, cachedClub: true,
    fill: [['Such as Child Safeguarding Policy', 'Social Media Policy'], ['Name or email', 'Kim']],
    click: ['Kim Walsh'],
    then: { fill: [['Such as 2.1 or March 2026', '1.0'], ['https:// on the club website or shared drive', 'https://westcoastthunder.example/policies/social-media.pdf']] },
  }],
  settings: [{ name: 'club-settings-registers', path: '/admin/club/features', height: 700, cachedClub: true, fill: { 'For example, goals': 'registers' }, click: ['Policy and conflict registers'] }],
  conflict: [{ name: 'registers-conflict', path: `/registers/conflict?profile=${uuid(11)}&season=2026&name=Sam%20Rivera`, height: 1200, cachedClub: true }],
  coach: [{
    name: 'declare-conflicts', path: '/declare-conflicts', height: 1400, cachedClub: true,
    click: ['A conflict to declare'],
    then: { fill: [['Such as: my daughter plays in the 17 and under team I select', 'My daughter Mia trials for the 17 & Under team I select. I step out of the panel when she is discussed.']] },
  }],
}[mode];
