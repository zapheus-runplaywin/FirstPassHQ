// The tours process guide (tools/videos, pt01): one made-up team's five days away, from setting the tour
// up to the week after. Everything on the roster is what the script says, so change the two together.
// PHASE says how far the story has got; MODE says whose phone it is. Dates are fixed: Wednesday 7 to
// Sunday 11 April 2027, with each shot's clock pinned to the day it shows. Sample people only.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'manager';
const phase = process.env.PHASE ?? 'shared';
export const clubProfile = { ...thunderProfile, features: { tours: true } };

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2027-01-12T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null,
};
const P = {
  jordan: [31, 'Jordan Reid', 'athlete'], mia: [32, 'Mia Chen', 'athlete'], ava: [33, 'Ava Thompson', 'athlete'],
  zoe: [34, 'Zoe Patel', 'athlete'], ruby: [35, 'Ruby Nguyen', 'athlete'], leah: [36, 'Leah Martin', 'athlete'],
  holly: [37, 'Holly Grant', 'athlete'], chloe: [38, 'Chloe Kim', 'athlete'], priya: [39, 'Priya Shah', 'athlete'],
  grace: [40, 'Grace Wilson', 'athlete'], ella: [41, 'Ella Brooks', 'athlete'],
  casey: [11, 'Casey Doyle', 'coach'], alex: [12, 'Alex Carter', 'coach'], sam: [13, 'Sam Barker', 'manager'],
  finley: [14, 'Finley Ross', 'physio'], dana: [1, 'Dana Wells', 'admin'], logan: [51, 'Logan Reid', 'guardian'],
};
const id = (k) => uuid(P[k][0]);
const meKey = { manager: 'sam', coach: 'casey', admin: 'dana', athlete: 'jordan', parent: 'logan' }[mode];
const card = { wwcc_number: 'WWC100', wwcc_expires_on: '2029-01-01' };
const me = {
  ...base, id: id(meKey), email: `${meKey}@example.com`, full_name: P[meKey][1], role: P[meKey][2],
  ...(mode === 'athlete' ? { date_of_birth: '2010-06-14' } : mode === 'parent' ? {} : card),
};
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: '20 & Under', sort_order: 1, kind: 'squad', season: 2027, squad_id: null, selections_completed_at: null };
const team = { id: uuid(102), name: '20 & Under A', sort_order: 2, kind: 'team', season: 2027, squad_id: uuid(101), selections_completed_at: null };
const teamB = { id: uuid(103), name: '20 & Under B', sort_order: 3, kind: 'team', season: 2027, squad_id: uuid(101), selections_completed_at: null };
const memberships = {
  athlete: [{ team_role: 'athlete', coach_title: null, selection: 'touring', team }],
  manager: [{ team_role: 'manager', coach_title: null, selection: null, team }],
  coach: [{ team_role: 'coach', coach_title: 'head', selection: null, team }],
}[mode] ?? [];

const DAYS = ['2027-04-07', '2027-04-08', '2027-04-09', '2027-04-10', '2027-04-11'];
const tour = { id: uuid(500), name: 'Adelaide tour', starts_on: DAYS[0], ends_on: DAYS[4] };

// The story, in order.
const ORDER = ['going', 'out', 'picked', 'meals', 'listed', 'skipped', 'sharing', 'shared', 'thursday', 'thursdaydone', 'fridaybefore', 'friday', 'handedback', 'after'];
const reached = (p) => ORDER.indexOf(phase) >= ORDER.indexOf(p);

const on = ['jordan', 'mia', 'ava', 'zoe', 'ruby', 'leah', 'holly', 'chloe', ...(phase === 'going' ? ['ella'] : reached('picked') ? ['priya', 'grace'] : []), 'casey', 'alex', 'sam', 'finley'];
const people = on.map((k) => ({ id: id(k), name: P[k][1], role: P[k][2], brought_in: k === 'grace', elevated: k === 'priya' }))
  .sort((a, b) => a.name.localeCompare(b.name));

// Each job: its name, its time, and who has it Wednesday to Sunday. "-" is a day Sam skips, "." no job that day.
const JOBS = [
  ['Breakfast prep', '06:45', '- jordan mia ava zoe'],
  ['Breakfast cleanup', '07:30', '- ruby leah holly chloe'],
  ['Lunch prep', '07:45', '- priya grace jordan mia'],
  ['Dinner prep', '17:30', 'sam alex casey finley -'],
  ['Dinner cleanup', '19:00', 'priya grace jordan zoe -'],
  ['Dinner helper', '17:30', 'ruby leah holly chloe -'],
  ['Pick up ice', '08:00', '- finley finley finley finley'],
  ['Wash the uniforms', '19:00', '- mia ava ruby -'],
  ['Pick up the hire van', '12:30', 'casey . . . .'],
  ['Collect the team bag', '12:30', 'ava . . . .'],
  ['Do the big shop', '14:00', 'sam . . . .'],
  ['Empty the fridge and bins', '09:00', '. . . . zoe'],
  ['Return the hire van', '16:00', '. . . . casey'],
];
const MEALS = ['Breakfast prep', 'Breakfast cleanup', 'Lunch prep', 'Lunch cleanup', 'Dinner prep', 'Dinner cleanup'];
const list = phase === 'meals' ? MEALS.map((t) => [t, null, 'none none none none none']) : reached('listed') ? JOBS : [];

