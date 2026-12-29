// Selection assessments, phases 1 and 2 (Matt, 2026-11-23). MODE=coach|admin|settings|athlete|guardian.
// coach: Sam Rivera on the panel of the 17 & Under squad's round: Home with the Selection
//   assessments card, their rounds, the round's athletes, one athlete's assessment, and
//   adding an observation.
// admin: Administration > Selection assessments, the criteria (netball example), opening a
//   round, a round with its panel and Add a selector open, and the Selection audit report.
// settings: the Selections switch in Club features (full page).
// athlete, guardian (phase 2): Mia Chen in the round, and her parent Lin Chen: Home with the
//   Selection card, and the Selection screen (dates and criteria).
// Phase 2 also adds the round's dates to the coach's and admin's shots, attendance counts on the
//   athlete's assessment, a coach's selection to-dos on Home, and the admin's date screen.
// Phase 5 adds games: MODE=coach gets `assessments-games` (Mia Chen's Games tab with a game open, her stats and her gains listed under Moments).
// Phase 4 adds feedback: MODE=coach gets `assessments-feedback` and `assessments-feedback-shared`; FEEDBACK=1 MODE=athlete gets `selection-feedback`.
// Phase 3 adds summaries: MODE=coach gets `assessments-summary` (Mia Chen, Sam's draft with a group open)
//   and `assessments-summary-signed` (Ava Thompson: Sam's signed summary beside Jess Okafor's), summary
//   lines on the round's list; MODE=admin gets
//   `admin-assessments-summaries` (who has signed), the recommendations at the foot of the criteria,
//   and the Summaries part of the audit report.
// The feature starts off, so this exports a club profile with it on and every shot sets cachedClub.
// Part 3 (auditors, 2026-11-27): MODE=admin gets `admin-assessments-auditors` (the round's Auditors tab with
//   Add an auditor open); MODE=auditor (Ari Kim, committee) gets `audits-round` and `audits-summaries`.
// Part 4 (register, 2026-11-27): MODE=admin gets `admin-assessments-audit-criteria` and `admin-assessments-register`.
// Sample people only. Dates are relative to today.
import { thunderProfile } from './thunder-club.mjs';

// Selector mode (29 December 2026): MODE=admin gets `admin-selector-mode-start` (crop 2080-3480 px) and `admin-selector-mode-guest` (crop 2200-3600 px); MODE=tablet gets `selector-mode-home` and `selector-mode-sign`; TABLET=setup gets `selector-mode-pin`.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'coach';
export const clubProfile = { ...thunderProfile, features: { selectionAssessments: true } };

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-09-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: '1980-01-01', wwcc_number: 'WWC1', wwcc_expires_on: '2028-01-01', stood_down_at: null,
};
const people = {
  coach: { ...base, id: uuid(11), email: 'sam@example.com', full_name: 'Sam Rivera', role: 'coach' },
  admin: { ...base, id: uuid(1), email: 'dana@example.com', full_name: 'Dana', role: 'admin' },
  // MODE=selector: another selector, asked whether they agree (SEL-33).
  selector: { ...base, id: uuid(12), email: 'jess@example.com', full_name: 'Jess Okafor', role: 'coach' },
  athlete: { ...base, id: uuid(201), email: 'mia@example.com', full_name: 'Mia Chen', role: 'athlete', date_of_birth: '2010-03-04', wwcc_number: null, wwcc_expires_on: null },
  auditor: { ...base, id: uuid(71), email: 'ari@example.com', full_name: 'Ari Kim', role: 'committee' },
  guardian: { ...base, id: uuid(301), email: 'lin@example.com', full_name: 'Lin Chen', role: 'guardian', wwcc_number: null, wwcc_expires_on: null },
};
const who = ['coach', 'selector', 'athlete', 'guardian', 'auditor'].includes(mode) ? mode : 'admin';
const me = people[who];
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2027, squad_id: null, selections_completed_at: null };
const open = { id: uuid(102), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2027, squad_id: null, selections_completed_at: null };
// Criteria sets (2026-11-27): a team inside the 17 & Under Squad, for the Who it's for checklist.
const blue = { id: uuid(103), name: '17 & Under Blue', sort_order: 5, kind: 'team', season: 2027, squad_id: squad.id, selections_completed_at: null };
const memberships = who === 'coach' ? [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }]
  : who === 'selector' ? [{ team_role: 'coach', coach_title: 'assistant_coach', selection: null, team: squad }]
  : who === 'athlete' ? [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }] : [];

const day = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const at = (days) => new Date(Date.now() + days * 86400000).toISOString();
const today = day(0);
// A round's first and last day, picked on the calendars by their labels.
const pickDays = (from, to) => [
  'Starts', new Date(Date.now() + from * 86400000).toDateString(),
  // Late in a month the last day can be on the calendar's next page.
  'Ends', ...(new Date(day(from)).getUTCMonth() === new Date(day(to)).getUTCMonth() ? [] : ['Next month']),
  new Date(Date.now() + to * 86400000).toDateString(),
];
// Who can be a selector or an auditor of the round being opened.
const setupPerson = (n, name, roles, extra = {}) => ({
  profile_id: uuid(n), name, roles, cleared: true, starts_on_panel: false, can_select: true, can_audit: false,
  audited_last: false, ...extra,
});
const setupPeople = [
  setupPerson(11, 'Sam Rivera', ['coach'], { starts_on_panel: true }),
  setupPerson(12, 'Jess Okafor', ['coach'], { starts_on_panel: true }),
  setupPerson(13, 'Alex Kim', ['coach']),
  setupPerson(71, 'Ari Kim', ['committee'], { can_select: false, can_audit: true, audited_last: true }),
];

// The netball example, as the app's starterCriteria() builds it.
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 34);
const STD = ['Below standard', 'Meets standard', 'Exceeds standard'];
const DEV = ['Developing', 'Meets standard', 'Exceeds standard'];
const group = (name, items, scale = STD) => ({ key: slug(name), name, scale, items: items.map((i) => ({ key: slug(i), name: i })) });
const criteria = {
  groups: [
    group('Technical ability', ['Passing and delivery', 'Catching and ball security', 'Position-specific skills', 'Ball handling']),
    group('Tactical understanding', ['Court awareness', 'Decision making', 'Structure execution', 'Adaptability']),
    group('Match performance', ['Influence on the game', 'Consistency', 'Performance under pressure']),
    group('Athletic capacity', ['Speed', 'Agility', 'Endurance', 'Strength and physical readiness']),
    group('Positional suitability', ['Primary position', 'Secondary position', 'Tactical fit', 'Versatility'], ['Developing', 'Suitable', 'Highly suitable']),
    group('Coachability', ['Accepts feedback', 'Applies feedback', 'Learning mindset'], DEV),
    group('Commitment', ['Attendance', 'Punctuality', 'Preparation', 'Communication'], DEV),
    group('Resilience', ['Responds to setbacks', 'Accountability', 'Emotional maturity'], DEV),
    group('Team focus', ['Supports teammates', 'Positive communication', 'Respect for coaches and officials', 'Team-first behaviour'], DEV),
  ],
  recommendations: ['Final team', 'Training partner', 'Not selected this time', 'More evidence needed'],
};

const ROUND = uuid(700);
// Part 2 (2026-11-27): rounds have a phase and round number, and name their criteria set.
const round = { id: ROUND, name: 'Trials', team_name: '17 & Under Squad', starts_on: day(-21), ends_on: day(28), phase: 1, round_number: 2, criteria_set_name: 'Junior criteria' };
const NEXT = uuid(701);
const nextRound = { id: NEXT, name: 'Phase 2, Round 1', team_name: '17 & Under Squad', starts_on: day(29), ends_on: day(70), phase: 2, round_number: 1, criteria_set_name: 'Senior criteria' };

