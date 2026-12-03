// Red and amber warnings on the home to-do list. MODE=athlete|list.
// athlete: an overdue task at the top (red), tasks due within 3 days (amber),
// then the daily check-in and tasks due later or with no date.
// list: Your tasks with the same warnings.
// For the admin's Working With Children Check warnings use
// committee-wwcc.mjs MODE=todos. Sample people only. Dates are relative to today.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
const me = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: null,
  id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete',
};
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const memberships = [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }];

const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
const pad = (n) => String(n).padStart(2, '0');
const day = (days) => {
  const d = new Date(Date.now() + days * 86400000);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const task = (n, title, due, doneDaysAgo = null) => ({
  id: uuid(900 + n), title, due_on: due, done_at: doneDaysAgo === null ? null : ago(doneDaysAgo), created_at: ago(10 - n),
});
const open = [
  task(1, 'Buy new grip socks', null),
  task(2, 'Book a physio follow-up', day(2)),
  task(3, 'Pay the carnival fee', day(-2)),
  task(4, 'Wash my training kit', day(0)),
  task(5, 'Pack for the State carnival', day(9)),
];
const done = [task(6, 'Return the club bib', day(-3), 1)];

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [me, me, me] : me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return [squad];
  if (table === 'calendars') return [];
  if (table === 'personal_tasks') {
    if (params.get('id')) return [...open, ...done].filter((t) => params.get('id') === `eq.${t.id}`);
    return params.get('done_at') === 'is.null' ? open : done;
  }
  if (table === 'check_ins') return null;
  return undefined;
}

export const shots = {
  athlete: [{ name: 'todo-alerts', path: '/', height: 1100 }],
  list: [{ name: 'tasks-list', path: '/tasks', height: 1000 }],
}[mode];
