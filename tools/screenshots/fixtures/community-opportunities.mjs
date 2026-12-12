// Community opportunities. MODE=list|child|parent|post|signups|committee (list also shoots an adult's opportunity).
// list: an adult athlete's Opportunities tab. child: an athlete under 18 opening one (Ask to sign up).
// parent: a parent answering their child's ask. post: the committee changing one run outside the club (the Post form, filled in).
// signups: the committee confirming who came. committee: the committee's Opportunities tab.
// Part 3: waiting: an adult athlete on a full one's waiting list. waitlist: the committee's sign-ups with a waiting list.
// report: the committee's season report. calendar: the athlete's place as a calendar event.
// reminder: an admin's Athletes' hours with a reminder showing. remind: the same with none showing.
// adjust: an admin adding hours to an athlete by hand. adjusted: the athlete's page for the admin, with the adjustment.
// Community hours start off, so this exports a club profile with them on, and every shot sets cachedClub.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'list';
export const clubProfile = { ...thunderProfile, features: { communityHours: true } };

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-09-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null,
};
const people = {
  athlete: { ...base, id: uuid(31), email: 'mia@example.com', full_name: 'Mia Chen', role: 'athlete', date_of_birth: '2004-03-14' },
  child: { ...base, id: uuid(35), email: 'noah@example.com', full_name: 'Noah Chen', role: 'athlete', date_of_birth: '2011-05-02' },
  guardian: { ...base, id: uuid(41), email: 'li@example.com', full_name: 'Li Chen', role: 'guardian' },
  committee: { ...base, id: uuid(3), email: 'kim@example.com', full_name: 'Kim Walsh', role: 'committee', preferred_name: 'Kim', title: 'Secretary', wwcc_number: 'WWC3', wwcc_expires_on: '2028-01-01' },
  admin: { ...base, id: uuid(1), email: 'alex@example.com', full_name: 'Alex Morgan', role: 'admin', wwcc_number: 'WWC1', wwcc_expires_on: '2028-01-01' },
};
const who = {
  list: 'athlete', parent: 'guardian', post: 'committee', signups: 'committee',
  waiting: 'athlete', calendar: 'athlete', waitlist: 'committee', report: 'committee', reminder: 'admin', remind: 'admin', adjust: 'admin', adjusted: 'admin',
}[mode] ?? mode;
const me = people[who];
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: '20 & Under Squad', sort_order: 3, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null };
const memberships = who === 'athlete' || who === 'child'
  ? [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }]
  : [];

const dayIn = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const staff = who === 'committee' || who === 'admin';
const mine = {
  athlete: (status, signup) => [{ profile_id: uuid(31), full_name: 'Mia Chen', relation: 'self', is_child: false, signup_id: signup ?? null, status: status ?? null, attended: null }],
  child: (status, signup) => [{ profile_id: uuid(35), full_name: 'Noah Chen', relation: 'self', is_child: true, signup_id: signup ?? null, status: status ?? null, attended: null }],
  guardian: (status, signup) => [{ profile_id: uuid(35), full_name: 'Noah Chen', relation: 'guardian', is_child: true, signup_id: signup ?? null, status: status ?? null, attended: null }],
  committee: () => [],
  admin: () => [],
}[who];

const opp = (n, days, title, place, start, end, hours, places, taken, extra = {}) => ({
  id: uuid(700 + n), title, details: null, place,
  // The calendar shot reads the times in the browser's own zone (UTC when shooting).
  starts_at: `${dayIn(days)}T${start}:00${mode === 'calendar' ? 'Z' : '+08:00'}`, ends_at: `${dayIn(days)}T${end}:00${mode === 'calendar' ? 'Z' : '+08:00'}`,
  day: dayIn(days), start_time: start, end_time: end, hours, places, taken,
  outside: false, organiser: null, supervisor_name: null, takes_minors: true,
  cancelled: false, started: days < 0, ended: days < 0, sees_names: staff, to_confirm: 0, people: mine(), ...extra,
});
const clinic = opp(1, 4, 'Junior clinic helpers', 'Club courts', '09:00', '11:00', 2, 8, 5, {
  details: 'Help run drills for the 9 and 10 year olds. Wear your club shirt and bring a water bottle.',
  people: who === 'guardian' ? mine('awaiting_parent', uuid(801)) : mine(),
});
const funRun = opp(2, 9, 'Fun run drink station', 'Riverside Park', '06:30', '09:30', 3, 12, 4, {
  outside: true, organiser: 'City Fun Run', supervisor_name: 'Sam Rivera',
});
// Full, with a waiting list.
const scoring = opp(5, 6, 'Scoring table at the grand final', 'State Netball Centre', '13:00', '16:00', 3, 4, 4, {
  waiting: 3,
  people: mode === 'waiting' ? [{ ...mine()[0], signup_id: uuid(803), status: 'waiting', turn: 2 }] : mine(),
});
const sizzle = opp(3, 16, 'Sausage sizzle at the fundraiser', 'Club courts', '11:00', '13:00', 2, null, 6, {
  people: who === 'athlete' ? mine('confirmed', uuid(802)) : mine(),
});
const carnival = opp(4, -2, 'Primary schools carnival scorers', 'State Netball Centre', '09:00', '12:00', 3, 6, 4, {
  to_confirm: staff ? 3 : 0,
});
const opportunities = { can_post: staff, opportunities: [clinic, scoring, funRun, sizzle, carnival] };

