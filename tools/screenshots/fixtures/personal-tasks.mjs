// Personal tasks on the home to-do list. MODE=home|new|edit|list|clear.
// home: an athlete's to-do list with club items then their own tasks.
// new: adding a task. edit: changing one. list: Your tasks with Done.
// clear: nothing to do, with Add a task.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'home';
const me = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: null, status: 'approved',
  id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete',
};
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const memberships = [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }];

const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
const day = (days) => ago(-days).slice(0, 10);
const task = (n, title, due, doneDaysAgo = null) => ({
  id: uuid(900 + n), title, due_on: due, done_at: doneDaysAgo === null ? null : ago(doneDaysAgo), created_at: ago(10 - n),
});
const open = mode === 'clear' ? [] : [
  task(1, 'Wash my training kit', day(0)),
  task(2, 'Book a physio follow-up', day(3)),
  task(3, 'Buy new grip socks', null),
];
const done = [
  task(4, 'Return the club bib', day(-2), 1),
  task(5, 'Send fundraiser money', null, 3),
];

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [me, me, me] : me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return [squad];
  if (table === 'calendars') return [];
  if (table === 'personal_tasks') {
    // One task, for its edit screen.
    if (params.get('id')) return [...open, ...done].filter((t) => params.get('id') === `eq.${t.id}`);
    return params.get('done_at') === 'is.null' ? open : done;
  }
  if (table === 'check_ins') return mode === 'clear' ? { id: uuid(5), athlete_id: me.id, day: day(0), sleep: 4, soreness: 4, stress: 4, mood: 4, note: null } : null;
  return undefined;
}

export const shots = {
  home: [{ name: 'todo-personal', path: '/', height: 1000 }],
  clear: [{ name: 'todo-personal-clear', path: '/', height: 844 }],
  new: [{ name: 'task-new', path: '/tasks/new', height: 844, fill: { 'For example, wash my training kit': 'Pack my bag for Saturday' }, click: ['No due date', String(new Date(Date.now() + 2 * 86400000).getDate())] }],
  edit: [{ name: 'task-edit', path: `/tasks/${uuid(902)}`, height: 844 }],
  list: [{ name: 'tasks-list', path: '/tasks', height: 1000 }],
}[mode];
