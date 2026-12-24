// Tours (docs/specs/tours.md). MODE=athlete|day|manager|managerday|admin.
// athlete: an athlete's roster, their own jobs first (Mine), one to accept.
// day: the roster by day, for the same athlete. manager: the manager's Tasks tab.
// managerday: one day of a task for the manager, giving it to someone.
// admin: an admin setting up a tour.
// eventathlete: the same entry for an athlete, with no Edit.
// calendar: the athlete's calendar month, the tour across its days (TOUR-8).
// event: the tour's calendar entry for the team's manager, after tapping Edit (asked to see an admin).
// parent, parentday: Mia's parent, her jobs marked (your child), Mine and By day.
// coach: the head coach's Going tab, one athlete brought in, one marked Not touring (TOUR-10, TOUR-11).
// bringin: the head coach's Bring in athletes list (TOUR-10).
// partners: the head coach's Going tab with a training partner taken on and two left at home (TOUR-13).
// adminbring: an admin setting up a tour with Bring in athletes on (TOUR-9).
// Tours start off, so this exports a club profile with them on, and every shot sets cachedClub.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
export const clubProfile = { ...thunderProfile, features: { tours: true } };

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-09-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null,
};
const people = {
  athlete: { ...base, id: uuid(31), email: 'mia@example.com', full_name: 'Mia Chen', role: 'athlete', date_of_birth: '2004-03-14' },
  manager: { ...base, id: uuid(13), email: 'jo@example.com', full_name: 'Jo Barker', role: 'manager', wwcc_number: 'WWC13', wwcc_expires_on: '2028-01-01' },
  coach: { ...base, id: uuid(11), email: 'sam@example.com', full_name: 'Sam Rivera', role: 'coach', wwcc_number: 'WWC11', wwcc_expires_on: '2028-01-01' },
  admin: { ...base, id: uuid(1), email: 'alex@example.com', full_name: 'Alex Morgan', role: 'admin', wwcc_number: 'WWC2', wwcc_expires_on: '2028-01-01' },
  // Mia's parent: her jobs are marked (your child), and parents are never given jobs.
  parent: { ...base, id: uuid(51), email: 'li@example.com', full_name: 'Li Chen', role: 'guardian' },
};
const who = { partners: 'coach', bringin: 'coach', adminbring: 'admin', day: 'athlete', managerday: 'manager', calendar: 'athlete', event: 'manager', eventathlete: 'athlete', parentday: 'parent' }[mode] ?? mode;
const me = people[who];
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null };
const team = { id: uuid(102), name: 'Open A', sort_order: 2, kind: 'team', season: 2026, squad_id: uuid(101), selections_completed_at: null };
const team2 = { id: uuid(103), name: '20 & Under', sort_order: 3, kind: 'team', season: 2026, squad_id: uuid(101), selections_completed_at: null };
const memberships = {
  athlete: [{ team_role: 'athlete', coach_title: null, selection: 'touring', team }],
  manager: [{ team_role: 'manager', coach_title: null, selection: null, team }],
  coach: [{ team_role: 'coach', coach_title: 'head', selection: null, team }],
}[who] ?? [];

// The club's day, in Perth.
const ymd = (days) => new Date(Date.now() + 8 * 3600000 + days * 86400000).toISOString().slice(0, 10);
const tour = { id: uuid(500), name: 'Nationals', starts_on: ymd(0), ends_on: ymd(9) };

const roster_people = [
  { id: uuid(31), name: 'Mia Chen', role: 'athlete' },
  { id: uuid(32), name: 'Ava Thompson', role: 'athlete' },
  { id: uuid(33), name: 'Leah Martin', role: 'athlete' },
  { id: uuid(34), name: 'Zoe Patel', role: 'athlete' },
  { id: uuid(36), name: 'Ruby Nguyen', role: 'athlete' },
  ...(who === 'coach' ? [{ id: uuid(41), name: 'Grace Wilson', role: 'athlete', brought_in: true }] : []),
  { id: uuid(11), name: 'Sam Rivera', role: 'coach' },
  { id: uuid(13), name: 'Jo Barker', role: 'manager' },
  ...(mode === 'partners' ? [{ id: uuid(37), name: 'Isla Murphy', role: 'athlete', elevated: true }] : []),
];
const name = (id) => roster_people.find((p) => p.id === id)?.name ?? null;
const tasks = [
  { id: uuid(601), title: 'Collect the team bag', repeats: 'once', on_day: ymd(0), at_time: '09:30' },
  { id: uuid(602), title: 'Breakfast prep', repeats: 'daily', on_day: null, at_time: '07:00' },
  { id: uuid(603), title: 'Breakfast cleanup', repeats: 'daily', on_day: null, at_time: '08:00' },
  { id: uuid(604), title: 'Pick up ice', repeats: 'daily', on_day: null, at_time: null },
  { id: uuid(605), title: 'Dinner prep', repeats: 'daily', on_day: null, at_time: '17:30' },
  { id: uuid(606), title: 'Dinner cleanup', repeats: 'daily', on_day: null, at_time: '19:00' },
];
const rotation = [uuid(31), uuid(32), uuid(33), uuid(34), uuid(36)];
let n = 0;
const days = [];
for (const task of tasks) {
  const span = task.repeats === 'once' ? [0] : [...Array(10).keys()];
  span.forEach((d, i) => {
    const t = tasks.indexOf(task);
    let assignee = task.title === 'Collect the team bag' ? uuid(13) : rotation[(d + t) % rotation.length];
    if (task.title === 'Pick up ice' && d > 6) assignee = null;
    const skipped = task.title.startsWith('Dinner') && d === 2;
    days.push({
      id: uuid(700 + n++), task_id: task.id, day: ymd(d), assignee_id: assignee, assignee_name: name(assignee),
      accepted: d === 0 ? assignee !== uuid(31) || task.title !== 'Pick up ice' : d < 2 && assignee !== uuid(31),
      done: false, skipped, handed_back: task.title === 'Pick up ice' && d === 8,
    });
  });
}
// Mia handed back nothing; give her today's ice to accept and the first breakfast prep, accepted.
for (const row of days) {
  if (row.task_id === uuid(604) && row.day === ymd(0)) Object.assign(row, { assignee_id: uuid(31), assignee_name: 'Mia Chen', accepted: false });
  if (row.task_id === uuid(602) && row.day === ymd(0)) Object.assign(row, { assignee_id: uuid(31), assignee_name: 'Mia Chen', accepted: true, done: true });
}

