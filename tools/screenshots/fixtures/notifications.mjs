// Notifications (PUSH-5, PUSH-12, PUSH-13), opened from Me & Help, in a club
// that uses everything. MODE=athlete (default: a few switched off, reminded
// morning and afternoon) or MODE=guardian.
import { thunderProfile } from './thunder-club.mjs';

const guardian = process.env.MODE === 'guardian';
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const me = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2026-03-02T00:00:00Z', status: 'approved', extra_roles: [], id: uuid(guardian ? 20 : 10),
  email: 'alex@example.com', full_name: guardian ? 'Pat Nguyen' : 'Alex Nguyen', role: guardian ? 'guardian' : 'athlete',
};
export const user = { id: me.id, email: me.email };
export const clubProfile = {
  ...thunderProfile,
  features: {
    chatGroups: true, dailyStreaks: true, kpis: true, selectionAssessments: true, communityHours: true, tours: true,
    celebrations: true, registers: true,
  },
};
const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
const off = guardian ? ['community_hours'] : ['awards_surveys', 'birthdays'];
const kinds = [
  'messages', 'chat', 'events', 'check_ins', 'goals', 'awards_surveys', 'selections', 'community_hours', 'tours',
  'club_jobs', 'birthdays',
];

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'rpc/my_notification_kinds') return kinds.map((kind) => ({ kind, is_on: !off.includes(kind) }));
  if (table === 'rpc/my_daily_reminders') return 'both';
  if (table === 'profiles') return params.get('status') ? [me] : me;
  if (table === 'team_members') {
    return guardian ? [] : [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }];
  }
  if (table === 'teams') return [squad];
  if (table === 'calendars' || table === 'personal_tasks') return [];
  if (table === 'check_ins') return null;
  return undefined;
}

export const shots = [
  { name: guardian ? 'notifications-guardian' : 'notifications', path: '/notifications', height: 1500 },
];
