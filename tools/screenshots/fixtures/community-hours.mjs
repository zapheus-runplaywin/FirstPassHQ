// Community hours. MODE=athlete|log|guardian|coach|approve|committee|admin|settings|roles|coachown.
// athlete: an athlete's hours against the target, a log sent back and their logs.
// log: the athlete logging hours. guardian: a parent's view of their child's hours.
// coach: Athletes' hours, totals only. approve: the committee's logs to approve.
// committee: the committee's Community hours. admin: the same for an admin, with the target.
// settings: an admin's Target and extra hours.
// roles: an admin who gave community hours to coaches too (CH-22): Target and
// extra hours with Athletes and Coaches chosen, and Members' hours with a coach.
// coachown: a coach's own hours once coaches have community hours.
// Community hours start off, so this exports a club profile with them on, and every shot sets cachedClub.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
export const clubProfile = {
  ...thunderProfile,
  features: {
    communityHours: true,
    communityHoursRoles: mode === 'roles' || mode === 'coachown' ? ['athlete', 'coach'] : ['athlete'],
  },
};

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-09-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null,
};
const people = {
  athlete: { ...base, id: uuid(31), email: 'mia@example.com', full_name: 'Mia Chen', role: 'athlete', date_of_birth: '2004-03-14' },
  guardian: { ...base, id: uuid(41), email: 'li@example.com', full_name: 'Li Chen', role: 'guardian' },
  coach: { ...base, id: uuid(11), email: 'sam@example.com', full_name: 'Sam Rivera', role: 'coach', wwcc_number: 'WWC1', wwcc_expires_on: '2028-01-01' },
  committee: { ...base, id: uuid(3), email: 'kim@example.com', full_name: 'Kim Walsh', role: 'committee', preferred_name: 'Kim', title: 'Secretary', wwcc_number: 'WWC3', wwcc_expires_on: '2028-01-01' },
  admin: { ...base, id: uuid(1), email: 'alex@example.com', full_name: 'Alex Morgan', role: 'admin', wwcc_number: 'WWC2', wwcc_expires_on: '2028-01-01' },
};
const who = { log: 'athlete', approve: 'committee', settings: 'admin', roles: 'admin', coachown: 'coach' }[mode] ?? mode;
// Who community hours apply to: athletes only, unless an admin chose coaches too.
const appliesTo = mode === 'roles' || mode === 'coachown' ? ['athlete', 'coach'] : ['athlete'];
const me = people[who];
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: '20 & Under Squad', sort_order: 3, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null };
const memberships = {
  coach: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }],
  athlete: [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }],
}[who] ?? [];

const day = (days) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
const at = (days) => new Date(Date.now() - days * 86400000).toISOString();

const mia = { profile_id: uuid(31), full_name: 'Mia Chen', target_hours: 4, extra_hours: 2, approved_hours: 2.5, pending_hours: 1, returned_count: 1 };
const noah = { profile_id: uuid(35), full_name: 'Noah Chen', target_hours: 4, extra_hours: 0, approved_hours: 1.5, pending_hours: 1, returned_count: 0 };
const sam = { profile_id: uuid(11), full_name: 'Sam Rivera', target_hours: 4, extra_hours: 0, approved_hours: 3, pending_hours: 0.5, returned_count: 0 };
const home = {
  season: 2026, target_hours: 4, extra_label: 'AUSTEAM', target_set: true,
  people: mode === 'coachown'
    ? [{ ...sam, relation: 'self' }]
    : { athlete: [{ ...mia, relation: 'self' }], guardian: [{ ...noah, relation: 'guardian' }] }[who] ?? [],
  can_approve: who === 'committee' || who === 'admin',
  to_approve: who === 'committee' || who === 'admin' ? 3 : 0,
  sees_athletes: who !== 'athlete' && who !== 'guardian',
  can_set: who === 'admin',
  applies_to: appliesTo,
};

const log = (n, days, hours, what, status, extra = {}) => ({
  id: uuid(900 + n), season: 2026, done_on: day(days), hours, what, status, logged_by_name: null, created_at: at(days),
  decided_by_name: status === 'pending' ? null : 'Kim Walsh', decided_at: status === 'pending' ? null : at(days - 1),
  decision_note: null, can_change: status !== 'approved', ...extra,
});
const entries = who === 'guardian'
  ? [
    log(1, 2, 1, 'Scored two junior games, club courts', 'pending', { logged_by_name: 'Li Chen' }),
    log(2, 16, 1.5, 'Helped set up and pack down the club carnival', 'approved'),
  ]
  : [
    log(1, 3, 1, 'Scored the 13 & Under game', 'returned', { decision_note: 'Which game was it? Add the date and court, please.' }),
    log(2, 5, 1, 'Ran the warm-up at the junior clinic, club courts', 'pending'),
    log(3, 19, 1.5, 'Coached at the NetSetGO come-and-try morning', 'approved'),
    log(4, 33, 1, 'Sausage sizzle at the club fundraiser', 'approved'),
  ];