const roster = {
  tour: { ...tour, bring_in: true, bring_in_outside: false }, team: { id: team.id, name: team.name, kind: 'team' },
  can_bring_in: who === 'coach', can_mark_touring: who === 'coach' || who === 'manager',
  not_touring: who === 'coach' ? [{ id: uuid(35), name: 'Ella Brooks' }] : [],
  can_elevate: who === 'coach',
  training_partners: mode === 'partners' ? [{ id: uuid(38), name: 'Chloe Kim' }, { id: uuid(39), name: 'Harper Lee' }] : [],
  can_run: who === 'manager', can_skip: who === 'manager', is_admin: who === 'admin',
  me: me.id, my_children: who === 'parent' ? [uuid(31)] : [], people: roster_people, tasks, days,
};

const home = {
  to_accept: who === 'athlete' || who === 'parent' ? [{ profile_id: uuid(31), full_name: 'Mia Chen', relation: who === 'parent' ? 'guardian' : 'self', tour_id: tour.id, team_id: team.id, count: 3 }] : [],
  today: [], handed_back: who === 'manager' ? [{ tour_id: tour.id, team_id: team.id, count: 1 }] : [], has_tours: true,
};

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [] : me;
  if (table === 'team_members') return memberships;
  if (table === 'team_captains' || table === 'club_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'teams') return params.get('select') === 'season' ? [{ season: 2026 }] : [squad, team, team2];
  if (table === 'calendars' || table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'rpc/admin_safety_todos') return [{ wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0 }];
  if (table === 'rpc/tours_home') return home;
  if (table === 'rpc/tour_roster') return roster;
  if (table === 'rpc/tour_bring_in_choices') return [
    { id: uuid(42), name: 'Holly Reid', group: '20 & Under', in_squad: true, is_minor: false },
    { id: uuid(43), name: 'Isla Grant', group: '20 & Under', in_squad: true, is_minor: true },
    { id: uuid(44), name: 'Nina Shaw', group: 'Open Squad', in_squad: true, is_minor: false },
  ];
  if (table === 'rpc/tour_list') return [{ ...tour, season: 2026, teams: [{ id: team.id, name: team.name, can_run: who === 'manager' }] }];
  return undefined;
}

const rosterPath = `/tours/roster?tour=${tour.id}&team=${team.id}`;
const iceDay = days.find((d) => d.task_id === uuid(604) && d.day === ymd(8));
export const shots = {
  athlete: [{ name: 'tours-roster-athlete', path: rosterPath, height: 1100, cachedClub: true }],
  parent: [{ name: 'tours-roster-parent', path: rosterPath, height: 1100, cachedClub: true }],
  parentday: [{ name: 'tours-roster-parent-day', path: rosterPath, height: 1100, cachedClub: true, click: ['By day'] }],
  day: [{ name: 'tours-roster-day', path: rosterPath, height: 1100, cachedClub: true, click: ['By day'] }],
  manager: [{ name: 'tours-tasks-manager', path: rosterPath, height: 1100, cachedClub: true, click: ['Tasks (6)'] }],
  managerday: [{ name: 'tours-day-manager', path: `/tours/day?tour=${tour.id}&team=${team.id}&id=${iceDay.id}`, height: 1000, cachedClub: true }],
  calendar: [{ name: 'tours-calendar', path: '/calendar', height: 1000, cachedClub: true, click: ['Month'] }],
  event: [{ name: 'tours-event', path: `/event/${encodeURIComponent(`tour:${tour.id}`)}`, height: 900, cachedClub: true, click: ['Edit'] }],
  eventathlete: [{ name: 'tours-event-athlete', path: `/event/${encodeURIComponent(`tour:${tour.id}`)}`, height: 900, cachedClub: true }],
  coach: [{ name: 'tours-going-coach', path: rosterPath, height: 1300, cachedClub: true, click: ['Going (8)'] }],
  partners: [{ name: 'tours-going-partners', path: rosterPath, height: 2100, cachedClub: true, click: ['Going (9)'] }],
  bringin: [{ name: 'tours-bring-in', path: `/tours/bring-in?tour=${tour.id}&team=${team.id}`, height: 900, cachedClub: true }],
  adminbring: [{
    name: 'tours-edit-bring-in', path: '/tours/edit', height: 1300, cachedClub: true,
    fill: [['Such as Nationals', 'Nationals']], then: { press: ['First day', new Date().toDateString()] }, last: { click: ['Open A'], toggle: ['Bring in athletes'] }, settle: 1000,
  }],
  admin: [{
    name: 'tours-edit-admin', path: '/tours/edit', height: 1100, cachedClub: true,
    fill: [['Such as Nationals', 'Nationals']], then: { press: ['First day', new Date().toDateString()] }, last: { click: ['Open A'] },
  }],
}[mode];
