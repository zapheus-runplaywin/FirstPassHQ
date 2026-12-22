// Medical and emergency details (customer review C10). MODE=athlete|edit|team|coach|check.
//   athlete - an adult athlete's own details, with who has opened them
//   edit    - a parent changing their child's details
//   team    - a squad's list for its coach
//   coach   - an athlete's details as their coach sees them
//   check   - an adult athlete's yearly check falling due, with Still correct and the to-do
// Sample people only. Times are relative to now, so the shots stay current.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: null, declared_date_of_birth: null, guardian_email: null, wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-03-01', wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null, wwcc_card_name: null, wwcc_validated_at: null, wwcc_validated_by: null, wwcc_validation_method: null, wwcc_unit_linked_at: null, stood_down_at: null, verification_method: 'id_sighted', verification_note: null, volunteer_task: null, volunteer_from: null, volunteer_until: null, volunteer_screening: null, declared_wwcc_number: null };
const coach = { ...base, id: uuid(2), email: 'jordan@example.com', full_name: 'Jordan Ellis', role: 'coach' };
const parent = { ...base, id: uuid(4), email: 'alex@example.com', full_name: 'Alex Morgan', role: 'guardian', wwcc_number: null, wwcc_expires_on: null };
const athlete = { ...base, id: uuid(7), email: 'taylor@example.com', full_name: 'Taylor Brooks', role: 'athlete', date_of_birth: '2001-04-11', wwcc_number: null, wwcc_expires_on: null };
const child = { ...base, id: uuid(9), email: 'riley@example.com', full_name: 'Riley Morgan', role: 'athlete', date_of_birth: '2012-05-20', under_17: true, wwcc_number: null, wwcc_expires_on: null };
const me = { athlete, edit: parent, team: coach, coach, check: athlete }[mode];
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null, archived: false };
const ago = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();

const taylor = {
  athlete_id: athlete.id, athlete_name: athlete.full_name, role: mode === 'coach' ? 'coach' : 'self', can_edit: mode !== 'coach', saved: true,
  emergency_contacts: [
    { name: 'Chris Brooks', relationship: 'Partner', phone: '0400 123 456' },
    { name: 'Pat Brooks', relationship: 'Mum', phone: '08 9300 1234' },
  ],
  allergies: 'Bee stings (anaphylaxis). EpiPen in the front pocket of my kit bag.',
  conditions: 'Mild asthma, worse in cold weather.',
  medications: 'Ventolin before training.',
  action_plan: 'Bee sting: EpiPen into the outer thigh, call 000, then call Chris. Asthma: 4 puffs of Ventolin, wait 4 minutes, repeat; call 000 if no better.',
  updated_at: ago(60 * 24 * 12), updated_by_name: 'Taylor Brooks',
  checked_at: ago(60 * 24 * 12), checked_by_name: 'Taylor Brooks',
  check_due_on: new Date(Date.now() + 353 * 86400000).toISOString().slice(0, 10), check_status: 'current', removal_on: null,
};
if (mode === 'check') {
  Object.assign(taylor, {
    updated_at: ago(60 * 24 * 400), checked_at: ago(60 * 24 * 345),
    check_due_on: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10), check_status: 'due_soon',
    removal_on: new Date(Date.now() + 385 * 86400000).toISOString().slice(0, 10),
  });
}
const riley = {
  athlete_id: child.id, athlete_name: child.full_name, role: 'guardian', can_edit: true, saved: true,
  emergency_contacts: [
    { name: 'Alex Morgan', relationship: 'Parent', phone: '0411 222 333' },
    { name: 'Sam Morgan', relationship: 'Parent', phone: '0422 333 444' },
  ],
  allergies: 'Peanuts and tree nuts (anaphylaxis)', conditions: '', medications: 'EpiPen Jr, in Riley’s bag',
  action_plan: 'EpiPen Jr into the outer thigh, call 000, then call Alex.',
  updated_at: ago(60 * 24 * 30), updated_by_name: 'Alex Morgan',
  checked_at: ago(60 * 24 * 30), checked_by_name: 'Alex Morgan',
  check_due_on: new Date(Date.now() + 335 * 86400000).toISOString().slice(0, 10), check_status: 'current', removal_on: null,
};
const views = [
  { viewer_name: 'Jordan Ellis', viewer_role: 'Coach', viewed_at: ago(60 * 20) },
  { viewer_name: 'Sam Patel', viewer_role: 'Physio', viewed_at: ago(60 * 24 * 3) },
  { viewer_name: 'Drew Carter', viewer_role: 'Manager', viewed_at: ago(60 * 24 * 9) },
];
const roster = [
  { athlete_id: uuid(11), athlete_name: 'Avery Lee', can_open: true, has_contacts: true, needs_consent: false },
  { athlete_id: uuid(12), athlete_name: 'Casey Nguyen', can_open: true, has_contacts: false, needs_consent: false },
  { athlete_id: uuid(13), athlete_name: 'Morgan Price', can_open: false, has_contacts: false, needs_consent: true },
  { athlete_id: uuid(14), athlete_name: 'Quinn Harris', can_open: true, has_contacts: true, needs_consent: false },
  { athlete_id: uuid(15), athlete_name: 'Riley Morgan', can_open: true, has_contacts: true, needs_consent: false },
  { athlete_id: athlete.id, athlete_name: 'Taylor Brooks', can_open: true, has_contacts: true, needs_consent: false },
];

export function handle({ path, params, single, method }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return [{}];
    if (single) return me;
    return [me];
  }
  if (table === 'rpc/medical_profile') return mode === 'edit' ? riley : taylor;
  if (table === 'rpc/medical_profile_views') return views;
  if (table === 'rpc/my_medical_reviews') return mode === 'check' ? [{ athlete_id: athlete.id, athlete_name: athlete.full_name, status: 'due_soon', due_on: taylor.check_due_on }] : [];
  if (table === 'rpc/team_medical_profiles') return roster;
  if (table === 'rpc/my_child_consents') return mode === 'edit' ? [{ athlete_id: child.id, full_name: child.full_name, data: true, health: true, can_consent: true }] : [];
  if (table === 'rpc/my_athletes') return mode === 'edit' ? [{ profile_id: child.id, full_name: child.full_name }] : [];
  if (table === 'team_members') {
    if (mode === 'team' || mode === 'coach') {
      if ((params.get('select') ?? '').includes('team:')) return [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }];
      return [{ team_id: squad.id, coach_title: 'head_coach', selection: null }];
    }
    return [];
  }
  if (['teams', 'calendars', 'team_captains', 'message_recipients', 'guardianships'].includes(table)) return [];
  return undefined;
}

export const shots = {
  athlete: [{ name: 'medical-details', path: `/medical/${athlete.id}`, height: 2000 }],
  edit: [{ name: 'medical-edit', path: `/medical/${child.id}`, height: 2400, click: ['Change details'], then: { press: ['Change Alex Morgan'] } }],
  team: [{ name: 'medical-team', path: `/medical/team/${squad.id}?name=Open%20Squad`, height: 1000 }],
  coach: [{ name: 'medical-coach', path: `/medical/${athlete.id}`, height: 1500 }],
  check: [{ name: 'medical-check', path: `/medical/${athlete.id}`, height: 2200 }, { name: 'medical-todo', path: '/', height: 1400 }],
}[mode];
