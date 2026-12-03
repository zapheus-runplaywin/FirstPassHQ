// The Club tab for admins and the committee: five areas, a count where work is
// waiting, and an admin's search. MODE=quiet|waiting.
//   quiet   - an admin with nothing waiting: the areas closed, one opened, a search, and A to Z
//   waiting - an admin with a request to join waiting: Members shows under People
// Sample people only.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'quiet';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, extra_roles: [], date_of_birth: '1985-02-03', wwcc_number: '1234567', wwcc_expires_on: '2028-05-01', wwcc_validated_at: '2026-09-01T00:00:00Z', wwcc_unit_linked_at: '2026-09-01T00:00:00Z' };
const me = { ...base, id: uuid(1), email: 'dana@example.com', full_name: 'Dana Wu', role: 'admin' };
export const user = { id: me.id, email: me.email };

// Every feature on, so each area shows all it can hold.
export const clubProfile = { ...thunderProfile, features: { kpis: true, registers: true, selectionAssessments: true, chatGroups: true } };

const members = [
  me,
  { ...base, id: uuid(2), email: 'callum@example.com', full_name: 'Callum Reid', role: 'coach' },
  { ...base, id: uuid(3), email: 'calla@example.com', full_name: 'Calla Nguyen', role: 'athlete', extra_roles: ['coach'] },
  { ...base, id: uuid(4), email: 'jordan@example.com', full_name: 'Jordan Kim', role: 'athlete' },
  { ...base, id: uuid(5), email: 'robin@example.com', full_name: 'Robin Calder', role: 'guest', status: 'pending', requested_role: 'athlete', join_requested_at: '2026-11-24T02:00:00Z' },
];

export function handle({ method, path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return mode === 'waiting' ? [{}] : [];
    if (single) return me;
    return members;
  }
  if (table === 'training_requirements') return [{ id: uuid(601) }];
  if (table === 'rpc/session_plan_summary') return [{ can_add: true, shared: 0, new_shared: 0 }];
  if (table === 'teams') return [{ id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null }];
  if (table === 'team_members') return [];
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return [];
  return undefined;
}

export const shots = {
  quiet: [
    { name: 'club-admin', path: '/club', height: 700 },
    { name: 'club-admin-open', path: '/club', height: 700, click: ['Club setup'], scroll: 300 },
    { name: 'club-admin-search', path: '/club', height: 700, fill: { 'Find a member or a setting': 'cal' }, settle: 1200 },
    { name: 'administration', path: '/administration', height: 700 },
    { name: 'club-admin-all', path: '/club', height: 2600, click: ['People', 'Safety and conduct', 'Season', 'Reports and registers', 'Club setup'] },
    { name: 'club-admin-tablet', path: '/club', width: 1024, height: 768, click: ['People'] },
  ],
  waiting: [{ name: 'club-admin-waiting', path: '/club', height: 700 }],
}[mode];
