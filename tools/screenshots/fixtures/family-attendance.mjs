// An athlete's own attendance and reported absences (child-safety audit
// finding 12): the athlete's own attendance screen, and reporting an absence.
// The parent's home screen with Attendance is record-access.mjs MODE=home.
// Sample people only. Dates are relative to now, so the shots stay current.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: null };
const athlete = { ...base, id: uuid(9), email: 'riley@example.com', full_name: 'Riley Morgan', role: 'athlete', date_of_birth: '2012-05-20', under_17: true };
const parent = { ...base, id: uuid(4), email: 'alex@example.com', full_name: 'Alex Morgan', role: 'guardian' };
const me = mode === 'guardian' ? parent : athlete;
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: '15 & Under Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const now = Date.now();
const at = (days, hour) => { const d = new Date(now + days * 86400000); d.setHours(hour, 0, 0, 0); return d.toISOString(); };
const isoDay = (days) => { const d = new Date(now + days * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const sessions = [
  { session_id: uuid(701), team_name: '15 & Under Squad', name: 'Training', held_at: at(-2, 17), present: true },
  { session_id: uuid(702), team_name: '15 & Under Squad', name: 'Training', held_at: at(-4, 17), present: true },
  { session_id: uuid(703), team_name: 'Whole club', name: 'Club fitness testing', held_at: at(-7, 9), present: false },
  { session_id: uuid(704), team_name: '15 & Under Squad', name: 'Training', held_at: at(-9, 17), present: false },
  { session_id: uuid(705), team_name: '15 & Under Squad', name: 'Training', held_at: at(-11, 17), present: true },
];
const absences = [
  { id: uuid(801), from_day: isoDay(5), to_day: isoDay(7), category: 'Planned event', reason: 'School camp', reported_by_name: 'Alex Morgan', reported_as: 'guardian', created_at: at(-1, 20), withdrawn_at: null },
  { id: uuid(802), from_day: isoDay(-7), to_day: isoDay(-7), category: 'Personal illness', reason: null, reported_by_name: 'Riley Morgan', reported_as: 'athlete', created_at: at(-8, 7), withdrawn_at: null },
];

import { absenceReasons } from './absence-reasons.mjs';

export function handle({ path }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'absence_categories') return absenceReasons.filter((r) => r.active);
  if (table === 'profiles') return me;
  if (table === 'team_members') return mode === 'guardian' ? [] : [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }];
  if (table === 'teams') return [squad];
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return [];
  if (table === 'rpc/athlete_attendance') return sessions;
  if (table === 'rpc/my_absences') return absences;
  // The athlete and their parents report and withdraw absences; anyone else sees the sessions read-only.
  if (table === 'rpc/is_athlete_or_guardian') return true;
  if (table === 'rpc/my_athletes') return [{ profile_id: athlete.id, full_name: athlete.full_name }];
  if (table.startsWith('rpc/')) return [];
  return undefined;
}

export const shots = [
  { name: 'attendance-family', path: `/attendance/family/${athlete.id}`, height: 1400 },
  { name: 'report-absence', path: `/attendance/absence?id=${athlete.id}`, height: 1250, click: ['Planned holidays'], fill: { 'For example, school camp': 'Family trip to Bali' } },
];
