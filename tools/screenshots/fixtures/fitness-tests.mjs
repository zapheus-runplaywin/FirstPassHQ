// Tests, personal bests and coach-set goals (docs/specs/fitness-tests.md). MODE=athlete|coach|admin|parent|records
// (parent: a verified parent's page for their child under 18, with no lifts and no body weight).
// athlete: an adult's goals, personal bests (a lift for one and for body weight) and their own 2 km
// time waiting for a coach.
// coach: recording a Bronco for a squad with an injured athlete left out, recording a squat
// (adults only, with an optional body weight), and setting an athlete's goal.
// admin: the club's tests.
// records: an adult athlete's way to the club records, and the records (Club records on too).
// Tests start off, so this exports a club profile with them on, and every shot sets cachedClub.
// Sample people and numbers only. The clock is pinned to 11 December 2026 in Perth.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
export const clubProfile = {
  ...thunderProfile,
  features: mode === 'records' ? { fitnessTests: true, clubRecords: true } : { fitnessTests: true },
};

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-02-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], head_physio: false, date_of_birth: '1994-05-05', wwcc_number: null, wwcc_expires_on: null,
  wwcc_exempt_reason: null, stood_down_at: null,
};
const people = {
  athlete: { ...base, id: uuid(31), email: 'tayla@example.com', full_name: 'Tayla Brooks', role: 'athlete' },
  coach: { ...base, id: uuid(11), email: 'chris@example.com', full_name: 'Chris Moore', role: 'coach', wwcc_number: 'WWC0100011', wwcc_expires_on: '2028-03-01' },
  admin: { ...base, id: uuid(1), email: 'alex@example.com', full_name: 'Alex Admin', role: 'admin', wwcc_number: 'WWC0100001', wwcc_expires_on: '2028-03-01' },
  parent: { ...base, id: uuid(51), email: 'dana@example.com', full_name: 'Dana Ellis', role: 'guardian' },
};
const me = people[mode === 'records' ? 'athlete' : mode];
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null };
const open = { id: uuid(102), name: 'Open A', sort_order: 1, kind: 'team', season: 2026, squad_id: null, selections_completed_at: null };
const memberships = {
  athlete: [{ team_role: 'athlete', coach_title: null, selection: null, team: open }],
  records: [{ team_role: 'athlete', coach_title: null, selection: null, team: open }],
  coach: [
    { team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad },
    { team_role: 'coach', coach_title: 'head_coach', selection: null, team: open },
  ],
  admin: [],
  parent: [],
}[mode];

const tests = [
  { id: uuid(201), key: 'yoyo_ir1', name: 'Yo-yo IR1', kind: 'yoyo', self_entry: false },
  { id: uuid(202), key: 'bronco', name: 'Bronco', kind: 'time', self_entry: false },
  { id: uuid(203), key: 'run_1km', name: '1 km', kind: 'time', self_entry: true },
  { id: uuid(204), key: 'run_2km', name: '2 km', kind: 'time', self_entry: true },
  { id: uuid(205), key: 'back_squat', name: 'Back squat', kind: 'lift', self_entry: false },
  { id: uuid(206), key: 'bench_press', name: 'Bench press', kind: 'lift', self_entry: false },
  { id: uuid(207), key: 'trap_bar_deadlift', name: 'Trap bar deadlift', kind: 'lift', self_entry: false },
  { id: uuid(208), key: 'chin_ups', name: 'Chin-ups', kind: 'reps', self_entry: false },
];
const t = (key) => tests.find((x) => x.key === key).id;

const r = (n, key, done_on, value, extra = {}) => ({
  id: uuid(300 + n), test_id: t(key), done_on, value, reps: null, body_weight_kg: null, checked: true,
  recorded_by_name: 'Chris Moore', ...extra,
});
const g = (n, key, target, extra = {}) => ({
  id: uuid(400 + n), test_id: t(key), target, target_reps: null, set_by_name: 'Chris Moore', set_on: '2026-08-01', ...extra,
});

