// A lodged Working With Children Check application counting as screening
// while it's assessed (customer review C6 follow-up, October 2026).
// MODE=declaration|record|open.
//   declaration - a coach waiting for their card, reading the declaration
//   record      - an admin recording the coach's application and receipt
//   open        - the admin's view once it's in force
// Sample people only.
export { ics } from './colours.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'open';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-08-01T00:00:00Z', status: 'approved', preferred_name: null, title: null, head_physio: false, extra_roles: [], date_of_birth: '1990-01-01', wwcc_number: null, wwcc_expires_on: null, wwcc_exempt_reason: null, wwcc_exempted_by: null, wwcc_exempted_at: null, stood_down_at: null, wwcc_card_name: null, wwcc_validated_at: null, wwcc_validated_by: null, wwcc_validation_method: null, wwcc_unit_linked_at: null };
const admin = { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin', wwcc_number: 'WWC0100001', wwcc_expires_on: '2028-03-01' };
const coach = { ...base, id: uuid(2), email: 'jess@example.com', full_name: 'Jess Nguyen', role: 'coach' };
const me = mode === 'declaration' ? coach : admin;
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(103), name: '15 & Under Squad', sort_order: 3, kind: 'squad', season: 2026, squad_id: null, archived: false, selections_completed_at: null };
const declaration = "I applied for a Working With Children Check on 20 October 2026 (application WWC-A1234567) and it hasn't been decided yet. I haven't been given a Negative Notice or an Interim Negative Notice, I haven't withdrawn the application, and I haven't been charged with or convicted of a Class 1 offence as an adult. I'll tell a club admin straight away if any of that changes, and when my card arrives.";
const mine = { id: uuid(501), application_number: 'WWC-A1234567', lodged_on: '2026-10-20', kind: 'new', declaration_text: declaration, declared_at: null, lapses_on: '2027-01-20', status: 'waiting_for_declaration', valid: false };
const theirs = { id: uuid(501), profile_id: coach.id, member_name: 'Jess Nguyen', application_number: 'WWC-A1234567', lodged_on: '2026-10-20', kind: 'new', receipt_path: `${coach.id}/r/wwc-receipt.pdf`, receipt_name: 'wwc-receipt.pdf', recorded_at: '2026-10-22T01:00:00Z', recorded_by_name: 'Matt', declared_at: '2026-10-22T07:30:00Z', checked_at: null, checked_by_name: null, check_due_on: '2026-11-21', lapses_on: '2027-01-20', status: 'in_force', ended_at: null, ended_reason: null, ended_by_name: null, end_note: null };

export function handle({ method, path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    if (method === 'HEAD') return [{}];
    if (single) return params.get('id') === `eq.${admin.id}` ? admin : coach;
    return [admin, coach];
  }
  if (table === 'rpc/my_wwcc_application') return mode === 'declaration' ? mine : null;
  if (table === 'rpc/admin_wwcc_applications') return mode === 'open' ? [theirs] : [];
  if (table === 'rpc/admin_volunteer_exemptions') return [];
  if (table === 'rpc/admin_date_of_birth_record') return null;
  if (table === 'rpc/my_volunteer_exemption') return null;
  if (table === 'team_members') {
    return [{ team_id: squad.id, profile_id: coach.id, team_role: 'coach', coach_title: 'head_coach', selection: null, team: squad }];
  }
  if (table === 'screening_notices' || table === 'stand_downs' || table === 'guardianships') return [];
  if (table === 'teams') return [squad];
  if (table === 'calendars' || table === 'team_captains' || table === 'message_recipients') return [];
  if (table === 'rpc/is_club_captain') return false;
  return undefined;
}

export const shots = {
  declaration: [{ name: 'wwcc-application-declaration', path: '/wwcc-application', wait: 3000 }],
  record: [{
    name: 'member-wwcc-application', path: `/admin/${coach.id}`, height: 4000, fullPage: true,
    click: ['Checks', 'Record an application'],
    choose: { button: 'Attach the receipt', file: 'documents/wwc-receipt.pdf' },
    then: { fill: { 'From the receipt': 'WWC-A1234567' }, click: ['New check'], press: ['Day it was lodged', new Date().toDateString()] },
  }],
  open: [{ name: 'member-wwcc-application-open', path: `/admin/${coach.id}`, height: 4000, fullPage: true }],
}[mode];
