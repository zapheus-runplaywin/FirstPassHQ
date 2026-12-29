// One team per athlete (HQ, 20 November 2026). Sample people only.
// MODE=name (default): naming Mixed Open B from the Mixed Open Squad, with
// athletes already in Mixed Open A ("In Mixed Open A now.", one picked to move
// "Moves here from Mixed Open A when you save.") and a coach who also coaches
// Mixed Open A. MODE=squad: the squad's page, with no Choose captains.
// MODE=proposed: a team its head coach proposed from a selection round (SEL-27).
// MODE=cut: cutting the squad, with who its head coach proposed stays (SEL-29).
// Shot full page; crop to 1400 px for docs/user-guide/name-team.png.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const user = { id: uuid(1), email: 'admin@example.com' };
const mode = process.env.MODE ?? 'name';

const squad = { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: null };
const teamA = { id: uuid(201), name: 'Mixed Open A', sort_order: 2, kind: 'team', season: 2026, squad_id: squad.id, selections_completed_at: null };
const teamB = { id: uuid(202), name: 'Mixed Open B', sort_order: 3, kind: 'team', season: 2026, squad_id: squad.id, selections_completed_at: null };
const teams = [squad, teamA, teamB];

const names = ['Alex Chen', 'Billie Moore', 'Casey Nguyen', 'Dana Rossi', 'Eli Walker', 'Frankie Singh', 'Georgie Taylor', 'Harper Kelly'];
const coach = { profile_id: uuid(300), full_name: 'Sam Coach', team_role: 'coach', coach_title: 'head_coach', selection: null };
const assistant = { profile_id: uuid(302), full_name: 'Jo Assistant', team_role: 'coach', coach_title: 'assistant_coach', selection: null };
const manager = { profile_id: uuid(301), full_name: 'Terry Manager', team_role: 'manager', coach_title: null, selection: null };
const athletes = names.map((full_name, i) => ({ profile_id: uuid(400 + i), full_name, team_role: 'athlete', coach_title: null, selection: null }));
const squadRoster = [coach, assistant, manager, ...athletes];
// Mixed Open A has the first four athletes and Sam; Mixed Open B so far has
// Jo, Eli and Frankie.
const rosterA = [coach, ...athletes.slice(0, 4).map((a) => ({ ...a, selection: 'touring' }))];
const rosterB = [assistant, ...athletes.slice(4, 6).map((a) => ({ ...a, selection: 'touring' }))];

const profile = (id, full_name, role) => ({
  id, email: `${full_name.split(' ')[0].toLowerCase()}@example.com`, full_name, playhq_email: null, role, status: 'approved',
  requested_role: null, requested_team_id: null, join_requested_at: null,
});

const eq = (params, key) => params.get(key)?.replace(/^eq\./, '');

export function handle({ path, params, body }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    const id = eq(params, 'id');
    if (id === user.id) return profile(user.id, 'Dana', 'admin');
    return [];
  }
  if (table === 'team_members') return [];
  if (table === 'team_captains') return [];
  if (table === 'club_captains') return [];
  if (table === 'teams') {
    const id = eq(params, 'id');
    if (id) return teams.find((t) => t.id === id);
    const squadId = eq(params, 'squad_id');
    if (squadId) return teams.filter((t) => t.squad_id === squadId);
    return teams;
  }
  if (table === 'calendars') return [];
  if (table === 'rpc/team_roster') {
    if (body.p_team_id === teamA.id) return rosterA;
    if (body.p_team_id === teamB.id) return rosterB;
    return squadRoster;
  }
  // How many selectors agree, and that no auditor has signed since (SEL-33, SEL-35).
  if (table === 'rpc/team_proposal_answers_for') {
    return { agreement: { agreed: 2, disagreed: 1, waiting: 0 }, selectors: null, audit: { auditors: 1, signed: 0, raised: 0 } };
  }
  if (table === 'rpc/admin_team_proposal') {
    if (mode === 'cut') {
      return {
        id: uuid(901), round_name: 'Phase 1, Round 3', sent_by_name: 'Sam Coach', sent_at: new Date(Date.now() - 864e5).toISOString(),
        places: [0, 2, 3, 5, 6].map((i) => ({ athlete_id: athletes[i].profile_id, selection: 'touring' })),
        left_to_you: [{ id: athletes[1].profile_id, name: athletes[1].full_name }],
      };
    }
    if (mode !== 'proposed') return null;
    return {
      id: uuid(900), round_name: 'Phase 2, Round 3', sent_by_name: 'Sam Coach', sent_at: new Date(Date.now() - 864e5).toISOString(),
      places: [...athletes.slice(4, 7).map((a) => ({ athlete_id: a.profile_id, selection: 'touring' })), { athlete_id: athletes[7].profile_id, selection: 'training_partner' }],
      left_to_you: [{ id: athletes[1].profile_id, name: athletes[1].full_name }],
    };
  }
  if (table === 'rpc/athletes_in_other_teams') {
    return body.p_team_id === teamB.id
      ? athletes.slice(0, 4).map((a) => ({ profile_id: a.profile_id, team_id: teamA.id, team_name: teamA.name }))
      : [];
  }
  return undefined;
}

export const shots =
  mode === 'squad'
    ? [{ name: 'squad-no-captains', path: `/team/${squad.id}`, height: 1400 }]
    : mode === 'cut'
      ? [
          { name: 'cut-squad', path: `/admin/cut/${squad.id}`, height: 1200, click: ['Use what they proposed'] },
          { name: 'cut-squad-confirm', path: `/admin/cut/${squad.id}`, height: 2000, click: ['Use what they proposed', 'Cut 2 from the squad'] },
          { name: 'cut-squad-tablet', path: `/admin/cut/${squad.id}`, width: 1180, height: 1000, click: ['Use what they proposed'] },
        ]
    : mode === 'proposed'
      ? [
          { name: 'name-team-proposed', path: `/admin/team/${teamB.id}`, height: 1000 },
          { name: 'name-team-confirm', path: `/admin/team/${teamB.id}`, height: 2600, click: ['Use these places', 'Save team'] },
          { name: 'name-team-proposed-tablet', path: `/admin/team/${teamB.id}`, width: 1180, height: 1200, click: ['Use these places'] },
        ]
    : [
        {
          name: 'name-team',
          path: `/admin/team/${teamB.id}`,
          height: 2600,
          // Picks Alex, now in Mixed Open A, as a training partner for Mixed Open B.
          click: ['Training partner'],
        },
      ];