const taylaPage = {
  athlete_id: uuid(31), athlete_name: 'Tayla Brooks', minor: false, self: mode === 'athlete' || mode === 'records', can_coach: mode !== 'athlete' && mode !== 'records', season: 2026,
  goals: [g(1, 'bronco', 290), g(2, 'yoyo_ir1', 19.1), g(3, 'back_squat', 100, { target_reps: 3 }), g(4, 'chin_ups', 12)],
  results: [
    r(1, 'bronco', '2026-12-09', 298),
    r(2, 'yoyo_ir1', '2026-11-18', 19.2),
    r(3, 'back_squat', '2026-11-25', 95, { reps: 3, body_weight_kg: 68.5 }),
    r(4, 'chin_ups', '2026-11-25', 12),
    r(5, 'bronco', '2026-09-02', 306),
    r(6, 'yoyo_ir1', '2026-09-02', 18.6),
    r(7, 'run_2km', '2026-12-07', 452, { checked: false, recorded_by_name: 'Tayla Brooks' }),
  ],
};

// A child's page: runs only, no lifts and no body weight (FIT-7).
const jordanPage = {
  athlete_id: uuid(42), athlete_name: 'Jordan Ellis', minor: true, self: false, can_coach: false, season: 2026,
  goals: [g(11, 'bronco', 315), g(12, 'yoyo_ir1', 17.4), g(13, 'run_2km', 480)],
  results: [
    r(11, 'bronco', '2026-12-09', 312),
    r(12, 'yoyo_ir1', '2026-11-18', 17.1),
    r(13, 'run_2km', '2026-11-25', 486),
    r(14, 'bronco', '2026-09-02', 326),
  ],
};

const sheets = {
  bronco: [
    { athlete_id: uuid(41), athlete_name: 'Casey Nguyen', minor: true, injured: false, last_value: 318, last_reps: null, last_on: '2026-09-02', goal_target: 312, goal_reps: null },
    { athlete_id: uuid(42), athlete_name: 'Jordan Ellis', minor: true, injured: false, last_value: 326, last_reps: null, last_on: '2026-09-02', goal_target: 315, goal_reps: null },
    { athlete_id: uuid(43), athlete_name: 'Riley Shaw', minor: true, injured: true, last_value: 301, last_reps: null, last_on: '2026-09-02', goal_target: 300, goal_reps: null },
    { athlete_id: uuid(44), athlete_name: 'Taylor Brown', minor: true, injured: false, last_value: null, last_reps: null, last_on: null, goal_target: null, goal_reps: null },
  ],
  back_squat: [
    { athlete_id: uuid(31), athlete_name: 'Tayla Brooks', minor: false, injured: false, last_value: 95, last_reps: 3, last_on: '2026-11-25', goal_target: 100, goal_reps: 3 },
    { athlete_id: uuid(46), athlete_name: 'Sam Rivera', minor: false, injured: false, last_value: 120, last_reps: 5, last_on: '2026-11-25', goal_target: null, goal_reps: null },
  ],
};

const adminTests = tests.map((x, i) => ({ ...x, in_use: x.key !== 'bench_press', results: [42, 40, 6, 9, 31, 0, 22, 35][i] }))
  .concat([{ id: uuid(209), key: null, name: '400 m', kind: 'time', self_entry: false, in_use: true, results: 4 }]);

const home = {
  athlete: { people: [{ athlete_id: uuid(31), athlete_name: 'Tayla Brooks', relation: 'self' }], teams: [], can_set_up: false },
  coach: {
    people: [],
    teams: [
      { id: squad.id, name: squad.name, kind: 'squad', athletes: 16, has_minors: true },
      { id: open.id, name: open.name, kind: 'team', athletes: 10, has_minors: true },
    ],
    can_set_up: false,
  },
  admin: { people: [], teams: [], can_set_up: true },
  parent: { people: [{ athlete_id: uuid(42), athlete_name: 'Jordan Ellis', relation: 'child' }], teams: [], can_set_up: false },
  records: { people: [{ athlete_id: uuid(31), athlete_name: 'Tayla Brooks', relation: 'self' }], teams: [], can_set_up: false },
}[mode];