const waiting = [
  { id: uuid(901), profile_id: uuid(31), full_name: 'Mia Chen', is_child: false, done_on: day(5), hours: 1, what: 'Ran the warm-up at the junior clinic, club courts', logged_by_name: null, created_at: at(5) },
  { id: uuid(911), profile_id: uuid(35), full_name: 'Noah Chen', is_child: true, done_on: day(2), hours: 1, what: 'Scored two junior games, club courts', logged_by_name: 'Li Chen', created_at: at(2) },
  { id: uuid(912), profile_id: uuid(32), full_name: 'Ava Thompson', is_child: false, done_on: day(1), hours: 2.5, what: 'Umpired at the primary schools carnival', logged_by_name: null, created_at: at(1) },
];

const row = (id, full_name, approved, pending, extra = 0, is_child = false, groups = '20 & Under Squad') => ({
  profile_id: uuid(id), full_name, is_child, groups, target_hours: 4, extra_hours: extra, approved_hours: approved, pending_hours: pending,
});
const progress = [
  row(32, 'Ava Thompson', 1.5, 2.5),
  row(33, 'Leah Martin', 4, 0),
  row(31, 'Mia Chen', 2.5, 1, 2),
  row(35, 'Noah Chen', 1.5, 1, 0, true),
  row(34, 'Zoe Patel', 0, 0),
  row(36, 'Ruby Nguyen', 6.5, 0, 2),
  ...(appliesTo.includes('coach')
    ? [row(11, 'Sam Rivera', 3, 0.5, 0, false, '20 & Under Squad (coach)'), row(12, 'Jess Okafor', 4.5, 0, 0, false, 'Open A (coach)')]
    : []),
];

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [] : me;
  if (table === 'team_members') return memberships;
  if (table === 'team_captains' || table === 'club_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'teams') return params.get('select') === 'season' ? [{ season: 2026 }] : [squad];
  if (table === 'calendars' || table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'rpc/admin_safety_todos') return [{ wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0 }];
  if (table === 'rpc/community_hours_home') return home;
  if (table === 'rpc/community_hour_entries_of') return entries;
  if (table === 'rpc/community_hours_to_approve') return waiting;
  if (table === 'rpc/community_hours_progress') return progress;
  // No reminder showing (CH-20): the admin's card offers one.
  if (table === 'rpc/community_hours_reminder') return { id: null, ends_on: null, sent_on: null, sent_by_name: null, athletes: progress.filter((r) => r.approved_hours + r.pending_hours < r.target_hours + r.extra_hours).length };
  return undefined;
}

export const shots = {
  athlete: [
    { name: 'community-hours-athlete', path: '/community-hours', height: 1100, cachedClub: true },
  ],
  log: [{
    name: 'community-hours-log', path: `/community-hours/log?profile=${uuid(31)}`, height: 900, cachedClub: true,
    click: ['1.5'],
    then: { fill: [['For example, helped at the junior clinic at the club courts', 'Helped at the junior clinic, club courts']] },
  }],
  guardian: [{ name: 'community-hours-guardian', path: '/community-hours', height: 900, cachedClub: true }],
  coach: [{ name: 'community-hours-coach', path: '/community-hours/athletes', height: 900, cachedClub: true }],
  approve: [
    { name: 'community-hours-approve', path: '/community-hours/approve', height: 1100, cachedClub: true },
    // Sending a log back with a reason (the how-to videos, tools/videos).
    { name: 'community-hours-send-back', path: '/community-hours/approve', height: 1100, cachedClub: true, click: ['Send back'] },
  ],
  committee: [{ name: 'community-hours-committee', path: '/community-hours', height: 844, cachedClub: true }],
  admin: [
    { name: 'community-hours-admin', path: '/community-hours', height: 844, cachedClub: true },
    // One athlete's hours and their extra hours (the how-to videos, tools/videos).
    { name: 'community-hours-admin-person', path: `/community-hours/person?profile=${uuid(31)}`, height: 1100, cachedClub: true },
    { name: 'community-hours-extra', path: `/community-hours/settings?profile=${uuid(31)}&name=Mia%20Chen&extra=2`, height: 844, cachedClub: true },
  ],
  settings: [{ name: 'community-hours-settings', path: '/community-hours/settings', height: 844, cachedClub: true }],
  roles: [
    { name: 'community-hours-roles', path: '/community-hours/settings', height: 844, cachedClub: true },
    { name: 'community-hours-members', path: '/community-hours/athletes', height: 1100, cachedClub: true },
  ],
  coachown: [{ name: 'community-hours-coach-own', path: '/community-hours', height: 1000, cachedClub: true }],
}[mode];
