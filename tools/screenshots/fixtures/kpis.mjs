// Season KPIs and OKRs. MODE=coach|athlete|review|add|committee|admin|report|settings|home.
// coach: a head coach's Season KPIs list (own, assistants and athletes).
// athlete: an athlete's own sheet with an OKR and a KPI. review: the athlete's review to confirm.
// add: a coach adding an OKR. committee: a squad's coaches and manager.
// admin: Season KPI reviews in Administration. report: the Season KPIs report.
// settings: the Season KPIs switch in Club settings. home: an athlete's home card and to-do.
// Season KPIs start off, so this exports a club profile with them on, and every shot sets cachedClub.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'coach';
export const clubProfile = { ...thunderProfile, features: { kpis: true } };

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-09-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null,
};
const people = {
  coach: { ...base, id: uuid(11), email: 'sam@example.com', full_name: 'Sam Rivera', role: 'coach', wwcc_number: 'WWC1', wwcc_expires_on: '2028-01-01' },
  athlete: { ...base, id: uuid(31), email: 'mia@example.com', full_name: 'Mia Chen', role: 'athlete', date_of_birth: '2010-03-14' },
  committee: { ...base, id: uuid(3), email: 'kim@example.com', full_name: 'Kim Walsh', role: 'committee', preferred_name: 'Kim', title: 'Secretary' },
  admin: { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' },
};
const who = { review: 'athlete', home: 'athlete', add: 'coach', report: 'admin', settings: 'admin' }[mode] ?? mode;
const me = people[who];
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null };
const open = { id: uuid(102), name: 'Open Squad', sort_order: 2, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null };
const past = { id: uuid(103), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2025, squad_id: null, selections_completed_at: null };
const memberships = {
  coach: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }],
  athlete: [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }],
}[who] ?? [];

const day = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();

const person = (id, full_name, team, team_role, coach_title, relation, kpi_count, result_count, written = 0, confirmed = 0, archived = false) => ({
  profile_id: uuid(id), full_name, team_id: team.id, team_name: team.name, team_kind: team.kind, season: team.season, archived,
  team_role, coach_title, relation, kpi_count, result_count, review_count: 2, reviews_written: written, reviews_confirmed: confirmed,
});
const peopleList = {
  coach: [
    person(11, 'Sam Rivera', squad, 'coach', 'head_coach', 'self', 2, 0, 1, 1),
    person(12, 'Jess Okafor', squad, 'coach', 'assistant_coach', 'setter', 1, 0, 1, 0),
    person(31, 'Mia Chen', squad, 'athlete', null, 'setter', 2, 0, 1, 0),
    person(32, 'Ava Thompson', squad, 'athlete', null, 'setter', 2, 0, 0, 0),
    person(33, 'Leah Martin', squad, 'athlete', null, 'setter', 1, 0, 1, 1),
    person(34, 'Zoe Patel', squad, 'athlete', null, 'setter', 0, 0),
  ],
  athlete: [
    person(31, 'Mia Chen', squad, 'athlete', null, 'self', 2, 0, 1, 0),
    person(31, 'Mia Chen', past, 'athlete', null, 'self', 3, 3, 2, 2, true),
  ],
  committee: [
    person(11, 'Sam Rivera', squad, 'coach', 'head_coach', 'setter', 2, 0, 1, 1),
    person(12, 'Jess Okafor', squad, 'coach', 'assistant_coach', 'setter', 1, 0, 1, 0),
    person(13, 'Priya Shah', squad, 'manager', null, 'setter', 2, 0, 1, 1),
    person(14, 'Tom Becker', open, 'coach', 'head_coach', 'setter', 3, 0, 0, 0),
    person(15, 'Dana Lowe', open, 'manager', null, 'setter', 0, 0),
  ],
}[who] ?? [];