const athlete = (n, name, observations, assessors, groups_covered, last, mine = 0) => ({
  id: uuid(200 + n), name, is_minor: true, observations, my_observations: mine, assessors, groups_covered,
  last_observed_on: last === null ? null : day(last),
});
const athletes = [
  athlete(1, 'Mia Chen', 6, 3, 5, -1, 3),
  athlete(2, 'Ava Thompson', 4, 2, 4, -3, 2),
  athlete(3, 'Zoe Williams', 2, 1, 2, -16, 2),
  athlete(4, 'Ruby Patel', 0, 0, 0, null),
  athlete(5, 'Ella Nguyen', 5, 3, 6, -2, 1),
  athlete(6, 'Isla Brown', 3, 2, 3, -6, 1),
];

const obs = (n, author, mine, context, days, note, ratings, extra = {}) => ({
  id: uuid(800 + n), author_name: author, mine, can_change: false, context, observed_on: day(days), note,
  corrects_id: null, created_at: at(days), ratings: ratings.map(([item_key, rating]) => ({ item_key, rating })), ...extra,
});
const observations = [
  obs(6, 'Sam Rivera', true, 'training', -1, 'Asked for feedback on her hold after the drill and used it in the next one.',
    [['accepts-feedback', 3], ['applies-feedback', 2]], { can_change: true }),
  obs(5, 'Jess Okafor', false, 'game', -4, 'Three intercepts in the second quarter against a taller shooter.',
    [['influence-on-the-game', 3], ['position-specific-skills', 3]]),
  obs(4, 'Sam Rivera', true, 'game', -4, 'Feeds into the circle were flat under pressure in the last quarter.',
    [['passing-and-delivery', 1], ['performance-under-pressure', 2]]),
  obs(3, 'Tom Becker', false, 'training', -9, 'First to set up and helped two new athletes with the warm-up.',
    [['supports-teammates', 3], ['preparation', null]]),
  obs(2, 'Jess Okafor', false, 'trial', -15, null, [['passing-and-delivery', 2], ['court-awareness', 2]]),
  obs(1, 'Sam Rivera', true, 'trial', -15, 'Read the centre pass well; drifted wide on the second phase.',
    [['court-awareness', 2], ['structure-execution', 2]]),
];
const assessment = {
  round_id: ROUND, round_name: round.name, closed: false, starts_on: round.starts_on, criteria, today,
  athlete_id: uuid(201), athlete_name: 'Mia Chen', observations,
};

const member = (n, name, added, extra = {}) => ({
  profile_id: uuid(n), name, added_at: at(added), added_by_name: 'Dana', removed_at: null, removed_by_name: null,
  declared_conflict: false, can_assess: true, own_children: 0, ...extra,
});
const panel = [
  member(11, 'Sam Rivera', -22, { declared_conflict: true, own_children: 1 }),
  member(12, 'Jess Okafor', -22),
  member(14, 'Tom Becker', -22),
  member(15, 'Dana Wright', -20, { independent: true }),
  member(16, 'Chris Hall', -22, { removed_at: at(-12), removed_by_name: 'Dana' }),
];
const PANEL_TAB = `Selectors (${panel.filter((m) => !m.removed_at).length})`;
const adminRounds = [
  { ...round, team_id: squad.id, season: 2027, closed_at: null, created_at: at(-22), athletes: 6, observations: 20, panel,
    criteria_set_id: uuid(801), criteria_set_name: 'Junior criteria', criteria_set_version: 2, can_change_criteria: false,
    can_delete: false, can_change_team: false },
  // Edit and delete (2026-11-27): the round coming up has nothing written, so it can move squad and be deleted.
  { ...nextRound, team_id: squad.id, season: 2027, closed_at: null, created_at: at(-3), athletes: 6, observations: 0, panel,
    criteria_set_id: uuid(802), criteria_set_version: 1, can_change_criteria: true,
    description: 'At the State Netball Centre, courts 3 and 4. Bring training kit and water.', can_delete: true, can_change_team: true },
  { id: uuid(702), name: 'Phase 1, Round 1', team_name: '17 & Under Squad', starts_on: day(-60), ends_on: day(-22), phase: 1, round_number: 1,
    team_id: squad.id, season: 2027, closed_at: at(-22), created_at: at(-61), athletes: 6, observations: 14, panel,
    criteria_set_id: uuid(801), criteria_set_name: 'Junior criteria', criteria_set_version: 1, can_change_criteria: false },
];
// Criteria sets (2026-11-27): MODE=admin adds `admin-assessments` on the Criteria sets tab,
// `admin-assessments-criteria` (a set's Criteria tab, groups folded), `admin-assessments-criteria-for`
// (Who it's for, 17 & Under Squad ticked) and `admin-assessments-open` (opening a round with the set chosen).
const setEvents = [
  { kind: 'saved', version: 2, detail: null, by_name: 'Dana', at: at(-25) },
  { kind: 'for', version: null, detail: '17 & Under Squad and its teams', by_name: 'Dana', at: at(-30) },
  { kind: 'created', version: 1, detail: 'Every squad and team', by_name: 'Dana', at: at(-40) },
];
const criteriaSets = [
  { id: uuid(801), name: 'Junior criteria', version: 2, for_all: false, for_label: '17 & Under Squad and its teams', groups: 9, items: 33, rounds: 1, archived_at: null, archived_by_name: null, updated_at: at(-25), updated_by_name: 'Dana' },
  { id: uuid(802), name: 'Senior criteria', version: 1, for_all: true, for_label: 'Every squad and team', groups: 6, items: 20, rounds: 0, archived_at: null, archived_by_name: null, updated_at: at(-10), updated_by_name: 'Dana' },
  { id: uuid(803), name: 'Club criteria', version: 1, for_all: true, for_label: 'Every squad and team', groups: 9, items: 33, rounds: 3, archived_at: at(-20), archived_by_name: 'Dana', updated_at: at(-60), updated_by_name: 'Dana' },
];
const juniorSet = {
  id: uuid(801), name: 'Junior criteria', version: 2, criteria, for_all: false,
  for: [{ team_id: squad.id, team_name: squad.name }], for_label: '17 & Under Squad and its teams',
  rounds: [{ id: ROUND, name: round.name, team_name: round.team_name, starts_on: round.starts_on, ends_on: round.ends_on, criteria_set_version: 2 }],
  archived_at: null, events: setEvents,
};
const setChoices = [
  { set_id: uuid(801), name: 'Junior criteria', version: 2, groups: 9, items: 33, for_label: '17 & Under Squad and its teams', is_default: true },
  { set_id: uuid(802), name: 'Senior criteria', version: 1, groups: 6, items: 20, for_label: 'Every squad and team', is_default: false },
];
const choices = [
  { profile_id: uuid(17), name: 'Pat Lowe', roles: ['guest'], cleared: true },
  { profile_id: uuid(1), name: 'Dana', roles: ['admin'], cleared: true },
  { profile_id: uuid(18), name: 'Noor Aziz', roles: ['coach'], cleared: false },
];

const selector = (name, on_panel, observations, athletes_covered, groups_covered, first, last, weeks, split, without_evidence, written_late, corrections) => ({
  name, on_panel, observations, athletes_covered, groups_covered, first_on: first === null ? null : day(first),
  last_on: last === null ? null : day(last), weeks_active: weeks, training: split[0], game: split[1], trial: split[2],
  other: split[3], without_evidence, written_late, corrections,
});
const audit = {
  round: {
    ...round, season: 2027, opened_at: at(-22), opened_by_name: 'Dana', closed_at: null, closed_by_name: null,
    criteria_groups: 9, criteria_items: 33, athletes: 6, observations: 20, today,
  },
  panel,
  selectors: [
    selector('Sam Rivera', true, 9, 5, 7, -15, -1, 3, [4, 3, 2, 0], 1, 0, 1),
    selector('Jess Okafor', true, 7, 4, 6, -15, -2, 3, [2, 3, 2, 0], 2, 1, 0),
    selector('Tom Becker', true, 3, 3, 3, -9, -6, 1, [3, 0, 0, 0], 0, 0, 0),
    selector('Dana Wright', true, 0, 0, 0, null, null, 0, [0, 0, 0, 0], 0, 0, 0),
    selector('Chris Hall', false, 1, 1, 1, -15, -15, 1, [0, 0, 1, 0], 0, 0, 0),
  ],
  athletes: athletes.map((a) => ({
    name: a.name, is_minor: true, observations: a.observations, selectors: a.assessors,
    groups_covered: a.groups_covered, last_observed_on: a.last_observed_on,
  })),
};

