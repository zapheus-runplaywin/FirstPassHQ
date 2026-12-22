// Set up your club: the list a new club's first admin lands on (1 December 2026,
// thread "Make unclear jobs step-by-step", job 3). The sample club has its look, time zone
// and features saved, and nothing else yet: 3 of 8 done, Club password next.
// MODE=part: the password, a squad and one safeguarding post are done too.
import { thunderProfile } from './thunder-club.mjs';

export const clubProfile = { ...thunderProfile, club_name: 'Bayside Netball Club', short_name: 'Bayside', background_colour: null, text_colour: null, hero_colour: null, timezone: 'Australia/Perth' };
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const part = process.env.MODE === 'part';
export const user = { id: uuid(1), email: 'robin@example.com' };
const me = {
  id: user.id, email: user.email, full_name: 'Robin Admin', playhq_email: null, role: 'admin', extra_roles: [],
  status: 'approved', requested_role: null, requested_team_id: null, join_requested_at: null,
};
const squad = { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, archived: false };

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('id') ? (single ? me : [me]) : [me];
  if (table === 'teams') return part ? [squad] : [];
  if (table === 'rpc/club_season_start_chosen') return true;
  if (table === 'rpc/join_password_required') return part;
  if (table === 'rpc/safeguarding_contacts') {
    const contacts = {
      child_safety_officer_id: part ? user.id : null, child_safety_officer_name: part ? 'Robin Admin' : null,
      complaints_manager_id: null, complaints_manager_name: null, governing_body_name: part ? 'Netball WA' : null,
      governing_body_phone: null, governing_body_url: null, policy_url: null, child_safety_officers: [], complaints_managers: [],
    };
    return single ? contacts : [contacts];
  }
  if (table === 'calendars' || table === 'team_members' || table === 'message_recipients') return [];
  return undefined;
}

export const shots = [{ name: part ? 'club-setup-part' : 'club-setup-list', path: '/admin/setup', settle: 800, height: 1000 }];