const measure = (n, title, kind, target, unit, current, extra = {}) => ({
  id: uuid(800 + n), title, kind, target, unit, lower_is_better: false, baseline: null, current_value: current, done: false,
  progress_by_name: current === null ? null : 'Mia Chen', progress_at: current === null ? null : ago(3), ...extra,
});
const athleteSheet = {
  profile_id: uuid(31), full_name: 'Mia Chen', team_id: squad.id, team_name: squad.name, team_kind: 'squad', season: 2026,
  archived: false, team_role: 'athlete', coach_title: null, relation: who === 'athlete' ? 'self' : 'setter',
  can_edit: who !== 'athlete', can_update: true,
  kpis: [
    {
      id: uuid(701), format: 'okr', title: 'Become a reliable goal shooter', detail: 'Ready for the 17 & Under team at the state carnival.',
      result: null, result_note: null, result_by_name: null, result_at: null, set_by_name: 'Sam Rivera', created_at: ago(60),
      measures: [
        measure(1, 'Shooting percentage at training', 'number', 75, '%', 68, { baseline: 55 }),
        measure(2, 'Extra shooting sessions', 'number', 12, 'sessions', 7),
        measure(3, 'Turnovers in the circle a game', 'number', 2, null, 3, { lower_is_better: true, baseline: 5, progress_by_name: 'Sam Rivera' }),
      ],
    },
    {
      id: uuid(702), format: 'kpi', title: 'Finish the Safeguarding in Sport course', detail: null,
      result: null, result_note: null, result_by_name: null, result_at: null, set_by_name: 'Sam Rivera', created_at: ago(55),
      measures: [measure(4, null, 'yes_no', null, null, null, { done: true, progress_by_name: 'Mia Chen', progress_at: ago(20) })],
    },
  ],
  reviews: [
    {
      point_id: uuid(601), name: 'Mid-season review', due_on: day(-2),
      note: 'Great work on shooting: up from 55% to 68%. Keep the extra sessions going and work on holding space in the circle.',
      noted_by_name: 'Sam Rivera', noted_at: ago(1), confirmed_at: null,
      notes: [{ reviewer_id: uuid(11), reviewer_name: 'Sam Rivera', note: 'Great work on shooting: up from 55% to 68%. Keep the extra sessions going and work on holding space in the circle.', noted_at: ago(1), confirmed_at: null }],
      self_review: who === 'athlete' ? null : 'I feel more confident under pressure. Holding is still hard against taller defenders.',
      self_reviewed_at: who === 'athlete' ? null : ago(1),
    },
    { point_id: uuid(602), name: 'End-of-season review', due_on: day(120), note: null, noted_by_name: null, noted_at: null, confirmed_at: null, notes: [], self_review: null, self_reviewed_at: null },
  ],
};

const reviewTodos = {
  athlete: [{ kind: 'confirm', point_id: uuid(601), point_name: 'Mid-season review', due_on: day(-2), team_id: squad.id, team_name: squad.name, profile_id: uuid(31), full_name: 'Mia Chen' }],
  coach: [
    { kind: 'write', point_id: uuid(601), point_name: 'Mid-season review', due_on: day(-2), team_id: squad.id, team_name: squad.name, profile_id: uuid(32), full_name: 'Ava Thompson' },
  ],
}[who] ?? [];

const points = [
  { id: uuid(601), season: 2026, name: 'Mid-season review', due_on: day(-2) },
  { id: uuid(602), season: 2026, name: 'End-of-season review', due_on: day(120) },
];

