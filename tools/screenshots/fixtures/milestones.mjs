// The club milestones wall (docs/specs/milestones.md). MODE=athlete|child|parent|admin.
// athlete: the wall (last 12 months and Earlier), the Team tab card and leaving the wall on Your details.
// child: a member under 18's wall, the same as everyone's (their own milestone marked as theirs).
// parent: the Milestones question on a child's consent screen.
// admin: To approve, Add one, On the wall, what HQ counts from, the wall with its approve card,
// and the Milestones switch in Club features.
// Milestones start off, so this exports a club profile with them on, and every shot sets cachedClub.
// Sample people only. The clock is pinned to 11 December 2026 in Perth.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
// Club records on too, so adults see the way to them and an adult's record on the wall.
export const clubProfile = { ...thunderProfile, features: { milestones: true, fitnessTests: true, clubRecords: true } };

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-02-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], head_physio: false, date_of_birth: '1994-05-05', wwcc_number: null, wwcc_expires_on: null,
  wwcc_exempt_reason: null, stood_down_at: null,
};
const people = {
  athlete: { ...base, id: uuid(31), email: 'tayla@example.com', full_name: 'Tayla Brooks', role: 'athlete' },
  child: { ...base, id: uuid(41), email: 'mia@example.com', full_name: 'Mia Chen', role: 'athlete', date_of_birth: '2011-03-14' },
  parent: { ...base, id: uuid(51), email: 'dana@example.com', full_name: 'Dana Chen', role: 'guardian' },
  admin: { ...base, id: uuid(1), email: 'alex@example.com', full_name: 'Alex Admin', role: 'admin', wwcc_number: 'WWC0100001', wwcc_expires_on: '2028-03-01' },
};
const me = people[mode];
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null };
const open = { id: uuid(102), name: 'Open A', sort_order: 1, kind: 'team', season: 2026, squad_id: null, selections_completed_at: null };
const memberships = {
  athlete: [{ team_role: 'athlete', coach_title: null, selection: null, team: open }],
  child: [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }],
  parent: [{ team_role: 'guardian', coach_title: null, selection: null, team: squad }],
  admin: [],
}[mode];

const m = (id, member_name, kind, value, title, achieved_on, extra = {}) => ({
  id: uuid(id), member_name, is_child: false, is_me: false, kind, value, team_name: null, title, achieved_on, ...extra,
});
const wall = [
  // A child's shows to everyone, with a parent's yes, by first name and last initial.
  m(901, 'Mia C.', 'custom', null, 'Selected in the state 17 & Under squad', '2026-12-06', { is_child: true, is_me: mode === 'child' }),
  m(902, 'Tayla Brooks', 'games', 100, '100 games for the club', '2026-11-29', { is_me: mode === 'athlete', team_name: 'Open A' }),
  m(903, 'Kim Walsh', 'years', 10, '10 years with the club', '2026-09-01'),
  // An adult's club record: never on a member under 18's wall (the database leaves it out).
  m(907, 'Sam Rivera', 'record', null, 'Club record: Bronco, 4:41', '2026-08-26', { team_name: 'Bronco' }),
  m(904, 'Ava Thompson', 'custom', null, 'Named club captain for 2027', '2026-08-20'),
  m(905, 'Priya Shah', 'games', 50, '50 games for the club', '2025-07-12', { team_name: 'Open A' }),
  m(906, 'Jess Okafor', 'years', 5, '5 years with the club', '2025-02-01'),
];

const suggestions = [
  {
    profile_id: uuid(31), member_name: 'Tayla Brooks', is_child: false, kind: 'games', value: 150, team_id: open.id, team_name: 'Open A',
    title: '150 games for the club', achieved_on: '2026-12-06',
    how: '112 games before HQ (entered by an admin) + 38 PlayHQ games of their squads and teams since they were placed in them = 150. 2 more were days they were away and aren’t counted. HQ doesn’t know who took the court: check before you approve.',
    consent: true,
  },
  {
    profile_id: uuid(66), member_name: 'Zoe Martin', is_child: true, kind: 'games', value: 50, team_id: squad.id, team_name: '17 & Under Squad',
    title: '50 games for the club', achieved_on: '2026-12-06',
    how: '0 games before HQ (entered by an admin) + 50 PlayHQ games of their squads and teams since they were placed in them = 50. HQ doesn’t know who took the court: check before you approve.',
    consent: false,
  },
  {
    profile_id: uuid(61), member_name: 'Jess Okafor', is_child: false, kind: 'years', value: 5, team_id: null, team_name: null,
    title: '5 years with the club', achieved_on: '2026-12-11', how: 'With the club since 2021 (entered by an admin).', consent: true,
  },
  {
    profile_id: uuid(46), member_name: 'Sam Rivera', is_child: false, kind: 'record', value: null, team_id: null, team_name: 'Back squat',
    title: 'Club record: Back squat, 140 kg × 3', achieved_on: '2026-12-09',
    how: 'The open club record for Back squat, from a result a coach recorded.', consent: true,
  },
];
const adminWall = [
  { ...wall[1], profile_id: uuid(31), showing: true, decided_by_name: 'Alex Admin' },
  { ...m(901, 'Mia Chen', 'custom', null, 'Selected in the state 17 & Under squad', '2026-12-06', { is_child: true }), profile_id: uuid(41), showing: true, decided_by_name: 'Alex Admin' },
  { ...m(909, 'Riley Young', 'custom', null, 'Selected in the state 17 & Under team', '2026-10-02', { is_child: true }), profile_id: uuid(62), showing: false, decided_by_name: 'Alex Admin' },
  { ...wall[2], profile_id: uuid(63), showing: true, decided_by_name: 'Alex Admin' },
];
const choosable = [
  { ...base, id: uuid(64), email: 'ava@example.com', full_name: 'Ava Thompson', role: 'athlete' },
  { ...base, id: uuid(65), email: 'avery@example.com', full_name: 'Avery Lim', role: 'coach' },
];

