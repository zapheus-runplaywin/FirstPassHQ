// Rehab exercises on an injury (INJ-20 to INJ-24). MODE=athlete shoots Today's
// to-do and the daily list; MODE=physio the exercises on the injury, setting
// one, and the injury's page with its card. Crop to 1400 px tall.
import { thunderProfile } from './thunder-club.mjs';

const MODE = process.env.MODE ?? 'athlete';
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: null, status: 'approved', extra_roles: [],
};
const athlete = { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete' };
const physio = { ...base, id: uuid(14), email: 'finley@example.com', full_name: 'Finley Grant', role: 'physio', wwcc_number: 'WWC0014', wwcc_expires_on: '2029-01-01', verified_at: '2026-01-01T00:00:00Z' };
const me = MODE === 'physio' ? physio : athlete;
export const user = { id: me.id, email: me.email };
export const clubProfile = { ...thunderProfile, features: { rehabExercises: true } };

const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const day = (back) => new Date(Date.now() - back * 86400000).toISOString().slice(0, 10);
const iso = (d) => ((new Date(d).getUTCDay() + 6) % 7) + 1;
const week = [1, 2, 3, 4, 5, 6, 7];
const exercise = (n, name, how, days, missed = []) => ({
  id: uuid(970 + n), name, how, days, starts_on: day(9), stopped_on: null, stopped_by_name: null, stop_reason: null,
  replaced: false, added_by_name: 'Finley Grant',
  recent: [9, 8, 7, 6, 5, 4, 3, 2, 1]
    .filter((back) => days.includes(iso(day(back))))
    .map((back) => ({ day: day(back), done: !missed.includes(back), by: null })),
});
const LIST = [
  exercise(1, 'Calf raises', '3 sets of 10, slow on the way down', week, [4, 7]),
  exercise(2, 'Single-leg balance', '4 lots of 30 seconds each side', week, [4]),
  exercise(3, 'Band ankle push', '2 sets of 15', [1, 3, 5, 6], []),
];
const rehab = {
  injury_id: uuid(300), athlete_id: athlete.id, athlete_name: athlete.full_name,
  side: MODE === 'physio' ? 'club' : 'family', open: true, can_start: true,
  plans: [{ source: 'club', review_on: day(-9), set_by_name: 'Finley Grant', due: 9, done: 7, exercises: LIST }],
};
const tick = (e, done) => ({ id: e.id, injury_id: uuid(300), name: e.name, how: e.how, source: 'club', done });
const injury = {
  id: uuid(300), athlete_id: athlete.id, athlete_name: athlete.full_name, body_area: 'Left calf', description: 'Pulled it in a sprint',
  injured_on: day(12), restrictions: 'No jumping or sprinting', expected_return: day(-16), status: 'injured',
  coach_endorsed_by: null, cleared_at: null, created_at: `${day(12)}T08:00:00Z`, last_update_at: null,
  can_report: MODE !== 'physio', can_update: true, waiting_for_me: false, concussion: false, earliest_clearance: null,
  needs_physio: false, logged_by_role: null, seen_physio: true, seen_club_physio: true, seen_physio_name: null, seen_physio_practice: null,
  physio_acknowledged_by_name: 'Finley Grant', physio_acknowledged_at: `${day(10)}T09:00:00Z`, can_acknowledge: false, has_physio: true,
};
const update = (n, kind, by, role, notes, back) => ({
  id: uuid(310 + n), author_name: by, author_role: role, kind, notes, restrictions: null, expected_return: null, concussion: null,
  doctor_clearance: false, automatic: false, document_path: null, document_name: null, document_removed_at: null, created_at: `${day(back)}T09:30:00Z`,
});

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'rpc/injury_rehab') return rehab;
  if (table === 'rpc/rehab_home') {
    return {
      people: MODE === 'physio' ? [] : [{
        athlete_id: athlete.id, athlete_name: athlete.full_name, acts: true, today_on: day(0),
        today: [tick(LIST[0], true), tick(LIST[1], false), tick(LIST[2], false)],
        yesterday: [tick(LIST[0], true), tick(LIST[1], true)], week_due: 7, week_done: 4,
      }],
      reviews: [],
    };
  }
  if (table === 'rpc/visible_injuries') return [injury];
  if (table === 'injury_updates') {
    return [
      update(2, 'rehab_set', 'Finley Grant', 'physio', 'Rehab exercises are set.', 9),
      update(1, 'reported', athlete.full_name, null, 'Pulled it in a sprint', 12),
    ];
  }
  if (table === 'profiles') return params.get('status') ? [me, me, me] : me;
  if (table === 'team_members') return [{ team_role: me.role, coach_title: null, selection: null, team: squad }];
  if (table === 'teams') return [squad];
  if (table === 'calendars' || table === 'personal_tasks') return [];
  if (table === 'check_ins') return null;
  return undefined;
}

export const shots = MODE === 'physio'
  ? [
      {
        name: 'rehab-set', path: `/injuries/rehab-exercise?id=${uuid(300)}`, height: 844,
        fill: { 'For example, Calf raises': 'Calf raises', 'For example, 3 sets of 10, slow': '3 sets of 10, slow' },
        click: ['Some days', 'Mon', 'Wed', 'Fri'],
      },
      { name: 'rehab-injury', path: `/injuries/${uuid(300)}`, height: 844 },
      { name: 'rehab-plan', path: `/injuries/rehab?id=${uuid(300)}`, height: 844 },
    ]
  : [
      { name: 'rehab-today', path: `/rehab/${athlete.id}`, height: 844 },
      { name: 'rehab-todo', path: '/', height: 844 },
    ];
