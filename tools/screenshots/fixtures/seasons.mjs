// Season rollover, admin. MODE=start: only 2026–27 so far; otherwise 2027–28 just started.
const start = process.env.MODE === 'start';
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const user = { id: uuid(1), email: 'admin@example.com' };
const me = { id: user.id, email: user.email, full_name: 'Matt', playhq_email: null, role: 'admin', status: 'approved', requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null };

const names = ['Mixed Open Squad', 'Open Squad', '20 & Under Squad', '17 & Under Squad', 'Lightning Academy'];
const squads = (season, base) => names.map((name, i) => ({ id: uuid(base + i), name, sort_order: i + 1, kind: 'squad', season, squad_id: null, selections_completed_at: null }));
const teams = [...squads(2027, 300), ...squads(2026, 100),
  { id: uuid(201), name: 'Mixed Open', sort_order: 1, kind: 'team', season: 2026, squad_id: uuid(100), selections_completed_at: null }];

const returning = [
  ['Sam Coach', 'coach', 'Mixed Open Squad'], ['Terry Manager', 'manager', 'Mixed Open Squad'],
  ['Alex Chen', 'athlete', 'Mixed Open Squad'], ['Billie Moore', 'athlete', 'Mixed Open Squad'], ['Casey Nguyen', 'athlete', 'Mixed Open Squad'], ['Dana Rossi', 'athlete', 'Mixed Open Squad'], ['Eli Walker', 'athlete', 'Mixed Open Squad'],
  ['Frankie Singh', 'athlete', 'Open Squad'], ['Georgie Taylor', 'athlete', 'Open Squad'],
  ['Harper Kelly', 'athlete', '20 & Under Squad'],
].map(([full_name, role, last_squad_name], i) => ({ profile_id: uuid(400 + i), full_name, role, last_squad_id: uuid(100), last_squad_name }));

export function handle({ path }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return me;
  if (table === 'team_members') return [];
  if (table === 'teams') return start ? teams.filter((t) => t.season === 2026) : teams;
  if (table === 'calendars') return [];
  if (table === 'rpc/season_list') return start ? [{ season: 2026, archived: false, squad_count: 5, team_count: 1 }] : [
    { season: 2027, archived: false, squad_count: 5, team_count: 0 },
    { season: 2026, archived: false, squad_count: 5, team_count: 1 },
  ];
  if (table === 'rpc/returning_members') return returning;
  return undefined;
}

export const shots = start ? [
  { name: '0-start', path: '/admin/seasons', height: 900, click: ['Start the 2027–28 season'] },
] : [
  { name: '1-seasons', path: '/admin/seasons', height: 1250 },
  { name: '2-archive', path: '/admin/seasons', height: 1450, click: ['Archive 2026–27'] },
  { name: '3-place', path: `/admin/place/${uuid(300)}`, height: 1250, click: ['Pick all'] },
];
