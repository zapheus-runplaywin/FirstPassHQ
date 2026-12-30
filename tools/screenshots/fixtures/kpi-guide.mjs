// The app screens in the season KPIs process guide (tools/videos, pk01), taken by tools/videos/retake-kpi-shots.sh.
// Sample people only. One team, 17 & Under, through one season of KPIs.
// WHO is whose phone it is: jordan (athlete), logan (Jordan's parent), casey (head coach), alex (assistant),
// sam (manager), morgan (committee) or dana (admin).
// STAGE is how far the season has got: start, progress, mid (the review), changed (a new target), confirm or end.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const { WHO = 'casey', STAGE = 'start' } = process.env;
export const clubProfile = { ...thunderProfile, features: { kpis: true } };

const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
const day = (days) => ago(-days).slice(0, 10);
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-04-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: '1985-01-01', wwcc_number: 'WWC0012345E', wwcc_expires_on: '2029-06-30', stood_down_at: null };
const sixteen = new Date(Date.now() - 16.4 * 365.25 * 86400000).toISOString().slice(0, 10);
const who = (n, full_name, role, more = {}) => ({ ...base, id: uuid(n), email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, full_name, role, ...more });
const people = {
  jordan: who(10, 'Jordan Lee', 'athlete', { under_17: true, date_of_birth: sixteen, wwcc_number: null, wwcc_expires_on: null }),
  logan: who(7, 'Logan Lee', 'guardian', { wwcc_number: null, wwcc_expires_on: null }),
  casey: who(2, 'Casey Morris', 'coach'), alex: who(4, 'Alex Kim', 'coach'), sam: who(5, 'Sam Rivera', 'manager'),
  morgan: who(3, 'Morgan Hale', 'committee'), dana: who(1, 'Dana Price', 'admin'),
};
const me = people[WHO];
export const user = { id: me.id, email: me.email };

const team = { id: uuid(104), name: '17 & Under', sort_order: 4, kind: 'team', season: 2026, squad_id: null, selections_completed_at: null };
const other = { id: uuid(105), name: '20 & Under', sort_order: 3, kind: 'team', season: 2026, squad_id: null, selections_completed_at: null };
const inTeam = { jordan: ['athlete', null], casey: ['coach', 'head_coach'], alex: ['coach', 'assistant_coach'], sam: ['manager', null] };
const memberships = inTeam[WHO] ? [{ team_role: inTeam[WHO][0], coach_title: inTeam[WHO][1], selection: null, team }] : [];

