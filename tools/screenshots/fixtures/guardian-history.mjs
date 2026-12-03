// Guardian verification records, link history and family notices (child-safety
// audit finding 9). MODE=verify|history|notice.
//   verify  - an admin recording that they sighted a new guardian's ID
//   history - a child's page: unlinking a guardian with a reason, and the link history
//   notice  - the message a guardian gets when another guardian is unlinked
// Sample people only.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'history';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, status: 'approved', verified_at: '2026-08-01T02:00:00Z', verification_method: null, verification_note: null };
const p = (n, full_name, role, extra = {}) => ({ ...base, id: uuid(n), email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, full_name, role, ...extra });

const admin = p(1, 'Matt', 'admin');
const kid = p(10, 'Jamie Lee', 'athlete', { under_17: true, date_of_birth: '2012-05-04' });
const mum = p(20, 'Sam Lee', 'guardian', { playhq_email: 'sam.lee@example.com', verification_method: 'code' });
const dad = p(21, 'Chris Lee', 'guardian', { playhq_email: 'chris.lee@example.com', verification_method: 'playhq', verification_note: 'Listed as Jamie’s parent in PlayHQ with this email' });
const newGuardian = p(22, 'Robin Shaw', 'guest', { status: 'pending', requested_role: 'guardian', verified_at: null, join_requested_at: '2026-10-12T01:00:00Z' });
const people = [admin, kid, mum, dad, newGuardian];
const squad = { id: uuid(104), name: '15 & Under Squad', sort_order: 4, kind: 'squad', season: 2026, squad_id: null };

const me = mode === 'notice' ? mum : admin;
export const user = { id: me.id, email: me.email };
const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

const history = [
  { id: uuid(903), guardian_id: dad.id, guardian_name: 'Chris Lee', athlete_id: kid.id, athlete_name: 'Jamie Lee', change: 'linked', reason: null, changed_by: admin.id, changed_by_name: 'Matt', changed_at: '2026-08-02T03:00:00Z' },
  { id: uuid(902), guardian_id: mum.id, guardian_name: 'Sam Lee', athlete_id: kid.id, athlete_name: 'Jamie Lee', change: 'linked', reason: null, changed_by: admin.id, changed_by_name: 'Matt', changed_at: '2026-08-01T03:00:00Z' },
];
const notice = {
  id: uuid(950), sender_id: null, sender_name: 'Club safeguarding', audience: 'notice', audience_role: null,
  audience_label: 'Parents and guardians of Jamie Lee', created_at: '2026-10-12T04:00:00Z',
  body: 'Chris Lee is no longer linked to Jamie Lee as a parent or guardian. Changed by Matt on 12/10/2026. If this isn’t right, tell the club’s Child Safety Officer or an admin.',
};

export function handle({ method, path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    const id = eq(params, 'id');
    if (id) return people.find((x) => x.id === id);
    return people.filter((x) => x.status === 'approved');
  }
  if (table === 'teams') return [squad];
  if (table === 'team_members') {
    if ((params.get('select') ?? '').includes('team:')) {
      return mode === 'notice' ? [{ team_role: 'guardian', coach_title: null, selection: null, team: squad }] : [];
    }
    return eq(params, 'profile_id') === kid.id ? [{ team_id: squad.id, team_role: 'athlete', coach_title: null, selection: null }] : [];
  }
  if (table === 'guardianships') {
    const or = params.get('or') ?? '';
    if (or.includes(kid.id)) return [{ guardian_id: mum.id, athlete_id: kid.id }, { guardian_id: dad.id, athlete_id: kid.id }];
    return [];
  }
  if (table === 'guardianship_history') return history;
  if (table === 'rpc/admin_volunteer_exemptions') return [];
  if (table === 'rpc/admin_date_of_birth_record') return { recorded_by: admin.id, recorded_by_name: 'Matt', recorded_at: '2026-08-01T03:00:00Z' };
  if (table === 'rpc/my_athletes') return [{ profile_id: kid.id, full_name: kid.full_name }];
  if (table === 'message_recipients') {
    if (method === 'HEAD' || params.get('read_at') || params.get('unread')) return [];
    const copy = { read_at: '2026-10-12T05:00:00Z', unread: false, for_children: null, for_child_names: null };
    if (params.get('message_id')) return single ? copy : [copy];
    return [{ ...copy, message: notice }];
  }
  if (table === 'messages') return single ? notice : [notice];
  if (table === 'rpc/mark_message_read') return null;
  if (table === 'calendars') return [];
  return undefined;
}

export const shots = {
  verify: [{
    name: 'member-verify-id', path: `/admin/${newGuardian.id}`, height: 3000,
    click: ['ID sighted'], then: { fill: { 'For example, driver’s licence, name and photo match': 'Driver’s licence, name and photo match' } },
  }],
  history: [{
    name: 'member-guardian-history', path: `/admin/${kid.id}`, height: 3400,
    click: ['Chris Lee  ✕'], then: { fill: { 'For example, parenting order seen 12/10/2026': 'Parenting order seen 12/10/2026' } },
  }],
  notice: [
    { name: 'message-guardian-notice', path: `/messages/${notice.id}`, height: 1000 },
    { name: 'inbox-guardian-notice', path: '/messages', height: 900 },
  ],
}[mode];
