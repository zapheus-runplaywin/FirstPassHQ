// Child safety: a 15-year-old athlete with a date of birth and guardians (one
// unverified guardian offered in search), a coach waiting for a WWCC, an
// unverified guardian's page, the admin home to-dos, and a minor's check-in.
// MODE=admin|checkin.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'admin';
const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: null, status: 'approved', date_of_birth: null, wwcc_number: null, wwcc_expires_on: null,
};
const p = (n, full_name, role, extra = {}) => ({ ...base, id: uuid(n), email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, full_name, role, ...extra });
const years = (n) => { const d = new Date(); d.setFullYear(d.getFullYear() - n); d.setMonth(2, 14); return d.toISOString().slice(0, 10); };

const admin = p(1, 'Matt', 'admin', { verified_at: '2026-09-01T00:00:00Z' });
const kid = p(10, 'Jamie Lee', 'athlete', { under_17: true, date_of_birth: years(15) });
const mum = p(20, 'Sam Lee', 'guardian', { playhq_email: 'sam.lee@example.com', verified_at: '2026-09-02T00:00:00Z' });
const dad = p(21, 'Chris Lee', 'guardian', { playhq_email: 'chris.lee@example.com', verified_at: '2026-09-03T00:00:00Z' });
const unverified = p(22, 'Alex Park', 'guardian', { playhq_email: 'alex.park@example.com' });
const coach = p(30, 'Cam Roberts', 'guest', {
  status: 'pending', requested_role: 'coach', requested_team_id: uuid(104), join_requested_at: '2026-10-06T00:00:00Z', verified_at: '2026-10-06T00:00:00Z',
});
const people = [admin, kid, mum, dad, unverified, coach];
const squad = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null };
const teams = [{ ...squad, id: uuid(101), name: 'Mixed Open Squad', sort_order: 1 }, squad];

const me = mode === 'checkin' ? kid : admin;
export const user = { id: me.id, email: me.email };
const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    const id = eq(params, 'id');
    if (id) return people.find((x) => x.id === id);
    if (params.get('status') === 'eq.pending') return [coach];
    return single ? me : people.filter((x) => x.status === 'approved');
  }
  if (table === 'teams') return teams;
  if (table === 'team_members') {
    if ((params.get('select') ?? '').includes('team:teams (')) {
      return mode === 'checkin' ? [{ team_role: 'athlete', coach_title: null, selection: null, team: squad }] : [];
    }
    const id = eq(params, 'profile_id');
    if (id === kid.id) return [{ team_id: squad.id, coach_title: null, selection: null }];
    return [];
  }
  if (table === 'guardianships') {
    const or = params.get('or') ?? '';
    if (or.includes(kid.id)) return [{ guardian_id: mum.id, athlete_id: kid.id }, { guardian_id: dad.id, athlete_id: kid.id }];
    return [];
  }
  if (table === 'rpc/admin_safety_todos') return { wwcc_missing: 3, wwcc_expiring: 1, minors_without_guardian: 2, turning_18: 1 };
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'check_ins') return mode === 'checkin' ? (single ? null : []) : [];
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return [];
  return undefined;
}

export const shots = {
  admin: [
    { name: '1-athlete-date-of-birth', path: `/admin/${kid.id}`, height: 1500, fill: { 'Search by name or email': 'Park' } },
    { name: '2-coach-needs-wwcc', path: `/admin/${coach.id}`, height: 1300, click: ['Coach'] },
    { name: '3-verify-guardian', path: `/admin/${unverified.id}`, height: 1100 },
    { name: '4-admin-todos', path: '/', height: 900 },
  ],
  checkin: [{ name: '5-check-in-note', path: '/check-in', height: 1300, scroll: 600 }],
}[mode];
