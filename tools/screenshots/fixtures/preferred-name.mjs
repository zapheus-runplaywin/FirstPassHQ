// Preferred names and committee titles. Run with MODE=committee (home and Your
// details, built on check-ins.mjs) or MODE=admin (a committee member's page).
// MODE must be set in the environment because check-ins.mjs reads it on import.
import * as checkIns from './check-ins.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'committee';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null, status: 'approved', date_of_birth: null, wwcc_number: null, wwcc_expires_on: null };

const kim = { ...base, id: uuid(3), email: 'kim@example.com', full_name: 'Kim Walsh', preferred_name: 'Kim', title: 'President', role: 'committee', verified_at: '2026-03-02T00:00:00Z' };
const admin = { ...base, id: uuid(1), email: 'sam@example.com', full_name: 'Sam Taylor', preferred_name: null, title: 'Secretary', role: 'admin' };

export const user = mode === 'admin' ? { id: admin.id, email: admin.email } : { id: kim.id, email: kim.email };

export function handle(req) {
  const table = req.path.replace('/rest/v1/', '');
  if (mode === 'committee') {
    if (table === 'profiles') return req.params.get('status') ? [] : kim;
    return checkIns.handle(req);
  }
  if (table === 'profiles') {
    const id = (req.params.get('id') ?? '').replace('eq.', '');
    if (req.single) return id === kim.id ? kim : admin;
    return [admin, kim];
  }
  if (table === 'team_members' || table === 'guardianships' || table === 'teams' || table === 'team_captains') return [];
  if (table === 'calendars' || table === 'message_recipients') return [];
  return undefined;
}

export const ics = () => 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR';

export const shots = mode === 'admin'
  ? [{ name: 'member-title', path: `/admin/${kim.id}`, height: 1100 }]
  : [
      { name: 'committee-home', path: '/', height: 1400 },
      { name: 'your-details', path: '/my-details', height: 1300 },
    ];