// Phase 2: the round's dates.
const date = (n, title, days, extra = {}) => ({
  id: uuid(900 + n), title, due_on: day(days), shared: true, done_at: null, done_by_name: null, removed_at: null,
  removed_by_name: null, created_by_name: 'Dana', created_at: at(-22), days_late: 0, ...extra,
});
const dates = [
  date(1, 'Criteria shared with athletes', -20, { done_at: at(-20), done_by_name: 'Dana' }),
  date(2, 'Trials', -6, { done_at: at(-5), done_by_name: 'Dana', days_late: 1 }),
  date(3, 'Observations complete', 5, { shared: false }),
  date(4, 'Selectors’ meeting', 9, { shared: false }),
  date(5, 'Teams named', 14),
  date(6, 'Feedback offered', 21),
  date(7, 'Second trial day', -2, { removed_at: at(-8), removed_by_name: 'Dana' }),
];
const standing = dates.filter((m) => !m.removed_at);
const shared = standing.filter((m) => m.shared).map((m) => ({ title: m.title, due_on: m.due_on, done: !!m.done_at }));
const infoRow = (r, is_me, athlete_id, athlete_name, team_name = r.team_name) => ({
  round_id: r.id, round_name: r.name, team_name, athlete_id, athlete_name, is_me, starts_on: r.starts_on, ends_on: r.ends_on,
  criteria, dates: r.id === ROUND ? shared : [], phase: r.phase, round_number: r.round_number, criteria_set_name: r.criteria_set_name,
});
// A parent sees each child: Mia in the 17 & Under Squad, and her brother Leo in the Open Squad on other criteria.
const info = (is_me) => [
  infoRow(round, is_me, uuid(201), 'Mia Chen'),
  infoRow(nextRound, is_me, uuid(201), 'Mia Chen'),
  ...(is_me ? [] : [infoRow({ ...round, id: uuid(703), name: 'Open trials', phase: 1, round_number: 1, criteria_set_name: 'Senior criteria' }, false, uuid(204), 'Leo Chen', 'Open Squad')]),
];

// Phase 4: feedback the head coach shares. FEEDBACK=1 gives the athlete and parent some.
const feedbackWords = {
  went_well: 'You read the play early and your timing onto the circle edge was the best in the group at trials.',
  work_on: 'Your left-hand pass under pressure. Ten minutes of wall passes before each session will make a difference.',
};

// Phase 3: summaries.
const rate = (pairs) => pairs.map(([item_key, rating]) => ({ item_key, rating }));
const summaryBase = {
  round_id: ROUND, round_name: round.name, team_name: round.team_name, closed: false, starts_on: round.starts_on,
  ends_on: round.ends_on, criteria, today, my_name: 'Sam Rivera', last_reopened: null, can_reopen: true,
};
const draftSummary = {
  ...summaryBase, athlete_id: uuid(201), athlete_name: 'Mia Chen', mine: null,
  prefill: rate([['passing-and-delivery', 1], ['court-awareness', 2], ['structure-execution', 2], ['performance-under-pressure', 2], ['accepts-feedback', 3], ['applies-feedback', 2]]),
  my_observations: { total: 3, training: 1, game: 1, trial: 1, other: 0 }, others_signed: 1, others: [],
};
const signedSummary = {
  ...summaryBase, athlete_id: uuid(202), athlete_name: 'Ava Thompson',
  mine: {
    id: uuid(951), signed_at: at(-1), updated_at: at(-1), recommendation: 'Final team',
    ratings: rate([['passing-and-delivery', 3], ['catching-and-ball-security', 2], ['court-awareness', 3], ['decision-making', 2], ['accepts-feedback', 3]]),
    strengths: 'Sees the next pass early and delivers it on time.', priorities: 'Holding space against a taller defender.', comments: null,
    notes: [{ item_key: 'catching-and-ball-security', note: 'Dropped two in the last trial; watch her hands at the next game.' }],
  },
  prefill: [], my_observations: { total: 2, training: 1, game: 1, trial: 0, other: 0 }, others_signed: 1,
  others: [{
    id: uuid(952), author_name: 'Jess Okafor', signed_at: at(-2), recommendation: 'Final team',
    ratings: rate([['passing-and-delivery', 2], ['court-awareness', 3], ['decision-making', 3], ['applies-feedback', 2]]),
    strengths: 'Calm with the ball in the last quarter.', priorities: null, comments: 'Seen at two games and a trial.',
    notes: [{ item_key: 'passing-and-delivery', note: 'Compare with the Thursday session before naming the team.' }],
  }],
};
// Part 6: a draft with an internal note open (Zoe Williams).
const noteSummary = {
  ...draftSummary, athlete_id: uuid(203), athlete_name: 'Zoe Williams',
  mine: {
    id: uuid(953), signed_at: null, updated_at: at(-1), recommendation: 'Final team', ratings: draftSummary.prefill,
    strengths: 'Strong, early leads into space.', priorities: 'Left-hand pass under pressure.', comments: '',
    notes: [{ item_key: 'catching-and-ball-security', note: 'Late to three sessions; spoke to her about it on Tuesday.' }],
  },
};
const summaryStatuses = [
  { athlete_id: uuid(201), mine: 'draft', signed: 1 },
  { athlete_id: uuid(203), mine: 'draft', signed: 1 },
  { athlete_id: uuid(202), mine: 'signed', signed: 2 },
  { athlete_id: uuid(205), mine: 'none', signed: 1 },
];
const adminSummaries = {
  ends_on: round.ends_on, closed: false,
  selectors: [
    { name: 'Sam Rivera', on_panel: true, athletes: 5, signed: 2, signed_late: 0, drafts: 1, reopened: 1 },
    { name: 'Jess Okafor', on_panel: true, athletes: 6, signed: 3, signed_late: 0, drafts: 0, reopened: 0 },
    { name: 'Tom Becker', on_panel: true, athletes: 6, signed: 0, signed_late: 0, drafts: 2, reopened: 0 },
    { name: 'Dana Wright', on_panel: true, athletes: 6, signed: 0, signed_late: 0, drafts: 0, reopened: 0 },
  ],
  signed: [
    { id: uuid(952), selector_name: 'Jess Okafor', athlete_name: 'Ava Thompson', signed_at: at(-2), late: false },
    { id: uuid(953), selector_name: 'Jess Okafor', athlete_name: 'Ella Nguyen', signed_at: at(-2), late: false },
    { id: uuid(954), selector_name: 'Jess Okafor', athlete_name: 'Mia Chen', signed_at: at(-1), late: false },
    { id: uuid(951), selector_name: 'Sam Rivera', athlete_name: 'Ava Thompson', signed_at: at(-1), late: false },
    { id: uuid(955), selector_name: 'Sam Rivera', athlete_name: 'Isla Brown', signed_at: at(-1), late: false },
  ],
  reopenings: [{ selector_name: 'Sam Rivera', athlete_name: 'Isla Brown', by_name: 'Dana', at: at(-2) }],
};

