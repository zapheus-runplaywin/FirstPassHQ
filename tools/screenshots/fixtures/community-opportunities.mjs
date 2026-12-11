// Community opportunities. MODE=list|child|parent|post|signups|committee (list also shoots an adult's opportunity).
// list: an adult athlete's Opportunities tab. child: an athlete under 18 opening one (Ask to sign up).
// parent: a parent answering their child's ask. post: the committee changing one run outside the club (the Post form, filled in).
// signups: the committee confirming who came. committee: the committee's Opportunities tab.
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
};
const who = { list: 'athlete', parent: 'guardian', post: 'committee', signups: 'committee' }[mode] ?? mode;
const me = people[who];
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: '20 & Under Squad', sort_order: 3, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null };
const memberships = who === 'athlete' || who === 'child'
  ? [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }]
  : [];

const dayIn = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const staff = who === 'committee';
const mine = {
  athlete: (status, signup) => [{ profile_id: uuid(31), full_name: 'Mia Chen', relation: 'self', is_child: false, signup_id: signup ?? null, status: status ?? null, attended: null }],
  child: (status, signup) => [{ profile_id: uuid(35), full_name: 'Noah Chen', relation: 'self', is_child: true, signup_id: signup ?? null, status: status ?? null, attended: null }],
  guardian: (status, signup) => [{ profile_id: uuid(35), full_name: 'Noah Chen', relation: 'guardian', is_child: true, signup_id: signup ?? null, status: status ?? null, attended: null }],
  committee: () => [],
}[who];

const opp = (n, days, title, place, start, end, hours, places, taken, extra = {}) => ({
  id: uuid(700 + n), title, details: null, place,
  starts_at: `${dayIn(days)}T${start}:00+08:00`, ends_at: `${dayIn(days)}T${end}:00+08:00`,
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
const sizzle = opp(3, 16, 'Sausage sizzle at the fundraiser', 'Club courts', '11:00', '13:00', 2, null, 6, {
  people: who === 'athlete' ? mine('confirmed', uuid(802)) : mine(),
});
const carnival = opp(4, -2, 'Primary schools carnival scorers', 'State Netball Centre', '09:00', '12:00', 3, 6, 4, {
  to_confirm: staff ? 3 : 0,
});
const opportunities = { can_post: staff, opportunities: [clinic, funRun, sizzle, carnival] };

const signups = [
  { id: uuid(811), profile_id: uuid(32), full_name: 'Ava Thompson', is_child: false, status: 'confirmed', signed_by_name: null, attended: true, can_decide: false },
  { id: uuid(812), profile_id: uuid(31), full_name: 'Mia Chen', is_child: false, status: 'confirmed', signed_by_name: null, attended: null, can_decide: true },
  { id: uuid(813), profile_id: uuid(35), full_name: 'Noah Chen', is_child: true, status: 'confirmed', signed_by_name: 'Li Chen', attended: null, can_decide: true },
  { id: uuid(814), profile_id: uuid(34), full_name: 'Zoe Patel', is_child: false, status: 'confirmed', signed_by_name: null, attended: null, can_decide: true },
];

const hoursOf = (id, full_name, relation) => ({ profile_id: id, full_name, relation, target_hours: 4, extra_hours: 0, approved_hours: 1.5, pending_hours: 0, returned_count: 0 });
const home = {
  season: 2026, target_hours: 4, extra_label: 'AUSTEAM', target_set: true,
  people: {
    athlete: [hoursOf(uuid(31), 'Mia Chen', 'self')],
    child: [hoursOf(uuid(35), 'Noah Chen', 'self')],
    guardian: [hoursOf(uuid(35), 'Noah Chen', 'guardian')],
  }[who] ?? [],
  can_approve: staff, to_approve: 0, sees_athletes: staff, can_set: false,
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
  if (table === 'rpc/community_hour_entries_of') return [];
  if (table === 'rpc/community_opportunities') return opportunities;
  if (table === 'rpc/community_opportunity_signups_of') return signups;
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
}[mode];