// ---- The plans, and where each is up to at this point in the season ----
const at = (start, progress, mid, end) => ({ start, progress, mid, changed: mid, confirm: mid, end })[STAGE];
const measure = (n, title, target, unit, current, by, extra = {}) => ({
  id: uuid(800 + n), title, kind: target === null ? 'yes_no' : 'number', target, unit, lower_is_better: false, baseline: null,
  current_value: current, done: false, progress_by_name: current === null ? null : by, progress_at: current === null ? null : ago(3), ...extra,
});
const tick = (done, by) => (done ? { done: true, progress_by_name: by, progress_at: ago(4) } : {});
const plan = (n, format, title, detail, set_by_name, measures) => ({
  id: uuid(n), format, title, detail, result: null, result_note: null, result_by_name: null, result_at: null, set_by_name, created_at: ago(70), measures,
});
const newTarget = ['changed', 'confirm', 'end'].includes(STAGE);
const PLANS = {
  jordan: [plan(701, 'okr', 'Back myself to feed the circle', 'You see the pass early. Now trust it.', 'Casey Morris', [
    measure(1, 'Good feeds out of 20 at training', newTarget ? 14 : 16, null, at(null, 11, 12, 13), 'Casey Morris', { baseline: 11 }),
    measure(2, 'Extra passing sessions', 10, 'sessions', at(null, 3, 6, 12), 'Jordan Lee'),
    measure(3, 'Lead a team warm-up', null, null, null, null, tick(at(false, false, true, true), 'Jordan Lee')),
  ])],
  alex: [plan(702, 'okr', 'Run a full session on my own', null, 'Casey Morris', [
    measure(4, 'Sessions led', 6, 'sessions', at(null, 1, 3, 7), 'Alex Kim'),
    measure(5, 'Ask two athletes what worked', null, null, null, null, tick(at(false, false, false, true), 'Alex Kim')),
  ])],
  casey: [plan(703, 'kpi', 'One-to-one talks with athletes', 'So every athlete is known, not only the loud ones.', 'Morgan Hale', [
    measure(6, null, 20, 'talks', at(null, 6, 10, 18), 'Casey Morris'),
  ])],
  sam: [plan(704, 'okr', 'Make game day calmer for everyone', null, 'Morgan Hale', [
    measure(7, 'Late changes to the plan', 2, 'a month', at(null, 5, 4, 3), 'Sam Rivera', { baseline: 6, lower_is_better: true }),
    measure(8, 'Teach a parent to run the scorebench', null, null, null, null, tick(at(false, false, false, true), 'Sam Rivera')),
  ])],
};
const NOTE = 'Your feeds went from 11 to 12. Your timing has changed much more than that. Next, throw it on the first look. We agreed 14 is a better target than 16.';
const review = (n, name, due, more = {}) => ({ point_id: uuid(n), name, due_on: day(due), note: null, noted_by_name: null, noted_at: null, confirmed_at: null, notes: [], self_review: null, self_reviewed_at: null, ...more });
const dueIn = at(60, 45, 5, -100), endIn = at(180, 160, 120, 3);
function reviewsFor(key) {
  if (key !== 'jordan') return [review(601, 'Mid-season review', dueIn), review(602, 'End-of-season review', endIn)];
  const wrote = ['confirm', 'end'].includes(STAGE);
  const note = { reviewer_id: uuid(2), reviewer_name: 'Casey Morris', note: NOTE, noted_at: ago(1), confirmed_at: STAGE === 'end' ? ago(1) : null };
  const said = STAGE === 'mid' && WHO === 'jordan' ? null : ['mid', 'changed', 'confirm', 'end'].includes(STAGE) ? 'I still hold the ball when it’s crowded. I like the extra sessions.' : null;
  return [
    review(601, 'Mid-season review', dueIn, {
      ...(wrote ? { notes: [note], ...(WHO === 'casey' ? { note: NOTE, noted_by_name: 'Casey Morris', noted_at: ago(1), confirmed_at: note.confirmed_at } : {}) } : {}),
      self_review: said, self_reviewed_at: said ? ago(2) : null,
    }),
    review(602, 'End-of-season review', endIn),
  ];
}
const byId = Object.fromEntries(Object.entries(people).map(([key, p]) => [p.id, key]));
function sheet(id) {
  const key = byId[id];
  if (!PLANS[key]) return null;
  const relation = key === WHO ? 'self' : WHO === 'logan' ? 'guardian' : 'setter';
  // On its first day in the app, before anyone has set anything.
  const kpis = process.env.EMPTY ? [] : PLANS[key];
  return {
    profile_id: id, full_name: people[key].full_name, team_id: team.id, team_name: team.name, team_kind: 'team', season: 2026, archived: false,
    team_role: inTeam[key][0], coach_title: inTeam[key][1], relation, can_edit: relation === 'setter', can_update: relation !== 'guardian', kpis, reviews: reviewsFor(key),
  };
}

