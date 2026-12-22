// Training load flags (club setting "Training load flags" on).
// MODE=coach|athlete|parent|officer|admin. Sample people only; dates are relative to today.
//   coach   - Training load (athletes worth a chat), then one athlete 18 or over with flags,
//             the numbers and the fitness, fatigue and form chart (tall; crop it)
//   athlete - an athlete's own "A big week" card under their sessions (tall; crop it)
//   parent  - a parent's card after a coach checked in with their child
//   officer - the Child Safety Officer's Training load patterns
//   admin   - Club settings scrolled to the Training load flags choices (tall; crop it)
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'coach';

// Other fixtures answer the screens around these; they read MODE when imported.
const borrowed = { coach: ['check-ins', 'coach'], athlete: ['check-ins', 'sessions'], parent: ['check-ins', 'coach'], officer: ['concerns', 'wellbeing'], admin: ['club-settings', 'thunder'] }[mode];
const saved = process.env.MODE;
process.env.MODE = borrowed[1];
const base = await import(`./${borrowed[0]}.mjs`);
process.env.MODE = saved;

export const clubProfile = { ...thunderProfile, features: { trainingLoad: true } };

const person = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: '1980-01-01', wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, stood_down_at: null };
const parent = { ...person, id: uuid(4), email: 'jo@example.com', full_name: 'Jo Nguyen', role: 'guardian' };
export const user = mode === 'parent' ? { id: parent.id, email: parent.email } : base.user;

const pad = (n) => String(n).padStart(2, '0');
const day = (ago) => { const t = new Date(); t.setDate(t.getDate() - ago); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; };

// 18 weeks of sessions: steady weeks of training, a game and gym, then a big last week.
const sessions = [];
for (let week = 17; week >= 1; week--) {
  const start = week * 7;
  sessions.push([start + 5, 'training', 75, 5], [start + 3, 'training', 75, 6], [start + 1, 'game', 60, 7]);
  if (week % 2 === 0) sessions.push([start + 2, 'gym', 40, 4]);
}
sessions.push([6, 'training', 90, 7], [5, 'other', 90, 6], [4, 'training', 90, 7], [3, 'gym', 45, 5], [2, 'game', 60, 8], [1, 'other', 90, 7], [0, 'training', 90, 8]);
const sessionLogs = sessions.sort((a, b) => a[0] - b[0]).map(([ago, kind, minutes, rpe], i) => ({
  id: uuid(800 + i), athlete_id: uuid(10), day: day(ago), kind, minutes, rpe, updated_at: new Date().toISOString(),
}));

const coachRows = [
  { athlete_id: uuid(10), athlete_name: 'Alex Nguyen', flags: ['ratio', 'wellbeing'], ratio: 1.62, minutes_7d: 555, sessions_7d: 7, reviewed_on: null, reviewer_name: null },
  { athlete_id: uuid(11), athlete_name: 'Mia Chen', flags: ['hours'], ratio: 1.12, minutes_7d: 1020, sessions_7d: 9, reviewed_on: null, reviewer_name: null },
  { athlete_id: uuid(12), athlete_name: 'Tom Becker', flags: ['injury'], ratio: 0.94, minutes_7d: 150, sessions_7d: 2, reviewed_on: null, reviewer_name: null },
  { athlete_id: uuid(13), athlete_name: 'Lena Ortiz', flags: ['ratio'], ratio: 1.55, minutes_7d: 420, sessions_7d: 5, reviewed_on: day(2), reviewer_name: 'Cam Roberts' },
];

const athleteLoad = {
  coach: { flags: ['ratio', 'wellbeing'], ratio: 1.62, weeks_before: 3, reviewed_on: null, reviewer_name: null, reviewed_flags: null, review_note: null, adult: true },
  athlete: { flags: ['ratio'], ratio: 1.62, weeks_before: 3, reviewed_on: null, reviewer_name: null, reviewed_flags: null, review_note: null, adult: false },
  parent: { flags: null, ratio: null, weeks_before: null, reviewed_on: day(1), reviewer_name: 'Cam Roberts', reviewed_flags: ['hours'], review_note: null, adult: false },
}[mode];

const patterns = [
  { athlete_id: uuid(701), athlete_name: 'Riley Morgan', pattern: 'hours_2_weeks', since: day(7) },
  { athlete_id: uuid(701), athlete_name: 'Riley Morgan', pattern: 'with_wellbeing', since: day(0) },
  { athlete_id: uuid(704), athlete_name: 'Sam Patel', pattern: 'not_followed_up', since: day(7) },
];

export function handle(req) {
  const table = req.path.replace('/rest/v1/', '');
  if (table === 'rpc/coach_load_flags') return coachRows;
  if (table === 'rpc/coach_load_flag_count') return 3;
  if (table === 'rpc/athlete_load') return req.single ? athleteLoad : [athleteLoad];
  if (table === 'rpc/load_patterns') return patterns;
  if (table === 'rpc/load_pattern_alerts') return 2;
  if (table === 'rpc/load_monitoring_settings') return req.single ? { ratio_flag: 'from_1_5', hours_flag: true } : [{ ratio_flag: 'from_1_5', hours_flag: true }];
  if (table === 'session_logs') return mode === 'athlete' ? sessionLogs.filter((s) => s.day >= day(27)) : sessionLogs;
  if (mode === 'parent') {
    if (table === 'profiles') return req.params.get('status') ? [] : parent;
    if (table === 'team_members') return [];
    if (table === 'rpc/my_athletes') return [{ profile_id: uuid(10), full_name: 'Alex Nguyen' }];
  }
  return base.handle(req);
}

const athletePage = `/check-ins/athlete/${uuid(10)}?name=Alex%20Nguyen`;
export const shots = {
  coach: [
    { name: 'training-load-coach', cachedClub: true, path: '/check-ins/load', height: 1400 },
    { name: 'training-load-athlete-full', cachedClub: true, path: athletePage, height: 5200 },
  ],
  athlete: [{ name: 'session-log-big-week-full', cachedClub: true, path: '/check-in', height: 3600 }],
  parent: [{ name: 'training-load-parent-full', cachedClub: true, path: athletePage, height: 3600 }],
  officer: [{ name: 'training-load-patterns', cachedClub: true, path: '/concerns/load', height: 1400 }],
  admin: [{ name: 'club-settings-training-load', cachedClub: true, path: '/admin/club/features', height: 1400, fill: { 'For example, goals': 'training load' }, click: ['Training load flags'] }],
}[mode];