const m = (title, kind, target, unit, current, extra = {}) => ({ title, kind, target, unit, lower_is_better: false, current_value: current, done: false, ...extra });
const reviews = (written, confirmed) => [
  { name: 'Mid-season review', due_on: day(-2), written, confirmed },
  { name: 'End-of-season review', due_on: day(120), written: false, confirmed: false },
];
const reportRow = (team, pid, full_name, team_role, coach_title, kpi, format, title, measures, set_by, rv) => ({
  team_id: team.id, team_name: team.name, team_kind: team.kind, profile_id: uuid(pid), full_name, team_role, coach_title,
  kpi_id: kpi ? uuid(kpi) : null, format, title, measures, result: null, result_note: null, set_by_name: set_by, reviews: rv,
});
const report = [
  reportRow(squad, 11, 'Sam Rivera', 'coach', 'head_coach', 711, 'kpi', 'Squad attendance', [m(null, 'number', 85, '%', 81)], 'Kim Walsh', reviews(true, true)),
  reportRow(squad, 11, 'Sam Rivera', 'coach', 'head_coach', 712, 'okr', 'Develop the squad’s shooters', [m('Shooters above 70% at training', 'number', 4, 'athletes', 3), m('Run a shooting clinic', 'yes_no', null, null, null, { done: true })], 'Kim Walsh', reviews(true, true)),
  reportRow(squad, 12, 'Jess Okafor', 'coach', 'assistant_coach', 713, 'kpi', 'Run the shooting station every session', [m(null, 'yes_no', null, null, null)], 'Sam Rivera', reviews(true, false)),
  reportRow(squad, 13, 'Priya Shah', 'manager', null, 714, 'kpi', 'Rosters in by Thursday', [m(null, 'number', 0, 'late weeks', 1, { lower_is_better: true })], 'Kim Walsh', reviews(true, true)),
  reportRow(open, 14, 'Tom Becker', 'coach', 'head_coach', 715, 'kpi', 'Finish in the top four', [m(null, 'number', 4, 'place', 3, { lower_is_better: true })], 'Kim Walsh', reviews(false, false)),
  reportRow(open, 15, 'Dana Lowe', 'manager', null, null, null, null, [], null, reviews(false, false)),
];

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [] : me;
  if (table === 'team_members') return memberships;
  if (table === 'team_captains' || table === 'club_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'teams') return params.get('select') === 'season' ? [{ season: 2026 }, { season: 2025 }] : [squad, open];
  if (table === 'calendars' || table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'rpc/admin_safety_todos') return [{ wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0 }];
  if (table === 'rpc/season_kpi_people') return peopleList;
  if (table === 'rpc/kpi_review_todos') return reviewTodos;
  if (table === 'rpc/season_kpi_sheet') return athleteSheet;
  if (table === 'rpc/kpi_review_points') return points;
  if (table === 'rpc/season_kpi_report') return report;
  if (table === 'check_ins') return single ? { id: uuid(5), athlete_id: me.id, day: day(0), sleep: 4, soreness: 4, stress: 4, mood: 4, note: null } : [];
  return undefined;
}

const sheetPath = `/kpis/person?profile=${uuid(31)}&team=${squad.id}`;
export const shots = {
  coach: [{ name: 'kpis-coach', path: '/kpis', height: 1300, cachedClub: true }],
  athlete: [{ name: 'kpis-athlete', path: sheetPath, height: 1600, cachedClub: true }],
  review: [{ name: 'kpis-review', path: sheetPath, height: 3000, cachedClub: true, fullPage: true }],
  add: [{
    name: 'kpis-add', path: `/kpis/edit?profile=${uuid(31)}&team=${squad.id}&name=Mia%20Chen`, height: 1700, cachedClub: true,
    fill: [['For example, squad attendance', 'Become a reliable goal shooter']],
    click: ['OKR: objective and key results'],
    then: { fill: [['For example, shooting percentage', 'Shooting percentage at training'], ['%, sessions, games', '%']] },
  }],
  committee: [{ name: 'kpis-committee', path: '/kpis', height: 1300, cachedClub: true }],
  admin: [{ name: 'admin-kpi-reviews', path: '/admin/kpi-reviews', height: 900, cachedClub: true }],
  report: [{ name: 'report-kpis', path: '/admin/reports/kpis', height: 1500, cachedClub: true }],
  settings: [{ name: 'club-settings-kpis', path: '/admin/club/features', height: 700, cachedClub: true, fill: { 'For example, goals': 'kpis' }, click: ['Season KPIs'] }],
  home: [{ name: 'kpis-home', path: '/', height: 1300, cachedClub: true }],
}[mode];