// Part 3: auditors.
const roundAuditors = [
  { profile_id: uuid(71), name: 'Ari Kim', added_at: at(-20), added_by_name: 'Dana', removed_at: null, removed_by_name: null,
    can_audit: true, own_children: 1, is_admin: false, other_rounds: 1 },
];
const auditorChoices = [
  { profile_id: uuid(72), name: 'Grace Lee', cleared: true, on_panel: false, audited_last: true },
  { profile_id: uuid(73), name: 'Henry Ford', cleared: true, on_panel: false, audited_last: false },
  { profile_id: uuid(15), name: 'Dana Wright', cleared: true, on_panel: true, audited_last: false },
  { profile_id: uuid(74), name: 'Olivia Park', cleared: false, on_panel: false, audited_last: false },
];
const person = (name, added, extra = {}) => ({ name, added_at: at(added), added_by_name: 'Dana', removed_at: null, removed_by_name: null, ...extra });
const auditorRound = {
  ...round, closed: false, criteria, criteria_set_version: 2, today, hidden: 1,
  panel: panel.map((m) => person(m.name, -22, { removed_at: m.removed_at, removed_by_name: m.removed_by_name, independent: m.independent })),
  auditors: [person('Ari Kim', -20)],
  athletes: athletes.filter((a) => a.name !== 'Ruby Patel').map((a, n) => ({
    id: a.id, name: a.name, is_minor: true, observations: a.observations, selectors: a.assessors,
    summaries_signed: [2, 2, 0, 1, 0][n] ?? 0, selectors_on_panel: 4, feedback: a.name === 'Ava Thompson' ? 'shared' : 'none',
  })),
};
const auditorAssessment = {
  ...assessment, phase: round.phase, round_number: round.round_number, team_name: round.team_name, ends_on: round.ends_on, is_minor: true,
  athlete_id: uuid(202), athlete_name: 'Ava Thompson',
  summaries: [
    { id: uuid(951), author_name: 'Sam Rivera', ...signedSummary.mine },
    { ...signedSummary.others[0] },
  ].map((x) => ({ ...x, strengths: x.strengths ?? '', priorities: x.priorities ?? '', comments: x.comments ?? '' })),
  unsigned: 2,
  summary_events: [
    { author_name: 'Jess Okafor', kind: 'signed', late: false, by_name: 'Jess Okafor', at: at(-2) },
    { author_name: 'Sam Rivera', kind: 'signed', late: false, by_name: 'Sam Rivera', at: at(-1) },
  ],
  feedback: { ...feedbackWords, author_name: 'Sam Rivera', shared_at: at(-1), seen_at: at(0) },
  feedback_events: [{ kind: 'shared', by_name: 'Sam Rivera', at: at(-1) }],
};

// Part 4: the round record and the season register.
const roundRecord = {
  criteria: { set_name: 'Junior criteria', version: 2, saved_at: at(-25), saved_by_name: 'Dana', for_label: '17 & Under Squad and its teams',
    groups: 9, items: 33, recommendations: 3, set_state: 'changed', set_version: 3 },
  events: [
    { kind: 'opened', detail: 'Phase 1, Round 2 · Junior criteria, version 2', by_name: 'Dana', at: at(-22) },
    { kind: 'dates', detail: 'Ends one week later', by_name: 'Dana', at: at(-10) },
  ],
};
const regRound = (r, extra) => ({
  id: r.id, team_id: squad.id, team_name: r.team_name, name: r.name, phase: r.phase, round_number: r.round_number,
  starts_on: r.starts_on, ends_on: r.ends_on, last_day: r.ends_on, closed_at: null, opened_at: at(-22), opened_by_name: 'Dana',
  criteria_set_id: uuid(801), criteria_set_name: r.criteria_set_name, criteria_set_version: 2, set_fits: true,
  panel: panel.filter((m) => !m.removed_at).map((m) => ({ name: m.name, independent: !!m.independent })),
  declared_conflicts: 1, auditors: ['Ari Kim'], athletes: 6, observations: 20, athletes_observed: 5,
  summaries_signed: 9, summaries_expected: 22, feedback_shared: 3, released: null, clashes: [], ...extra,
});
const register = {
  season: 2027, today, seasons: [2027, 2026],
  groups: [
    { id: squad.id, name: squad.name, kind: 'squad', squad_id: null, athletes: 6 },
    { id: open.id, name: open.name, kind: 'squad', squad_id: null, athletes: 12 },
    { id: blue.id, name: blue.name, kind: 'team', squad_id: squad.id, athletes: 6 },
  ],
  rounds: [
    regRound({ ...adminRounds[2], criteria_set_name: 'Junior criteria' }, { closed_at: at(-22), last_day: day(-22), observations: 14, athletes_observed: 4, summaries_signed: 20, criteria_set_version: 1 }),
    regRound(round, { auditors: [] }),
    regRound(nextRound, { auditors: [], observations: 0, athletes_observed: 0, summaries_signed: 0, criteria_set_id: uuid(802), criteria_set_version: 1 }),
  ],
  sets: criteriaSets.map((x) => ({ id: x.id, name: x.name, for_label: x.for_label, version: x.version, archived_at: x.archived_at, rounds_season: x.rounds, rounds_ever: x.rounds })),
  set_events: setEvents.map((e) => ({ ...e, set_name: 'Junior criteria' })),
  round_events: [{ round_id: ROUND, kind: 'dates', detail: 'Ends one week later', by_name: 'Dana', at: at(-10) }],
};

// Part 5 of the review (sign-off and the committee report, 2026-12-27): SIGN=1 MODE=auditor gets `audits-sign-off`; SIGN=2 gets `audits-signed`;
// FINDING=1 MODE=admin gets `admin-assessments-follow-up`; COMMITTEE=1 MODE=admin gets `admin-assessments-committee`.
const finding = (extra = {}) => ({
  id: uuid(960), auditor_name: 'Ari Kim', mine: false, finding: 'follow_up', note: 'Two athletes had only one selector write about them.',
  signed_at: at(-2), feedback_fits: true, team_fits: true, replaced_at: null, followed_up_at: null, followed_up_by_name: null, follow_up_note: null, ...extra,
});
const followedUp = { followed_up_at: at(-1), followed_up_by_name: 'Dana', follow_up_note: 'A second selector watched both at training before the squad was named.' };
const seasonRounds = process.env.COMMITTEE === '1' ? [
  regRound({ ...adminRounds[2], criteria_set_name: 'Junior criteria' }, { closed_at: at(-22), last_day: day(-22), observations: 96, athletes: 24, athletes_observed: 24, summaries_signed: 72, summaries_expected: 72, criteria_set_version: 1, auditors: ['Ari Kim'] }),
  regRound({ ...round, starts_on: day(-20), ends_on: day(-3) }, { closed_at: at(-2), last_day: day(-3), athletes: 24, athletes_observed: 24, observations: 88, summaries_signed: 70, summaries_expected: 72, auditors: ['Ari Kim'] }),
  regRound(nextRound, { auditors: ['Ari Kim'], observations: 0, athletes_observed: 0, summaries_signed: 0, criteria_set_id: uuid(802), criteria_set_version: 1 }),
] : null;
const outcomes = seasonRounds ? [
  { round_id: seasonRounds[0].id, told: 24, findings: [finding({ finding: 'no_concerns', note: null, signed_at: at(-20) })], proposals: [] },
  { round_id: seasonRounds[1].id, told: 24, findings: [finding(followedUp)], proposals: [
    { team_name: squad.name, kind: 'squad', status: 'confirmed', places: 15, sent_by_name: 'Sam Rivera', sent_at: at(-2), answered_by_name: 'Dana', answered_at: at(-1), changed: false, agreement: { agreed: 3, disagreed: 0, waiting: 0 }, audited_first: true, differences: 0 },
    { team_name: blue.name, kind: 'team', status: 'sent', places: 12, sent_by_name: 'Sam Rivera', sent_at: at(0), answered_by_name: null, answered_at: null, changed: null, agreement: { agreed: 2, disagreed: 1, waiting: 0 }, audited_first: null, differences: 1 },
  ] },
  { round_id: seasonRounds[2].id, told: 0, findings: [], proposals: [] },
] : [];