const signups = [
  { id: uuid(811), profile_id: uuid(32), full_name: 'Ava Thompson', is_child: false, status: 'confirmed', signed_by_name: null, attended: true, can_decide: false },
  { id: uuid(812), profile_id: uuid(31), full_name: 'Mia Chen', is_child: false, status: 'confirmed', signed_by_name: null, attended: null, can_decide: true },
  { id: uuid(813), profile_id: uuid(35), full_name: 'Noah Chen', is_child: true, status: 'confirmed', signed_by_name: 'Li Chen', attended: null, can_decide: true },
  { id: uuid(814), profile_id: uuid(34), full_name: 'Zoe Patel', is_child: false, status: 'confirmed', signed_by_name: null, attended: null, can_decide: true },
];

const waitlist = [
  { id: uuid(821), profile_id: uuid(32), full_name: 'Ava Thompson', is_child: false, status: 'confirmed', signed_by_name: null, attended: null, can_decide: false },
  { id: uuid(822), profile_id: uuid(34), full_name: 'Zoe Patel', is_child: false, status: 'confirmed', signed_by_name: null, attended: null, can_decide: false },
  { id: uuid(823), profile_id: uuid(36), full_name: 'Ruby Singh', is_child: false, status: 'confirmed', signed_by_name: null, attended: null, can_decide: false },
  { id: uuid(824), profile_id: uuid(37), full_name: 'Ella Nguyen', is_child: true, status: 'confirmed', signed_by_name: 'Thi Nguyen', attended: null, can_decide: false },
  { id: uuid(825), profile_id: uuid(38), full_name: 'Grace Wilson', is_child: false, status: 'waiting', signed_by_name: null, attended: null, can_decide: false },
  { id: uuid(826), profile_id: uuid(31), full_name: 'Mia Chen', is_child: false, status: 'waiting', signed_by_name: null, attended: null, can_decide: false },
  { id: uuid(827), profile_id: uuid(35), full_name: 'Noah Chen', is_child: true, status: 'waiting', signed_by_name: 'Li Chen', attended: null, can_decide: false },
];

const progressOf = (n, full_name, approved, pending = 0, extra = {}) => ({
  profile_id: uuid(n), full_name, is_child: false, groups: '20 & Under Squad', target_hours: 4, extra_hours: 0,
  approved_hours: approved, pending_hours: pending, ...extra,
});
const progress = [
  progressOf(32, 'Ava Thompson', 4),
  progressOf(37, 'Ella Nguyen', 1, 0, { is_child: true, groups: '17 & Under Squad' }),
  progressOf(38, 'Grace Wilson', 2.5, 1.5),
  progressOf(31, 'Mia Chen', mode === 'adjusted' ? 3.5 : 1.5),
  progressOf(35, 'Noah Chen', 0, 0, { is_child: true, groups: '17 & Under Squad' }),
  progressOf(36, 'Ruby Singh', 6, 0, { extra_hours: 2 }),
  progressOf(34, 'Zoe Patel', 3),
];
const report = [
  { id: carnival.id, title: carnival.title, place: carnival.place, day: carnival.day, hours: 3, places: 6, outside: false, cancelled: false, ended: true, signed_up: 4, waiting: 0, came: 1, absent: 0, unconfirmed: 3 },
  { id: clinic.id, title: clinic.title, place: clinic.place, day: clinic.day, hours: 2, places: 8, outside: false, cancelled: false, ended: false, signed_up: 5, waiting: 0, came: 0, absent: 0, unconfirmed: 0 },
  { id: scoring.id, title: scoring.title, place: scoring.place, day: scoring.day, hours: 3, places: 4, outside: false, cancelled: false, ended: false, signed_up: 4, waiting: 3, came: 0, absent: 0, unconfirmed: 0 },
  { id: funRun.id, title: funRun.title, place: funRun.place, day: funRun.day, hours: 3, places: 12, outside: true, cancelled: false, ended: false, signed_up: 4, waiting: 0, came: 0, absent: 0, unconfirmed: 0 },
];
const reminder = mode === 'reminder'
  ? { id: uuid(901), ends_on: dayIn(14), sent_on: dayIn(0), sent_by_name: 'Alex Morgan', athletes: 4 }
  : { id: null, ends_on: null, sent_on: null, sent_by_name: null, athletes: 4 };

