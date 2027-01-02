// Daily streaks (TODO-8 to TODO-10) on a member's own tasks. Shoots Today with
// two daily actions, adding one on some days, one's own page, and Your tasks
// with a rest day, a paused one, one done and one marked Won't do. Crop streak-today and
// streak-tasks to 1400 px tall.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const me = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: null, status: 'approved', extra_roles: [],
  id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete',
};
export const user = { id: me.id, email: me.email };

export const clubProfile = { ...thunderProfile, features: { dailyStreaks: true } };

const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const day = new Date().toISOString().slice(0, 10);
const action = (n, title, days, streak, best, extra = {}) => ({
  id: uuid(950 + n), title, days, due_today: true, done_today: false, paused: false, streak, best, ...extra,
});
const week = [1, 2, 3, 4, 5, 6, 7];
const actions = [
  action(1, 'Stretch for 10 minutes', week, 6, 14),
  action(2, 'Practise 20 goals', [1, 3, 5, 6], 3, 3),
  action(6, 'Foam roll', week, 4, 4, { due_today: false, skipped_today: true }),
  action(3, 'Gym session', [1, 3, 5], 8, 8, { due_today: false }),
  action(4, 'Morning run', week, 5, 11, { due_today: false, paused: true }),
  action(5, 'Drink 2 litres of water', week, 2, 9, { done_today: true }),
];

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'rpc/my_daily_actions') return actions;
  if (table === 'rpc/skip_daily_action') return null;
  if (table === 'profiles') return params.get('status') ? [me, me, me] : me;
  if (table === 'team_members') return [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }];
  if (table === 'teams') return [squad];
  if (table === 'calendars') return [];
  if (table === 'personal_tasks') {
    return params.get('done_at') === 'is.null'
      ? [{ id: uuid(901), title: 'Wash my training kit', due_on: day, done_at: null, created_at: `${day}T00:00:00Z` }]
      : [];
  }
  if (table === 'check_ins') return null;
  return undefined;
}

export const shots = [
  { name: 'streak-today', path: '/', height: 844 },
  { name: 'streak-wont-do', path: '/', height: 844, click: ['Won’t do'] },
  { name: 'streak-new', path: '/tasks/new', height: 844, fill: { 'For example, wash my training kit': 'Gym session' }, click: ['Some days', 'Mon', 'Wed', 'Fri'] },
  { name: 'streak-edit', path: `/tasks/daily/${uuid(951)}`, height: 844 },
  { name: 'streak-tasks', path: '/tasks', height: 844 },
];