// Selectors agree, and the auditor compares (28 December 2026, SEL-33 and SEL-34).
const signers = ['Sam Rivera', 'Jess Okafor', 'Lee Park'];
const signedBy = (recommendations) => recommendations.map((recommendation, i) => ({ name: signers[i], recommendation }));
const placed = [
  [202, 'Ava Thompson', 'touring', ['Final team', 'Final team', 'Final team']],
  [205, 'Ella Nguyen', 'touring', ['Final team', 'Training partner', 'Final team']],
  [201, 'Mia Chen', 'touring', ['Final team', 'Final team', 'Final team']],
  [206, 'Isla Brown', 'training_partner', ['Training partner', 'Training partner', 'Training partner']],
  [203, 'Zoe Williams', 'training_partner', ['Training partner', 'Final team', 'Final team']],
  [204, 'Ruby Patel', null, ['Not selected this time', 'Training partner', 'Not selected this time']],
];
const PROPOSAL = uuid(970);
const toAnswer = {
  id: PROPOSAL, team_id: uuid(501), team_name: '17 & Under Blue', kind: 'team', status: 'sent', sent_by_name: 'Sam Rivera', sent_by_me: false,
  sent_at: at(-1), answered_at: null, changed: false, my_answer: null,
  athletes: placed.map(([id, name, place]) => ({ id: uuid(id), name, place, left_to_admin: false })),
};
const agreement = { agreed: 2, disagreed: 1, waiting: 0 };
const selectorAnswers = [
  { name: 'Sam Rivera', proposed: true, agrees: true, reason: null, reason_hidden: false, answered_at: at(-1) },
  { name: 'Jess Okafor', proposed: false, agrees: false, reason: 'I had Zoe in the final team ahead of Ella after both trial games.', reason_hidden: false, answered_at: at(-1) },
  { name: 'Lee Park', proposed: false, agrees: true, reason: null, reason_hidden: false, answered_at: at(0) },
];
const auditedProposal = {
  id: PROPOSAL, team_name: '17 & Under Blue', kind: 'team', status: 'sent', latest: true, sent_by_name: 'Sam Rivera', sent_at: at(-1),
  answered_by_name: null, answered_at: null, changed: false, agreement, selectors: selectorAnswers, places_kept: false, left_out_later: true,
  athletes: placed.filter(([, name]) => name !== 'Ruby Patel').map(([id, name, place, recs]) => ({ id: uuid(id), name, place, differs: name === 'Zoe Williams', difference_reason: name === 'Zoe Williams' ? 'Zoe joined late and needs more time with our defence before a full season.' : null, confirmed_place: null, signed: signedBy(recs) })),
};