const hoursOf = (id, full_name, relation) => ({ profile_id: id, full_name, relation, target_hours: 4, extra_hours: 0, approved_hours: 1.5, pending_hours: 0, returned_count: 0 });
const home = {
  season: 2026, target_hours: 4, extra_label: 'AUSTEAM', target_set: true,
  people: {
    athlete: [hoursOf(uuid(31), 'Mia Chen', 'self')],
    child: [hoursOf(uuid(35), 'Noah Chen', 'self')],
    guardian: [hoursOf(uuid(35), 'Noah Chen', 'guardian')],
  }[who] ?? [],
  can_approve: staff, to_approve: 0, sees_athletes: staff, can_set: who === 'admin',
  opportunities: {
    asks: who === 'guardian' ? [{ signup_id: uuid(801), opportunity_id: clinic.id, full_name: 'Noah Chen' }] : [],
    came: staff ? [carnival.id] : [],
    new_count: 0, newest_id: null,
  },
};

export function handle({ path, params }) {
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
  if (table === 'rpc/community_hour_entries_of') return mode === 'adjusted'
    ? [{ id: uuid(851), season: 2026, done_on: dayIn(-6), hours: 1.5, what: 'Scored at the junior carnival', status: 'approved', logged_by_name: null, created_at: `${dayIn(-6)}T03:00:00Z`, decided_by_name: 'Kim Walsh', decided_at: `${dayIn(-5)}T03:00:00Z`, decision_note: null, can_change: false }]
    : [];
  if (table === 'rpc/community_hour_adjustments_of') return mode === 'adjusted'
    ? [{ id: uuid(861), season: 2026, hours: 2, reason: 'Helped run the pre-season junior clinic in January, before the season opened.', adjusted_by_name: 'Alex Morgan', adjusted_on: dayIn(0), can_remove: true }]
    : [];
  if (table === 'rpc/community_opportunities') return opportunities;
  if (table === 'rpc/community_opportunity_signups_of') return mode === 'waitlist' ? waitlist : signups;
  if (table === 'rpc/community_hours_progress') return progress;
  if (table === 'rpc/community_opportunities_report') return report;
  if (table === 'rpc/community_hours_reminder') return who === 'admin' ? reminder : null;
  if (table === 'fixtures' || table === 'rpc/team_events_between' || table === 'rpc/hq_events_between') return [];
  if (table === 'rpc/community_opportunity_adults') return [{ id: uuid(11), full_name: 'Sam Rivera' }, { id: uuid(3), full_name: 'Kim Walsh' }];
  if (table === 'rpc/mark_community_opportunities_seen') return null;
  if (table === 'guardian_links' || table === 'rpc/my_guardians') return who === 'child' ? [{ id: uuid(61), verified: true, guardian_id: uuid(41) }] : [];
  return undefined;
}

export const shots = {
  list: [
    { name: 'community-opportunities-list', path: '/community-hours?tab=opportunities', height: 900, cachedClub: true },
    // An adult athlete's opportunity, with Sign up (the how-to videos, tools/videos).
    { name: 'community-opportunity-adult', path: `/community-hours/opportunity?id=${clinic.id}`, height: 844, cachedClub: true },
  ],
  committee: [{ name: 'community-opportunities-committee', path: '/community-hours?tab=opportunities', height: 1000, cachedClub: true }],
  child: [{ name: 'community-opportunity-child', path: `/community-hours/opportunity?id=${clinic.id}`, height: 844, cachedClub: true }],
  parent: [{ name: 'community-opportunity-parent', path: `/community-hours/opportunity?id=${clinic.id}`, height: 844, cachedClub: true }],
  post: [{ name: 'community-opportunity-post', path: `/community-hours/post?id=${funRun.id}`, height: 1250, cachedClub: true }],
  signups: [{ name: 'community-opportunity-signups', path: `/community-hours/signups?id=${carnival.id}`, height: 900, cachedClub: true }],
  waiting: [
    { name: 'community-opportunity-waiting', path: `/community-hours/opportunity?id=${scoring.id}`, height: 844, cachedClub: true },
    { name: 'community-opportunities-waiting-list', path: '/community-hours?tab=opportunities', height: 1000, cachedClub: true },
  ],
  waitlist: [{ name: 'community-opportunity-waitlist', path: `/community-hours/signups?id=${scoring.id}`, height: 1000, cachedClub: true }],
  report: [{ name: 'community-hours-report', path: '/community-hours/report', height: 1000, cachedClub: true }],
  calendar: [{ name: 'community-opportunity-calendar', path: `/event/${encodeURIComponent(`opportunity:${sizzle.id}`)}`, height: 844, cachedClub: true }],
  reminder: [{ name: 'community-hours-reminder', path: '/community-hours/athletes', height: 1000, cachedClub: true }],
  adjust: [{
    name: 'community-hours-adjust', path: `/community-hours/adjust?profile=${uuid(31)}&name=Mia%20Chen`, height: 844, cachedClub: true,
    fill: [['Such as 2 or 1.5', '2'], ['What the hours were for, or why they’re taken away', 'Helped run the pre-season junior clinic in January, before the season opened.']],
  }],
  adjusted: [{ name: 'community-hours-adjusted', path: `/community-hours/person?profile=${uuid(31)}`, height: 1000, cachedClub: true }],
  remind: [{ name: 'community-hours-remind', path: '/community-hours/athletes', height: 1000, cachedClub: true, click: ['Remind them'] }],
}[mode];