const tasks = [];
const days = [];
list.forEach(([title, at, who], n) => {
  const cells = who.split(' ');
  const given = cells.filter((c) => c !== '.');
  const only = given.length === 1 ? cells.indexOf(given[0]) : -1;
  const task = { id: uuid(601 + n), title, repeats: only >= 0 ? 'once' : 'daily', on_day: only >= 0 ? DAYS[only] : null, at_time: at };
  tasks.push(task);
  cells.forEach((k, d) => {
    if (k === '.') return;
    const eatsOut = reached('friday') && d === 2 && title.startsWith('Dinner');
    const skipped = (k === '-' && reached('skipped')) || eatsOut;
    let has = k === '-' || k === 'none' || !reached('sharing') || (phase === 'sharing' && title === 'Breakfast prep') ? null : k;
    let handed = false;
    if (title === 'Lunch prep' && d === 3 && reached('handedback')) {
      has = reached('after') ? 'leah' : null;
      handed = !has;
    }
    // On Thursday morning the early jobs are done, and Finley hasn't marked the ice.
    const morning = at && at <= '08:00';
    const done = reached('after') || (reached('thursday') && d === 0) || (reached('fridaybefore') && (d < 2 || (d === 2 && morning)))
      || (phase === 'thursdaydone' && d === 1 && morning && title !== 'Pick up ice');
    // When the jobs are first shared out, a few people haven't answered yet.
    const accepted = !!has && phase !== 'sharing' && (reached('thursday') || !['jordan', 'chloe', 'zoe'].includes(has));
    days.push({
      id: uuid(700 + n * 10 + d), task_id: task.id, day: DAYS[d], assignee_id: has ? id(has) : null, assignee_name: has ? P[has][1] : null,
      accepted, done: !!has && !skipped && done, skipped, handed_back: handed,
    });
  });
});

const staff = ['coach', 'manager', 'admin'].includes(mode);
const picks = mode === 'coach' || mode === 'admin';
const roster = {
  tour: { ...tour, bring_in: true, bring_in_outside: false }, team: { id: team.id, name: team.name, kind: 'team' },
  can_bring_in: picks, can_mark_touring: staff, can_elevate: picks,
  not_touring: staff && reached('out') ? [{ id: id('ella'), name: P.ella[1] }] : [],
  training_partners: picks && !reached('picked') ? [{ id: id('priya'), name: P.priya[1] }] : [],
  can_run: mode === 'manager', can_skip: mode === 'manager', is_admin: mode === 'admin',
  me: me.id, my_children: mode === 'parent' ? [id('jordan')] : [], people, tasks, days,
};

const jordan = { profile_id: id('jordan'), full_name: P.jordan[1], relation: mode === 'parent' ? 'guardian' : 'self', tour_id: tour.id, team_id: team.id };
const forJordan = mode === 'athlete' || mode === 'parent';
const home = {
  to_accept: forJordan && phase === 'shared' ? [{ ...jordan, count: 3 }] : [],
  today: forJordan && phase === 'thursday' ? [{ ...jordan, day_id: uuid(701), title: 'Breakfast prep', at_time: '06:45' }] : [],
  handed_back: mode === 'manager' && phase === 'handedback' ? [{ tour_id: tour.id, team_id: team.id, count: 1 }] : [],
  has_tours: true,
};

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [] : me;
  if (table === 'team_members') return memberships;
  if (table === 'team_captains' || table === 'club_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'guardianships') return mode === 'parent' ? [{ athlete_id: id('jordan'), athlete: { id: id('jordan'), full_name: P.jordan[1], status: 'approved', date_of_birth: '2010-06-14' } }] : [];
  if (table === 'teams') return params.get('select') === 'season' ? [{ season: 2027 }] : [squad, team, teamB];
  if (table === 'calendars' || table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'rpc/admin_safety_todos') return [{ wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0 }];
  if (table === 'rpc/tours_home') return home;
  if (table === 'rpc/tour_roster') return roster;
  if (table === 'rpc/tour_games') return [];
  if (table === 'rpc/tour_bring_in_choices') return [
    { id: uuid(61), name: 'Amber Fox', group: '20 & Under B', in_squad: true, is_minor: false },
    { id: id('grace'), name: P.grace[1], group: '20 & Under B', in_squad: true, is_minor: false },
    { id: uuid(62), name: 'Isla Murphy', group: '20 & Under B', in_squad: true, is_minor: true },
    { id: uuid(63), name: 'Nina Shaw', group: '20 & Under B', in_squad: true, is_minor: false },
  ];
  if (table === 'rpc/tour_list') return [{ ...tour, season: 2027, bring_in: true, teams: [{ id: team.id, name: team.name, can_run: mode === 'manager' }] }];
  return undefined;
}