// ---- The lists ----
const row = (id, full_name, team_role, coach_title, relation, kpi_count, group = team) => ({
  profile_id: uuid(id), full_name, team_id: group.id, team_name: group.name, team_kind: 'team', season: 2026, archived: false,
  team_role, coach_title, relation, kpi_count, result_count: 0, review_count: 2, reviews_written: 0, reviews_confirmed: 0,
});
const ATHLETES = ['Jordan Lee', 'Ava Thompson', 'Chloe Reid', 'Ella Brown', 'Grace Park', 'Holly Shaw', 'Leah Martin', 'Mia Chen', 'Priya Nair', 'Zoe Patel'];
const lists = {
  jordan: [row(10, 'Jordan Lee', 'athlete', null, 'self', 1)],
  logan: [row(10, 'Jordan Lee', 'athlete', null, 'guardian', 1)],
  casey: [
    row(2, 'Casey Morris', 'coach', 'head_coach', 'self', 1), row(4, 'Alex Kim', 'coach', 'assistant_coach', 'setter', STAGE === 'start' ? 0 : 1),
    ...ATHLETES.map((name, i) => row(name === 'Jordan Lee' ? 10 : 40 + i, name, 'athlete', null, 'setter', STAGE === 'start' ? 0 : 1)),
  ],
  morgan: [
    row(2, 'Casey Morris', 'coach', 'head_coach', 'setter', STAGE === 'start' ? 0 : 1), row(4, 'Alex Kim', 'coach', 'assistant_coach', 'setter', 1), row(5, 'Sam Rivera', 'manager', null, 'setter', STAGE === 'start' ? 0 : 1),
    row(20, 'Taylor Boyd', 'coach', 'head_coach', 'setter', 1, other), row(21, 'Harper Quinn', 'coach', 'assistant_coach', 'setter', 0, other),
  ],
}[WHO] ?? [];
const todo = (kind, id, full_name) => ({ kind, point_id: uuid(601), point_name: 'Mid-season review', due_on: day(dueIn), team_id: team.id, team_name: team.name, profile_id: uuid(id), full_name });
const todos = {
  casey: STAGE === 'mid' ? [todo('write', 4, 'Alex Kim'), ...ATHLETES.map((name, i) => todo('write', name === 'Jordan Lee' ? 10 : 40 + i, name))] : [],
  jordan: STAGE === 'confirm' ? [todo('confirm', 10, 'Jordan Lee')] : [],
}[WHO] ?? [];

// ---- The admin's report, at the end of the season ----
const done = [{ name: 'Mid-season review', due_on: day(-100), written: true, confirmed: true }, { name: 'End-of-season review', due_on: day(-3), written: true, confirmed: true }];
const none = done.map((r, i) => ({ ...r, due_on: day(i ? 5 : -100), written: false, confirmed: false }));
const line = (group, id, full_name, team_role, coach_title, k, result, result_note) => ({
  team_id: group.id, team_name: group.name, team_kind: 'team', profile_id: uuid(id), full_name, team_role, coach_title, left_at: null,
  kpi_id: k?.id ?? null, format: k?.format ?? null, title: k?.title ?? null, measures: k?.measures ?? [], result: result ?? null, result_note: result_note ?? null, set_by_name: k?.set_by_name ?? null, reviews: k ? done : none,
});
const report = [
  line(other, 20, 'Taylor Boyd', 'coach', 'head_coach', plan(705, 'kpi', 'Give every athlete a turn at two positions', null, 'Morgan Hale', [measure(9, null, 11, 'athletes', 11, 'Taylor Boyd')]), 'met'),
  line(other, 21, 'Harper Quinn', 'coach', 'assistant_coach', null),
  line(team, 2, 'Casey Morris', 'coach', 'head_coach', PLANS.casey[0], 'partly_met'),
  line(team, 4, 'Alex Kim', 'coach', 'assistant_coach', PLANS.alex[0], 'met'),
  line(team, 5, 'Sam Rivera', 'manager', null, PLANS.sam[0], 'partly_met'),
];