// Selector mode (29 December 2026): the round's only guest, the tablets used, and a tablet in their hands.
const guestTablets = [
  { id: uuid(951), selector_name: 'Dana Wright', started_by_name: 'Dana', started_at: at(-0.05), ends_at: at(0.12), ended_at: null, ended_how: null, signed: 2 },
  { id: uuid(952), selector_name: 'Dana Wright', started_by_name: 'Dana', started_at: at(-7), ends_at: at(-6.8), ended_at: at(-6.9), ended_how: 'logged_out', signed: 0 },
];
const tabletState = (status) => ({
  'selector-mode-BAYSIDE': JSON.stringify({ club: 'BAYSIDE', token: 'sample', selectorName: 'Robin Hart', roundId: ROUND, endsAt: at(0.15), status }),
});
export function handle({ path, params, single, body }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'rpc/selection_round_tablets') return guestTablets;
  if (table === 'rpc/selector_mode_call') {
    const sent = typeof body === 'string' ? JSON.parse(body) : body;
    if (process.env.TABLET === 'setup') return { state: 'setup' };
    if (['lock', 'state', 'unlock'].includes(sent.p_call)) return { state: 'open' };
    return { state: 'open', data: handle({ path: `/rest/v1/rpc/${sent.p_call}`, params, single: false, body: sent.p_args }) };
  }
  if (table === 'profiles') return params.get('status') ? Object.values(people) : me;
  if (table === 'team_members') return memberships;
  if (table === 'team_captains' || table === 'club_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'teams') return [open, squad, blue];
  if (table === 'calendars' || table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'check_ins') return single ? null : [];
  if (table === 'rpc/my_selection_rounds') {
    return [{ ...round, closed_at: null, athletes: 6, my_observations: 9 }, { ...nextRound, closed_at: null, athletes: 6, my_observations: 0 }];
  }
  if (table === 'rpc/selection_round_sheet') {
    return { ...round, closed: false, criteria, today, hidden: 1, athletes };
  }
  if (table === 'rpc/athlete_assessment') return assessment;
  if (table === 'rpc/my_assessment_summary') {
    const sent = typeof body === 'string' ? JSON.parse(body || '{}') : body ?? {};
    return [uuid(202), uuid(206)].includes(sent.p_athlete_id) ? signedSummary : sent.p_athlete_id === uuid(203) ? noteSummary : draftSummary;
  }
  if (path === '/functions/v1/game-stats') {
    return { stats: { goals: 0, shots: 0, gains: 4, turnovers: 2, feeds: 11, offensiveRebounds: 0, defensiveRebounds: 1, minutes: 38, positions: ['C', 'WA'], netPoints: 6.5 }, moments: [
      ...[[1, 812], [1, 640], [1, 455], [2, 870], [2, 511], [2, 203], [3, 744], [3, 590], [3, 121], [4, 660], [4, 305]].map(([quarter, left]) => ({ quarter, left, kind: 'feed', position: quarter < 3 ? 'C' : 'WA' })),
      { quarter: 1, left: 702, kind: 'gain', position: 'C', detail: 'Intercept' },
      { quarter: 2, left: 245, kind: 'gain', position: 'C', detail: 'Intercept' },
      { quarter: 3, left: 418, kind: 'gain', position: 'WA', detail: 'Deflection' },
      { quarter: 4, left: 96, kind: 'gain', position: 'WA', detail: 'Intercept' },
      { quarter: 2, left: 630, kind: 'turnover', position: 'C', detail: 'Bad pass' },
      { quarter: 4, left: 512, kind: 'turnover', position: 'WA', detail: 'Footwork' },
      { quarter: 3, left: 77, kind: 'rebound', position: 'WA', detail: 'defensive' },
    ] };
  }
  if (table === 'rpc/selection_round_games') {
    return [
      { fixture_id: uuid(601), team_name: '17 & Under Squad', opponent: 'Coastal Sharks', round_name: 'Trial game 2', starts_at: at(-2), played_on: day(-2), recorded: true },
      { fixture_id: uuid(602), team_name: '17 & Under Squad', opponent: 'Northern Stars', round_name: 'Trial game 1', starts_at: at(-9), played_on: day(-9), recorded: false },
    ];
  }
  if (table === 'rpc/athlete_feedback') {
    const sent = typeof body === 'string' ? JSON.parse(body || '{}') : body ?? {};
    const ava = sent.p_athlete_id === uuid(202);
    return {
      round_id: ROUND, round_name: round.name, closed: false, athlete_id: sent.p_athlete_id,
      athlete_name: athletes.find((a) => a.id === sent.p_athlete_id)?.name ?? 'Mia Chen', is_minor: true, can_write: true,
      feedback: ava ? { ...feedbackWords, author_name: 'Sam Rivera', shared_at: at(-1), seen_at: at(0), updated_at: at(-1) } : null,
    };
  }
  if (table === 'rpc/selection_round_feedback') {
    return [
      { athlete_id: uuid(202), state: 'shared', seen: true },
      { athlete_id: uuid(203), state: 'draft', seen: false },
    ];
  }
  if (table === 'rpc/my_selection_feedback') {
    if (who !== 'athlete' && who !== 'guardian') return [];
    // RELEASE=1 shares words and parts of the summary together.
    if (process.env.FEEDBACK !== '1' && process.env.RELEASE !== '1') return [];
    return [{
      round_id: ROUND, round_name: round.name, team_name: round.team_name, athlete_id: uuid(201), athlete_name: 'Mia Chen',
      is_me: who === 'athlete', ...feedbackWords, shared_on: day(-1), from_name: 'Sam Rivera',
    }];
  }
  if (table === 'rpc/mark_selection_feedback_seen') return null;
  if (table === 'rpc/admin_selection_feedback') {
    return {
      athletes: 6,
      shared: [
        { athlete_name: 'Ava Thompson', shared_at: at(-1), shared_by_name: 'Sam Rivera', seen_at: at(0), withdrawn: 0 },
        { athlete_name: 'Ella Nguyen', shared_at: at(-1), shared_by_name: 'Sam Rivera', seen_at: null, withdrawn: 1 },
        { athlete_name: 'Isla Brown', shared_at: null, shared_by_name: 'Sam Rivera', seen_at: null, withdrawn: 1 },
      ],
    };
  }
  // Part 5: releases. RELEASE=1 gives the athlete and parent Mia's released assessment.
  if (table === 'rpc/i_lead_selection_round') return who === 'coach';
  // SEL-26 and SEL-27: what everyone signed, and proposing a team.
  if (table === 'rpc/selector_round_proposals') return { left_to_sign: 0, hidden: 0, proposals: [toAnswer] };
  if (table === 'rpc/team_proposal_answers_for') return { agreement, selectors: selectorAnswers, audit: null };
  if (table === 'rpc/auditor_round_proposals') return [auditedProposal];
  if (table === 'rpc/auditor_athlete_places') {
    return [{ team_name: '17 & Under Blue', kind: 'team', status: 'sent', place: 'touring', confirmed_place: null, places_kept: false }];
  }
  if (table === 'rpc/selection_round_ready_to_sign') return true;
  if (table === 'rpc/selection_round_signed') {
    const by = (recommendations) => [['Sam Rivera', who === 'coach'], ['Jess Okafor', who === 'selector'], ['Lee Park', false]]
      .slice(0, recommendations.length).map(([name, mine], i) => ({ name, mine, recommendation: recommendations[i] }));
    return [
      { athlete_id: uuid(202), name: 'Ava Thompson', signed: by(['Final team', 'Final team', 'Final team']) },
      { athlete_id: uuid(205), name: 'Ella Nguyen', signed: by(['Final team', 'Training partner', 'Final team']) },
      { athlete_id: uuid(206), name: 'Isla Brown', signed: by(['Training partner', 'Training partner', 'Training partner']) },
      { athlete_id: uuid(201), name: 'Mia Chen', signed: by(['Final team', 'Final team', 'Final team']) },
      { athlete_id: uuid(204), name: 'Ruby Patel', signed: by(['Not selected this time', 'Training partner', 'Not selected this time']) },
      { athlete_id: uuid(203), name: 'Zoe Williams', signed: by(['Training partner', 'Final team', 'Final team']) },
    ];
  }
  if (table === 'rpc/athlete_round_tests') {
    if (body.p_athlete_id !== uuid(201)) return [];
    return [
      { id: uuid(951), test_name: 'Yo-yo IR1', kind: 'yoyo', done_on: day(-3), value: 17.4, reps: null },
      { id: uuid(952), test_name: 'Bronco', kind: 'time', done_on: day(-10), value: 318, reps: null },
      { id: uuid(953), test_name: 'Chin-ups', kind: 'reps', done_on: day(-3), value: 6, reps: null },
    ];
  }
  if (table === 'rpc/selection_round_proposals') {
    return [{ team_id: uuid(500), team_name: round.team_name, kind: 'squad', proposal: null }, { team_id: uuid(501), team_name: '17 & Under Blue', proposal: null }, { team_id: uuid(502), team_name: '17 & Under Gold', proposal: null }];
  }
  if (table === 'rpc/athlete_release') {
    const sent = typeof body === 'string' ? JSON.parse(body || '{}') : body ?? {};
    // Ava (202) and Isla (206) have the head coach's summary signed.
    const signed = [uuid(202), uuid(206)].includes(sent.p_athlete_id);
    return {
      round_id: ROUND, round_name: round.name, phase: round.phase, round_number: round.round_number,
      team_name: round.team_name, criteria_set_name: round.criteria_set_name, closed: false, criteria,
      athlete_id: sent.p_athlete_id, athlete_name: athletes.find((a) => a.id === sent.p_athlete_id)?.name ?? 'Mia Chen',
      is_minor: true, can_release: true, my_summary_signed: signed, my_name: 'Sam Rivera',
      summary: !signed ? null : { ratings: signedSummary.mine.ratings, recommendation: 'Final team', strengths: signedSummary.mine.strengths,
        priorities: signedSummary.mine.priorities, comments: '' },
      notes_count: 2,
      release: null,
    };
  }
  if (table === 'rpc/selection_round_releases') return [{ athlete_id: uuid(205), released: true, seen: false }];
  if (table === 'rpc/my_released_assessments') {
    if ((who !== 'athlete' && who !== 'guardian') || process.env.RELEASE !== '1') return [];
    return [{
      round_id: ROUND, round_name: round.name, phase: round.phase, round_number: round.round_number,
      team_name: round.team_name, criteria_set_name: round.criteria_set_name, athlete_id: uuid(201),
      athlete_name: 'Mia Chen', is_me: who === 'athlete', from_name: 'Sam Rivera', released_on: day(-1), is_new: true,
      strengths: 'Reads the play early and times her run onto the circle edge well.',
      priorities: 'Left-hand pass under pressure, and talking more in defence.',
      comments: null, recommendation: null,
      groups: [
        { name: 'Technical ability', scale: STD, items: [
          { name: 'Passing and delivery', step: 'Meets standard' }, { name: 'Catching and ball security', step: 'Exceeds standard' },
          { name: 'Ball handling', step: 'Meets standard' }] },
        { name: 'Tactical understanding', scale: STD, items: [{ name: 'Court awareness', step: 'Exceeds standard' }, { name: 'Decision making', step: 'Meets standard' }] },
        { name: 'Coachability', scale: DEV, items: [{ name: 'Accepts feedback', step: 'Exceeds standard' }] },
      ],
    }];
  }
  if (table === 'rpc/mark_assessment_release_seen') return null;
  if (table === 'rpc/admin_selection_releases') {
    return { athletes: 6, released: [{ athlete_name: 'Ava Thompson', released_at: at(-1), released_by_name: 'Sam Rivera',
      parts_line: 'Ratings for 4 of 9 groups, strengths, development priorities', seen_at: at(0), withdrawn: 0 }] };
  }
  if (table === 'rpc/selection_round_summaries') return summaryStatuses;
  if (table === 'rpc/admin_selection_summaries') return adminSummaries;
  if (table === 'rpc/admin_assessment_criteria') return mode === 'admin' && process.env.CRITERIA === 'none' ? null : criteria;
  if (table === 'rpc/admin_selection_rounds') return adminRounds;
  if (table === 'rpc/admin_selection_round_not_told') return [{ athletes: 6, not_told: 4 }];
  if (table === 'rpc/admin_criteria_sets') return criteriaSets;
  if (table === 'rpc/admin_criteria_set') return juniorSet;
  if (table === 'rpc/admin_selection_round_set_choices') return setChoices;
  if (table === 'rpc/admin_selection_setup_people') return setupPeople;
  // CLASH=1: the dates being picked overlap the round running now.
  if (table === 'rpc/admin_selection_round_clashes') {
    return process.env.CLASH === '1' ? [{ round_name: round.name, team_name: round.team_name, starts_on: round.starts_on, last_day: round.ends_on, criteria_set_name: 'Junior criteria', free_from: day(29) }] : [];
  }
  if (table === 'rpc/admin_selection_panel_choices') return choices;
  if (table === 'rpc/admin_selection_auditors') return roundAuditors;
  if (table === 'rpc/admin_selection_auditor_choices') return auditorChoices;
  if (table === 'rpc/my_selection_audits') {
    return who === 'auditor' ? [{ ...round, closed_at: null, athletes: 5, observations: 18 }, { ...nextRound, closed_at: null, athletes: 6, observations: 0 }] : [];
  }
  if (table === 'rpc/auditor_selection_round') return process.env.SIGN ? { ...auditorRound, starts_on: day(-29), ends_on: day(-1) } : auditorRound;
  if (table === 'rpc/selection_round_findings_list') {
    if (mode === 'auditor') return process.env.SIGN === '1' ? [] : [finding({ mine: true, ...followedUp })];
    return process.env.FINDING === '1' ? [finding()] : [];
  }
  if (table === 'rpc/admin_selection_season_outcomes') return outcomes;
  if (table === 'rpc/auditor_athlete_assessment') return auditorAssessment;
  if (table === 'rpc/admin_selection_audit') return { ...audit, auditors: roundAuditors };
  if (table === 'rpc/admin_selection_round_record') return roundRecord;
  if (table === 'rpc/admin_selection_register') return seasonRounds ? { ...register, rounds: seasonRounds } : register;
  if (table === 'rpc/admin_selection_round_deletions') {
    return [{ id: uuid(790), team_name: 'Open Squad', name: 'Trials', phase: 1, round_number: 1, starts_on: day(40), ends_on: day(54),
      opened_by_name: 'Dana', deleted_by_name: 'Dana', deleted_at: at(-2) }];
  }
  if (table === 'rpc/admin_selection_milestones') return dates;
  if (table === 'rpc/selection_round_dates') {
    return standing.map((m) => ({ id: m.id, title: m.title, due_on: m.due_on, done: !!m.done_at }));
  }
  if (table === 'rpc/athlete_round_attendance') return [{ sessions: 6, attended: 5 }];
  if (table === 'rpc/my_selection_todos') {
    if (mode !== 'coach') return [];
    return [
      { kind: 'date', round_id: ROUND, round_name: round.name, milestone_id: uuid(903), title: 'Observations complete', due_on: day(5), athletes: null, for_admin: false },
    ];
  }
  if (table === 'rpc/my_selection_info') return who === 'athlete' ? info(true) : who === 'guardian' ? info(false) : [];
  if (table === 'rpc/record_retention') return { enabled: false, check_ins_months: 12, goals_months: 12, messages_months: 36, attendance_months: 12, certificates_months: 12, access_log_months: 84, updated_by_name: null, updated_at: null };
  return undefined;
}