const at = (day, time) => ({ clock: `2027-04-${day}T${time}:00+08:00`, timezone: 'Australia/Perth', cachedClub: true });
const taskOf = (title) => tasks.find((t) => t.title === title)?.id;
const dayOf = (title, d) => days.find((x) => x.day === DAYS[d] && x.task_id === taskOf(title))?.id;
const query = `tour=${tour.id}&team=${team.id}`;
const rosterPath = `/tours/roster?${query}`;
const going = `Going (${people.length})`;
const label = (d) => new Date(`${d}T12:00:00`).toDateString();

// Each is taken with the MODE and PHASE beside it in tools/videos/retake-tour-shots.sh.
export const shots = [
  { name: 'trip-setup', path: '/tours/edit', height: 1300, ...at('01', '10:00'), fill: [['Such as Nationals', tour.name]],
    then: { press: ['First day', label(DAYS[0]), 'Last day', label(DAYS[4])] }, last: { click: [team.name], toggle: ['Bring in athletes'] }, settle: 1000 },
  { name: 'trip-going', path: rosterPath, height: 2100, ...at('01', '10:00'), click: [going] },
  { name: 'trip-out', path: rosterPath, height: 2160, ...at('01', '10:00'), click: [going] },
  { name: 'trip-picked', path: rosterPath, height: 2260, ...at('01', '10:00'), click: [going] },
  { name: 'trip-bring-in', path: `/tours/bring-in?${query}`, height: 900, ...at('01', '10:00') },
  { name: 'trip-meals', path: rosterPath, height: 1000, ...at('02', '10:00'), click: ['Tasks (6)'] },
  { name: 'trip-lunch', path: `/tours/task?${query}&id=${taskOf('Lunch cleanup')}`, height: 1300, ...at('02', '10:00'), click: ['Delete task'] },
  { name: 'trip-time', path: `/tours/task?${query}&id=${taskOf('Breakfast prep')}`, height: 1000, ...at('02', '10:00'), fill: [['Such as 7:30 am', '6:45 am']] },
  { name: 'trip-helper', path: `/tours/task?${query}`, height: 900, ...at('02', '10:00'),
    fill: [['Such as Collect the team bag', 'Dinner helper'], ['Such as 7:30 am', '5:30 pm']], click: ['Every day of the tour'] },
  { name: 'trip-share', path: `/tours/task?${query}&id=${taskOf('Breakfast prep')}`, height: 1200, ...at('02', '14:00'), click: ['Jordan Reid (2)', 'Mia Chen (2)', 'Ava Thompson (2)', 'Zoe Patel (2)'] },
  { name: 'trip-todo-jordan', path: '/', height: 900, ...at('02', '16:00') },
  { name: 'trip-todo-logan', path: '/', height: 900, ...at('02', '16:00') },
  { name: 'trip-todo-today', path: '/', height: 900, ...at('08', '06:40') },
  { name: 'trip-todo-sam', path: '/', height: 900, ...at('09', '20:30') },
  { name: 'trip-mine', path: rosterPath, height: 900, ...at('02', '16:00') },
  { name: 'trip-mine-logan', path: rosterPath, height: 900, ...at('02', '16:00') },
  { name: 'trip-thursday', path: rosterPath, height: 900, ...at('08', '07:20'), click: ['Breakfast prep'] },
  { name: 'trip-by-day-thursday', path: rosterPath, height: 1000, ...at('08', '09:30'), click: ['By day'] },
  { name: 'trip-ice', path: `/tours/day?${query}&id=${dayOf('Pick up ice', 1)}`, height: 1000, ...at('08', '09:30') },
  { name: 'trip-by-day-friday', path: rosterPath, height: 1000, ...at('09', '17:00'), click: ['By day'] },
  { name: 'trip-friday-before', path: rosterPath, height: 1000, ...at('09', '16:00'), click: ['By day'] },
  { name: 'trip-by-day-saturday', path: rosterPath, height: 1000, ...at('09', '17:00'), click: ['By day', 'Sat 10 Apr'] },
  { name: 'trip-by-day-sunday', path: rosterPath, height: 1000, ...at('11', '17:00'), click: ['By day'] },
  { name: 'trip-swap', path: `/tours/day?${query}&id=${dayOf('Breakfast cleanup', 2)}`, height: 1000, ...at('02', '15:00') },
  { name: 'trip-cant', path: rosterPath, height: 900, ...at('09', '20:00'), click: ['Lunch prep'] },
  { name: 'trip-give', path: `/tours/day?${query}&id=${dayOf('Lunch prep', 3)}`, height: 1000, ...at('09', '20:30') },
  { name: 'trip-earlier', path: '/tours', height: 800, ...at('13', '10:00'), click: ['Earlier tours (1)'] },
];