export function handle({ path, params, body, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [] : me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return params.get('select') === 'season' ? [{ season: 2026 }] : [other, team];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'rpc/admin_safety_todos') return [{ wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0 }];
  if (table === 'rpc/season_kpi_people') return lists;
  if (table === 'rpc/kpi_review_todos') return todos;
  if (table === 'rpc/season_kpi_sheet') return sheet(body.p_profile_id);
  if (table === 'rpc/kpi_review_points') return [];
  if (table === 'rpc/season_kpi_report') return report;
  if (table === 'check_ins') return single ? { id: uuid(5), athlete_id: me.id, day: day(0), sleep: 4, soreness: 4, stress: 4, mood: 4, note: null } : [];
  return undefined;
}

const plansOf = (key) => `/kpis/person?profile=${people[key].id}&team=${team.id}`;
const editing = (key, kpi) => `/kpis/edit?profile=${people[key].id}&team=${team.id}&name=${encodeURIComponent(people[key].full_name)}${kpi ? `&kpi=${uuid(kpi)}` : ''}`;
const phone = (name, path, height, more = {}) => ({ name, path, height, cachedClub: true, ...more });
export const shots = [
  phone('kpi-feature', '/admin/club/features', 844, { fill: { 'For example, goals': 'kpis' }, click: ['Season KPIs'] }),
  phone('kpi-dates', '/admin/kpi-reviews', 900, { click: ['Add a review date'], then: { fill: [['For example, Mid-season review', 'Mid-season review']] } }),
  phone('kpi-list-casey', '/kpis', 1300),
  phone('kpi-jordan-empty', plansOf('jordan'), 844),
  phone('kpi-add', editing('jordan'), 2300, {
    click: ['OKR: objective and key results', 'Add a key result', 'Add a key result'],
    then: {
      fill: [
        ['For example, lead the defensive end', 'Back myself to feed the circle'], ['How it’s measured, or why it matters', 'You see the pass early. Now trust it.'],
        ['For example, shooting percentage', 'Good feeds out of 20 at training'], ['Target', '16'], ['Starting point (optional)', '11'],
        ['For example, shooting percentage', 'Extra passing sessions', 1], ['Target', '10', 1], ['%, sessions, games', 'sessions', 1],
        ['For example, shooting percentage', 'Lead a team warm-up', 2],
      ],
      click: [['Done or not done', 2]],
    },
  }),
  phone('kpi-alex', plansOf('alex'), 1500),
  phone('kpi-list-morgan', '/kpis', 844),
  phone('kpi-casey', plansOf('casey'), 1200),
  phone('kpi-sam-edit', editing('sam', 704), 1700),
  phone('kpi-list-jordan', '/kpis', 844),
  phone('kpi-progress', plansOf('jordan'), 1500, { fill: [['Where it’s up to (sessions)', '4']] }),
  phone('kpi-own-view', plansOf('jordan'), 1700, { fill: [['How do you think the season is going?', 'I still hold the ball when it’s crowded. I like the extra sessions.']] }),
  phone('kpi-todo-casey', '/', 844),
  phone('kpi-review', plansOf('jordan'), 2300, { fill: [['How the season is going, and what comes next', 'Your feeds went from 11 to 12. Your timing has changed much more than that. Next, throw it on the first look.']] }),
  phone('kpi-target', editing('jordan', 701), 1700, { fill: [['Target', '14']] }),
  phone('kpi-todo-jordan', '/', 844),
  phone('kpi-confirm', plansOf('jordan'), 1900),
  phone('kpi-list-logan', '/kpis', 844),
  phone('kpi-logan', plansOf('jordan'), 1500),
  phone('kpi-result', plansOf('jordan'), 1900, { click: ['Partly met'], then: { fill: [['Note on the result (optional)', 'You throw that pass in games now. At the start of the season you wouldn’t have.']] } }),
  phone('kpi-result-alex', plansOf('alex'), 1500, { click: ['Met'] }),
  phone('kpi-result-casey', plansOf('casey'), 1200, { click: ['Partly met'] }),
  phone('kpi-result-sam', plansOf('sam'), 1500, { click: ['Partly met'] }),
  { name: 'kpi-report-tablet', path: '/admin/reports/kpis', width: 860, height: 1500, cachedClub: true },
];