// The club's open records: one holder each, initial and surname, and no weight on a body-weight record.
const rec = (key, way, holder_name, value, year, extra = {}) => {
  const test = tests.find((x) => x.key === key);
  return { test_id: test.id, test_name: test.name, test_key: key, kind: test.kind, way, holder_name, value, reps: null, ratio: null, year, ...extra };
};
const records = [
  rec('yoyo_ir1', 'best', 'P. Shah', 21.3, 2025),
  rec('bronco', 'best', 'S. Rivera', 281, 2026),
  rec('back_squat', 'best', 'S. Rivera', 140, 2026, { reps: 3 }),
  rec('back_squat', 'body_weight', 'T. Brooks', null, 2026, { reps: 3, ratio: 1.39 }),
  rec('chin_ups', 'best', 'A. Thompson', 21, 2026),
];

let sheetTest = 'bronco';
export function handle({ path, body }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return me;
  if (table === 'team_members') return memberships;
  if (table === 'team_captains' || table === 'club_captains') return [];
  if (table === 'teams') return [squad, open];
  if (table === 'calendars' || table === 'message_recipients') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'rpc/fitness_home') return home;
  if (table === 'rpc/fitness_tests_in_use') return tests.filter((x) => x.key !== 'bench_press');
  if (table === 'rpc/fitness_athlete_page') return mode === 'parent' ? jordanPage : taylaPage;
  if (table === 'rpc/fitness_teams') return home.teams;
  if (table === 'rpc/fitness_team_sheet') {
    const key = tests.find((x) => x.id === body?.p_test_id)?.key ?? sheetTest;
    sheetTest = key;
    return sheets[key] ?? [];
  }
  if (table === 'rpc/admin_fitness_tests') return adminTests;
  if (table === 'rpc/club_records') return records;
  if (table === 'rpc/my_child_consents') return [];
  if (table === 'rpc/club_policies') return { privacy_policy_url: 'https://example.com/privacy', safeguarding_policy_url: 'https://example.com/safeguarding', policy_version: '2026.1' };
  if (table === 'rpc/admin_safety_todos') return { wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0, exemptions_ending: 0 };
  if (table === 'rpc/child_activity_new') return [];
  if (table === 'rpc/my_medical_reviews') return [];
  return undefined;
}

const at = { clock: '2026-12-11T04:00:00Z', timezone: 'Australia/Perth', cachedClub: true };
export const shots = {
  athlete: [
    { name: 'tests-goals', path: '/tests', height: 760, ...at },
    { name: 'tests-bests', path: '/tests', height: 1000, click: ['Personal bests (1)'], ...at },
    { name: 'tests-own-time', path: '/tests', height: 1700, fullPage: true, click: ['Personal bests (1)'], then: { click: ['Add your own 1 km or 2 km time'] }, last: { fill: [['7:45', '7:38']] }, ...at },
    { name: 'tests-team-card', path: '/team', height: 760, ...at },
  ],
  coach: [
    { name: 'tests-home', path: '/tests', height: 600, ...at },
    { name: 'tests-record', path: `/tests/team/${squad.id}`, height: 1400, click: ['Bronco'], then: { fill: [['4:58', '5:09']] }, ...at },
    { name: 'tests-record-lift', path: `/tests/team/${open.id}`, height: 1100, click: ['Back squat'], ...at },
    { name: 'tests-set-goal', path: `/tests/athlete/${uuid(31)}`, height: 1300, fullPage: true, click: ['2 km'], then: { fill: [['4:58', '7:30']] }, ...at },
  ],
  parent: [
    { name: 'tests-parent', path: '/tests', height: 900, ...at },
  ],
  admin: [
    { name: 'tests-setup', path: '/tests/setup', height: 1500, fullPage: true, ...at },
  ],
  records: [
    { name: 'club-records-link', path: '/tests', height: 1400, fullPage: true, ...at },
    { name: 'club-records', path: '/tests', height: 1500, fullPage: true, click: ['Club records'], ...at },
  ],
}[mode];
