// Administration > Games: the games recorded in FirstPass Vantage. Admin signed in.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null, status: 'approved' };
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' };
const squad = { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
export const user = { id: admin.id, email: admin.email };

const at = (days, hour, minute = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, minute, 0, 0); return d.toISOString(); };
const game = (n, team, them, round, days, hour, extra = {}) => ({
  id: uuid(900 + n), team_name: team, us: `Thunder ${team}`, them, round_name: round, status: 'final',
  created_at: at(days, hour, 50), finished_at: at(days, hour + 1, 55), recorder_name: 'Sam Lee', events: 180 + n * 17, from_fixture: true, ...extra,
});
const games = [
  game(1, '17 & Under A', 'Swan Districts', 'Round 6', 0, 9, { status: 'live', finished_at: null, events: 96 }),
  game(2, 'Open A', 'Hawks', 'Round 6', -1, 13, { recorder_name: 'Dana Wu' }),
  game(5, '17 & Under B', 'Fremantle', 'Round 5', -7, 11, { status: 'setup', finished_at: null, events: 0 }),
  game(3, '17 & Under A', 'Kalamunda', 'Round 5', -7, 9),
  game(6, 'Open A', 'Joondalup', 'Round 5', -8, 13, { recorder_name: 'Dana Wu' }),
  game(4, 'Open A', 'Rockingham', null, -9, 18, { from_fixture: false, recorder_name: 'Dana Wu', events: 143 }),
];

export function handle({ method, path }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return method === 'HEAD' ? [{}, {}] : admin;
  if (table === 'team_members') return [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }];
  if (table === 'teams') return [squad];
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return method === 'HEAD' ? [{}] : [];
  if (table === 'rpc/admin_games') return games;
  return undefined;
}

export const shots = [
  { name: 'admin-games', path: '/admin/games', height: 700 },
  { name: 'administration', path: '/administration', height: 1400 },
];