const children = [
  { athlete_id: uuid(41), full_name: 'Mia Chen', data: true, health: true, publish: false, celebrate: false, can_consent: true, check_ins_on: true, streams_on: true, milestones_on: true },
];

export function handle({ path, params, body }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? choosable : me;
  if (table === 'team_members') return memberships;
  if (table === 'team_captains' || table === 'club_captains') return [];
  if (table === 'teams') return [squad, open];
  if (table === 'calendars' || table === 'message_recipients') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'rpc/milestone_wall') return mode === 'child' ? wall.filter((x) => x.kind !== 'record') : wall;
  if (table === 'rpc/admin_milestone_suggestions') return mode === 'admin' ? suggestions : [];
  if (table === 'rpc/admin_milestones') return adminWall;
  if (table === 'rpc/admin_milestone_details') return [{ club_since_year: 2014, games_before_hq: 112, milestones_off: false }];
  if (table === 'rpc/my_milestones_off') return false;
  if (table === 'rpc/my_child_consents') return mode === 'parent' ? children : [];
  if (table === 'rpc/child_consent_history') return [];
  if (table === 'rpc/club_policies') return { privacy_policy_url: 'https://example.com/privacy', safeguarding_policy_url: 'https://example.com/safeguarding', policy_version: '2026.1' };
  if (table === 'rpc/admin_safety_todos') return { wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0, exemptions_ending: 0 };
  if (table === 'rpc/child_activity_new') return [];
  if (table === 'rpc/my_medical_reviews') return [];
  return undefined;
}

const at = { clock: '2026-12-11T04:00:00Z', timezone: 'Australia/Perth', cachedClub: true };
export const shots = {
  athlete: [
    { name: 'milestones-wall', path: '/milestones', height: 760, ...at },
    { name: 'milestones-earlier', path: '/milestones', height: 600, click: ['Earlier'], ...at },
    { name: 'milestones-team-card', path: '/team', height: 700, ...at },
    { name: 'milestones-leave', path: '/my-details', height: 2600, fullPage: true, ...at },
  ],
  child: [
    { name: 'milestones-child', path: '/milestones', height: 760, ...at },
  ],
  parent: [
    { name: 'milestones-consent', path: `/consent/${uuid(41)}`, height: 700, scroll: 2000, ...at },
  ],
  admin: [
    { name: 'milestones-approve', path: '/milestones/approve', height: 1500, ...at },
    { name: 'milestones-add', path: '/milestones/approve', height: 900, click: ['Add one'], then: { fill: [['Name or email', 'av']] }, ...at },
    { name: 'milestones-on-wall', path: '/milestones/approve', height: 1100, click: ['On the wall'], ...at },
    { name: 'milestones-details', path: `/milestones/details/${uuid(31)}`, height: 760, ...at },
    { name: 'milestones-admin-wall', path: '/milestones', height: 760, ...at },
    { name: 'club-settings-milestones', path: '/admin/club/features', height: 700, fill: { 'For example, goals': 'milestones' }, click: ['Milestones'], ...at },
    // The five newer features opened in the A to Z list, and Club records alone, for the videos.
    { name: 'club-settings-newer', path: '/admin/club/features', height: 2600, click: ['Community hours', 'Game day card', 'Milestones', 'Tests and records'], ...at },
    { name: 'club-settings-club-records', path: '/admin/club/features', height: 700, fill: { 'For example, goals': 'records' }, click: ['Club records'], ...at },
  ],
}[mode];