const q = `round=${ROUND}&athlete=${uuid(201)}`;
export const shots = {
  coach: [
    { name: 'assessments-home-full', path: '/', height: 2600, cachedClub: true, fullPage: true },
    { name: 'assessments-rounds', path: '/assessments', height: 900, cachedClub: true },
    { name: 'assessments-round', path: `/assessments/round?id=${ROUND}`, height: 1400, cachedClub: true },
    { name: 'assessments-signed', path: `/assessments/signed?round=${ROUND}`, height: 700, cachedClub: true },
    { name: 'assessments-signed-tablet', path: `/assessments/signed?round=${ROUND}`, width: 1180, height: 700, cachedClub: true },
    { name: 'assessments-propose', path: `/assessments/propose?round=${ROUND}&team=${uuid(501)}`, height: 1000, cachedClub: true, click: ['Final team'] },
    // The third athlete, Zoe, is one no other selector agrees about (SEL-36).
    { name: 'assessments-propose-why', path: `/assessments/propose?round=${ROUND}&team=${uuid(501)}`, height: 2600, cachedClub: true, then: { click: [['Training partner', 2]] }, last: { fill: { 'For example, we need another defender': 'Zoe joined late and needs more time with our defence before a full season.' } } },
    { name: 'assessments-propose-tablet', path: `/assessments/propose?round=${ROUND}&team=${uuid(501)}`, width: 1180, height: 820, cachedClub: true, click: ['Final team'] },
    { name: 'assessments-athlete', path: `/assessments/athlete?${q}`, height: 3600, cachedClub: true },
    {
      name: 'assessments-observe', path: `/assessments/observe?${q}`, height: 1500, cachedClub: true,
      click: ['Game', 'Match performance'],
      then: {
        click: ['Influence on the game', 'Exceeds standard'],
        fill: [['Such as “Won three intercepts in the second quarter”', 'Called the switch early and took two intercepts in the third quarter.']],
      },
    },
    {
      name: 'assessments-summary', path: `/assessments/summary?${q}`, height: 700, cachedClub: true,
      click: ['Technical ability (1 of 4)'],
    },
    {
      name: 'assessments-summary-recommendation', path: `/assessments/summary?${q}`, height: 700, cachedClub: true,
      click: ['Next', 'Training partner'],
    },
    {
      name: 'assessments-summary-sign', path: `/assessments/summary?round=${ROUND}&athlete=${uuid(203)}`, height: 700, cachedClub: true,
      click: ['Next', 'Next', 'Next'],
    },
    { name: 'assessments-tests', path: `/assessments/athlete?${q}`, height: 1000, cachedClub: true, click: ['Tests (3)'] },
    {
      name: 'assessments-games', path: `/assessments/athlete?${q}`, height: 1400, cachedClub: true,
      click: ['Games (2)'],
      then: { click: [`v Coastal Sharks · ${new Date(`${day(-2)}T00:00:00Z`).toLocaleDateString('en-AU', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}`, 'Gains (4)'] },
    },
    {
      name: 'assessments-feedback', path: `/assessments/feedback?round=${ROUND}&athlete=${uuid(206)}`, height: 1400, cachedClub: true,
      fill: [
        ['Such as “Strong, early leads into space”', feedbackWords.went_well],
        ['Such as “Left-hand pass under pressure”', feedbackWords.work_on],
      ],
      click: ['What the other selectors signed (1)'],
    },
    {
      name: 'assessments-summary-note', path: `/assessments/summary?round=${ROUND}&athlete=${uuid(203)}`, height: 2400, cachedClub: true,
      click: ['Technical ability (1 of 4) · 1 internal note'],
    },
    {
      name: 'assessments-release', path: `/assessments/feedback?round=${ROUND}&athlete=${uuid(206)}`, height: 2000, cachedClub: true,
      fill: [
        ['Such as “Strong, early leads into space”', feedbackWords.went_well],
        ['Such as “Left-hand pass under pressure”', feedbackWords.work_on],
      ],
      click: ['Add parts of my signed summary'],
    },
    { name: 'assessments-release-everyone', path: `/assessments/release?round=${ROUND}`, height: 1400, cachedClub: true },
    { name: 'assessments-feedback-shared', path: `/assessments/feedback?round=${ROUND}&athlete=${uuid(202)}`, height: 1400, cachedClub: true },
    {
      name: 'assessments-summary-signed', path: `/assessments/summary?round=${ROUND}&athlete=${uuid(202)}`, height: 2600, cachedClub: true,
      click: ['Technical ability (2 of 4)'],
    },
  ],
  admin: [
    { name: 'admin-assessments', path: '/admin/assessments', height: 1400, cachedClub: true, click: ['Criteria sets (2)', 'Archived (1)'] },
    { name: 'admin-assessments-rounds', path: '/admin/assessments', height: 1400, cachedClub: true, click: ['Finished (1)'] },
    { name: 'admin-assessments-criteria', path: `/admin/assessments/criteria?id=${uuid(801)}`, height: 1400, cachedClub: true },
    { name: 'admin-assessments-criteria-for', path: `/admin/assessments/criteria?id=${uuid(801)}`, height: 1400, cachedClub: true, click: ['Who it’s for'] },
    { name: 'admin-assessments-criteria-history', path: `/admin/assessments/criteria?id=${uuid(801)}`, height: 1400, cachedClub: true, click: ['History (3)'] },
    // Opening a round (27 December 2026): five steps, here the first, the dates and the last.
    {
      name: 'admin-assessments-open', path: '/admin/assessments/open', height: 1400, cachedClub: true,
      click: ['17 & Under Squad'], then: { fill: [['Such as Trials', 'Trials']] },
    },
    {
      name: 'admin-assessments-open-dates', path: '/admin/assessments/open', height: 1400, cachedClub: true,
      click: ['17 & Under Squad'], then: { fill: [['Such as Trials', 'Trials']], click: ['Next'], press: pickDays(1, 3) },
    },
    {
      name: 'admin-assessments-open-check', path: '/admin/assessments/open', height: 1400, cachedClub: true,
      click: ['17 & Under Squad'], then: { fill: [['Such as Trials', 'Trials']], click: ['Next'], press: pickDays(1, 3) },
      last: { click: ['Next', 'Next', 'Next'] },
    },
    // CLASH=1 MODE=admin: dates that overlap the round running now.
    ...(process.env.CLASH === '1' ? [{
      name: 'admin-assessments-clash', path: '/admin/assessments/open', height: 1400, cachedClub: true,
      click: ['17 & Under Squad'], then: { click: ['Next'], press: pickDays(1, 3) },
      settle: 1500,
    }] : []),
    // Second usability pass: a round is four tabs (Dates first), and the audit report folds its sections.
    { name: 'admin-assessments-dates', path: `/admin/assessments/round?id=${ROUND}`, height: 1900, cachedClub: true },
    {
      name: 'admin-assessments-round', path: `/admin/assessments/round?id=${ROUND}`, height: 1900, cachedClub: true,
      click: [PANEL_TAB, 'Add a selector'],
    },
    { name: 'admin-selector-mode-start', path: `/admin/assessments/round?id=${ROUND}`, height: 1900, cachedClub: true, click: [PANEL_TAB, 'Start selector mode on this tablet'] },
    { name: 'admin-selector-mode-guest', path: `/admin/assessments/round?id=${ROUND}`, height: 1900, cachedClub: true, click: [PANEL_TAB, 'Add a selector', 'Add a guest with no account'] },
    { name: 'admin-assessments-auditors', path: `/admin/assessments/round?id=${ROUND}`, height: 1900, cachedClub: true, click: ['Auditors (1)', 'Add an auditor'] },
    { name: 'admin-assessments-round-reports', path: `/admin/assessments/round?id=${ROUND}`, height: 1900, cachedClub: true, click: ['Reports'] },
    { name: 'admin-assessments-round-details', path: `/admin/assessments/round?id=${ROUND}`, height: 1900, cachedClub: true, click: ['Edit'] },
    // Edit and delete (2026-11-27): the round coming up, on its Edit tab, and asking before it is deleted.
    { name: 'admin-assessments-close', path: `/admin/assessments/round?id=${ROUND}`, height: 1900, cachedClub: true, click: ['Edit', 'Close the round'] },
    { name: 'admin-assessments-edit', path: `/admin/assessments/round?id=${NEXT}`, height: 1900, cachedClub: true, click: ['Edit'] },
    {
      name: 'admin-assessments-delete-full', path: `/admin/assessments/round?id=${NEXT}`, height: 4400, cachedClub: true,
      click: ['Edit', 'Delete this round'],
    },
    { name: 'admin-assessments-register-deleted', path: '/admin/assessments/register', height: 1900, cachedClub: true, click: ['Deleted rounds'] },
    {
      name: 'admin-assessments-date', path: `/admin/assessments/milestone?round=${ROUND}`, height: 1900, cachedClub: true,
      click: ['Teams named'],
    },
    { name: 'admin-assessments-summaries', path: `/admin/assessments/summaries?id=${ROUND}`, height: 1800, cachedClub: true, click: ['Jess Okafor'] },
    { name: 'admin-assessments-audit', path: `/admin/assessments/audit?id=${ROUND}`, height: 1900, cachedClub: true },
    { name: 'admin-assessments-audit-selectors', path: `/admin/assessments/audit?id=${ROUND}`, height: 3000, cachedClub: true, click: ['What each selector wrote'] },
    { name: 'admin-assessments-audit-feedback', path: `/admin/assessments/audit?id=${ROUND}`, height: 3000, cachedClub: true, click: ['Feedback shared'] },
    { name: 'admin-assessments-audit-criteria', path: `/admin/assessments/audit?id=${ROUND}`, height: 1900, cachedClub: true, click: ['Criteria'] },
    { name: 'admin-assessments-register', path: '/admin/assessments/register', height: 1900, cachedClub: true, click: ['Things to check'] },
    { name: 'admin-assessments-follow-up', path: `/admin/assessments/round?id=${ROUND}&tab=auditors`, height: 1900, cachedClub: true, click: ['Say how it was followed up'] },
    { name: 'admin-assessments-committee', path: '/admin/assessments/committee', height: 4200, cachedClub: true },
    { name: 'admin-assessments-committee-tablet', path: '/admin/assessments/committee', width: 1180, height: 820, cachedClub: true },
    { name: 'admin-assessments-committee-pdf', path: '/admin/assessments/committee', height: 1200, cachedClub: true, download: 'Export PDF' },
    { name: 'admin-assessments-audit-pdf', path: `/admin/assessments/audit?id=${ROUND}`, height: 1200, cachedClub: true, download: 'Export PDF' },
  ],
  athlete: process.env.RELEASE === '1' ? [
    { name: 'selection-release', path: '/selection', height: 2000, cachedClub: true },
    { name: 'selection-assessment', path: `/selection-assessment?round=${ROUND}&athlete=${uuid(201)}`, height: 2400, cachedClub: true },
  ] : process.env.FEEDBACK === '1' ? [
    { name: 'selection-feedback-home-full', path: '/', height: 2600, cachedClub: true, fullPage: true },
    { name: 'selection-feedback', path: '/selection', height: 3000, cachedClub: true },
  ] : [
    { name: 'selection-athlete-home-full', path: '/', height: 2600, cachedClub: true, fullPage: true },
    { name: 'selection-athlete', path: '/selection', height: 3000, cachedClub: true },
  ],
  guardian: [
    { name: 'selection-guardian-home-full', path: '/', height: 2600, cachedClub: true, fullPage: true },
    { name: 'selection-guardian', path: '/selection', height: 3000, cachedClub: true },
  ],
  // MODE=tablet (29 December 2026): a club tablet in selector mode, with no sign-in; TABLET=setup for the PIN.
  tablet: process.env.TABLET === 'setup' ? [
    { name: 'selector-mode-pin', path: '/selector-mode', height: 700, cachedClub: true, signedOut: true, storage: tabletState('setup') },
  ] : [
    { name: 'selector-mode-home', path: '/selector-mode', height: 700, cachedClub: true, signedOut: true, storage: tabletState('open'), then: { fill: [['PIN', '4821']], click: ['Open'] } },
    { name: 'selector-mode-sign', path: `/assessments/summary?round=${ROUND}&athlete=${uuid(201)}`, height: 700, cachedClub: true, signedOut: true, storage: tabletState('open'), then: { fill: [['PIN', '4821']], click: ['Open'] }, last: { click: ['Next', 'Training partner', 'Next', 'Next', 'Sign my summary'] } },
  ],
  // MODE=selector (28 December 2026): saying whether they agree with a proposed team.
  selector: [
    { name: 'assessments-agree', path: `/assessments/agree?round=${ROUND}`, height: 1600, cachedClub: true, click: ['Don’t agree'], then: { fill: [['For example, the trial and the round before showed different things', 'I had Zoe in the final team ahead of Ella after both trial games.']] } },
    { name: 'assessments-agree-tablet', path: `/assessments/agree?round=${ROUND}`, width: 1180, height: 820, cachedClub: true },
  ],
  auditor: [
    { name: 'audits-compare', path: `/audits/athlete?round=${ROUND}&athlete=${uuid(202)}`, height: 1800, cachedClub: true },
    { name: 'audits-compare-tablet', path: `/audits/athlete?round=${ROUND}&athlete=${uuid(202)}`, width: 1180, height: 820, cachedClub: true },
    { name: 'audits-teams', path: `/audits/round?id=${ROUND}`, height: 1800, cachedClub: true, click: ['Squad and teams'] },
    { name: 'audits-round', path: `/audits/round?id=${ROUND}`, height: 1600, cachedClub: true },
    { name: 'audits-summaries', path: `/audits/athlete?round=${ROUND}&athlete=${uuid(202)}`, height: 2200, cachedClub: true, click: ['Summaries (2)'] },
    { name: 'audits-sign-off', path: `/audits/round?id=${ROUND}&tab=sign`, height: 1600, cachedClub: true, then: { click: [['No', 0], ['Yes', 1]] }, last: { fill: { 'For example, two athletes had nothing written about them': 'One athlete was told to keep doing what they are doing, but every selector signed that they need to work on their passing.' } } },
    { name: 'audits-signed', path: `/audits/round?id=${ROUND}&tab=sign`, height: 1600, cachedClub: true },
    { name: 'audits-report', path: `/audits/round?id=${ROUND}`, height: 1800, cachedClub: true, click: ['Report', 'Things to check'] },
    { name: 'audits-summaries-tablet', path: `/audits/athlete?round=${ROUND}&athlete=${uuid(202)}`, width: 1180, height: 820, cachedClub: true, click: ['Summaries (2)'] },
    { name: 'audits-shared', path: `/audits/athlete?round=${ROUND}&athlete=${uuid(202)}`, height: 2200, cachedClub: true, click: ['Shared with athlete'] },
  ],
  settings: [{ name: 'club-settings-assessments', path: '/admin/club/features', height: 700, cachedClub: true, fill: { 'For example, goals': 'selection' }, click: ['Selections'] }],
}[mode].filter((s) => !process.env.ONLY || process.env.ONLY.split(",").includes(s.name));
