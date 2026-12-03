// Starting setups for squads and teams (PR after #85).
// MODE=pick (default): a new club with no squads or teams; the admin chooses
//   AMMNA State Teams, WA Netball League or Blank.
// MODE=wanl: after choosing WA Netball League (four teams, squads off).
// MODE=ammna: after choosing AMMNA State Teams (four squads, squads on).
// MODE=blank: after choosing Blank (nothing yet, with "Use a starting setup instead").
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const user = { id: uuid(1), email: 'admin@example.com' };
const mode = process.env.MODE ?? 'pick';

export const clubProfile = { ...thunderProfile, features: mode === 'wanl' ? { squads: false } : {} };

const group = (n, name, kind) => ({
  id: uuid(100 + n), name, sort_order: n, kind, season: 2026, squad_id: null, selections_completed_at: null,
});
const teams =
  mode === 'wanl'
    ? ['Mens Team', 'Opens Team', '21 & Under Team', 'Futures Team'].map((n, i) => group(i + 1, n, 'team'))
    : mode === 'ammna'
      ? ['Mixed Open Squad', 'Open Squad', '20 & Under Squad', '17 & Under Squad'].map((n, i) => group(i + 1, n, 'squad'))
      : [];
const admin = {
  id: user.id, email: user.email, full_name: 'Matt', playhq_email: null, role: 'admin', status: 'approved',
  requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, date_of_birth: null,
  wwcc_number: null, wwcc_expires_on: null, rejection_reason: null, verified_at: '2026-10-01T00:00:00Z',
};
const template = { pick: null, wanl: 'wanl', ammna: 'ammna_state_teams', blank: 'blank' }[mode];

export function handle({ path, params }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'teams') return params.get('archived') === 'eq.true' ? [] : teams;
  if (table === 'rpc/club_team_template') return template;
  if (table === 'profiles') return params.get('id') ? admin : [];
  if (table === 'team_members' || table === 'team_captains') return [];
  if (table.startsWith('rpc/')) return [];
  return undefined;
}

export const shots = [{ name: `team-templates-${mode}`, path: '/admin/squads', height: mode === 'pick' ? 1400 : 1000 }];
