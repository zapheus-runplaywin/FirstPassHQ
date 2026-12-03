// Guardians: an under-17 athlete linked to two guardians (admin view), a guardian's
// own home screen, and the join form for a new guardian. MODE=admin|guardian|join.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'admin';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, status: 'approved' };
const p = (n, full_name, role, extra = {}) => ({ ...base, id: uuid(n), email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, full_name, role, ...extra });

const admin = p(1, 'Matt', 'admin');
const kid = p(10, 'Jamie Lee', 'athlete', { under_17: true });
const mum = p(20, 'Sam Lee', 'guardian', { playhq_email: 'sam.lee@example.com' });
const dad = p(21, 'Chris Lee', 'guardian', { playhq_email: 'chris.lee@example.com' });
const others = [p(22, 'Alex Park', 'guardian'), p(23, 'Robin Shaw', 'guardian'), p(24, 'Morgan Diaz', 'guardian')];
const newbie = p(30, '', 'guardian', { email: 'new@example.com', status: 'pending', role: 'guest' });
const people = [admin, kid, mum, dad, ...others];
const squad = { id: uuid(104), name: '17 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null };
const teams = [{ ...squad, id: uuid(101), name: 'Mixed Open Squad', sort_order: 1 }, squad];

const me = mode === 'admin' ? admin : mode === 'guardian' ? mum : newbie;
export const user = { id: me.id, email: me.email };
const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    const id = eq(params, 'id');
    if (id) return [...people, newbie].find((x) => x.id === id);
    return people;
  }
  if (table === 'teams') return teams;
  if (table === 'team_members') {
    const id = eq(params, 'profile_id');
    // The signed-in member's own squads, as the home screen asks for them.
    if ((params.get('select') ?? '').includes('team:')) {
      return mode === 'guardian' ? [{ team_role: 'guardian', coach_title: null, selection: null, team: squad }] : [];
    }
    if (id === kid.id || id === mum.id) return [{ team_id: squad.id, coach_title: null, selection: null }];
    return [];
  }
  if (table === 'guardianships') {
    const or = params.get('or') ?? '';
    if (or.includes(kid.id)) return [{ guardian_id: mum.id, athlete_id: kid.id }, { guardian_id: dad.id, athlete_id: kid.id }];
    if (or.includes(mum.id)) return [{ guardian_id: mum.id, athlete_id: kid.id }];
    return [];
  }
  if (table === 'rpc/my_athletes') return [{ profile_id: kid.id, full_name: kid.full_name }];
  if (table === 'rpc/join_password_required') return false;
  if (table === 'calendars') return [];
  return undefined;
}

export const shots = {
  admin: [
    { name: '1-athlete-under-17', path: `/admin/${kid.id}`, height: 1500 },
    { name: '2-guardian-member', path: `/admin/${mum.id}`, height: 3000 },
  ],
  guardian: [{ name: '3-guardian-home', path: '/', height: 1100 }],
  join: [{ name: '4-join-as-guardian', path: '/join', height: 1300, click: ['Guardian'] }],
}[mode];
