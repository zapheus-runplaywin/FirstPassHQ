// Club awards and PlayHQ fixtures. MODE=athlete|coach|admin.
import { readFileSync } from 'node:fs';
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
// A current check for everyone: without one a coach's role is paused and Awards doesn't open.
const base = { extra_roles: [], wwcc_number: 'WWC0012345E', wwcc_expires_on: '2029-06-30', date_of_birth: '1990-01-01', playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null, status: 'approved' };
const me = mode === 'admin'
  ? { ...base, id: uuid(1), email: 'matt@example.com', full_name: 'Matt', role: 'admin' }
  : mode === 'coach'
    ? { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' }
    : { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete' };
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, selections_completed_at: '2026-09-20T00:00:00Z' };
const teamA = { id: uuid(102), name: 'Mixed Open A', sort_order: 1, kind: 'team', season: 2026, squad_id: uuid(101), selections_completed_at: null };
const teamB = { id: uuid(103), name: 'Open A', sort_order: 2, kind: 'team', season: 2026, squad_id: null, selections_completed_at: null };
const teams = [squad, teamA, teamB];
const memberships = mode === 'admin' ? [] : [{ team_role: mode === 'coach' ? 'coach' : 'athlete', coach_title: mode === 'coach' ? 'head_coach' : null, selection: null, team: teamA }];

const inDays = (d, h = 21) => { const t = new Date(); t.setDate(t.getDate() + d); t.setHours(h, 0, 0, 0); return t.toISOString(); };
// A day's accessibility label on the calendars, such as "Sun Nov 29 2026".
const dayLabel = (d) => { const t = new Date(); t.setDate(t.getDate() + d); return t.toDateString(); };
const hoursAgo = (h) => new Date(Date.now() - h * 3600e3).toISOString();

const slot = (o) => ({ description: '', team_id: null, team_name: null, fixture_id: null, fixture_label: null, preseason: false, voted: false, ...o });
const slots = mode === 'coach'
  ? [
      slot({ award_id: uuid(201), award_name: 'Coach’s MVP', points: [3, 2, 1], nominees: 'athletes', team_id: uuid(102), team_name: 'Mixed Open A', fixture_id: uuid(301), fixture_label: 'Round 3 v Rockets', closes_at: inDays(2, 9) }),
      slot({ award_id: uuid(201), award_name: 'Coach’s MVP', points: [3, 2, 1], nominees: 'athletes', team_id: uuid(102), team_name: 'Mixed Open A', preseason: true, closes_at: inDays(9), voted: true }),
      slot({ award_id: uuid(204), award_name: 'Umpire of the year', points: [1], nominees: 'listed', closes_at: inDays(40) }),
    ]
  : [
      slot({ award_id: uuid(202), award_name: 'Players’ player', description: 'The teammate who made the biggest difference to you this season, on and off court.', points: [3, 2, 1], nominees: 'athletes', team_id: uuid(102), team_name: 'Mixed Open A', closes_at: inDays(12) }),
      slot({ award_id: uuid(203), award_name: 'Volunteer of the year', description: 'Who gave the most of their time to the club this year?', points: [1], nominees: 'members', closes_at: inDays(40), voted: true }),
    ];

const names = ['Priya Shah', 'Tom Becker', 'Lena Ortiz', 'Sam Lee', 'Mia Chen', 'Jordan Park', 'Ash Kumar', 'Ruby Evans'];
const nominees = names.map((name, i) => ({ id: uuid(20 + i), is_candidate: false, name })).sort((a, b) => a.name.localeCompare(b.name));

const award = (o) => ({ description: '', opens_at: null, nominee_min_age: null, nominee_max_age: null, nominee_age_on: null, club_wide: false, per_group: true, by_match: false, match_vote_hours: 48, preseason_weight: 0, preseason_closes_at: null, annual: true, copied_from: null, award_candidates: [], season: 2026, ...o });
const awards = [
  award({ id: uuid(201), name: 'Coach’s MVP', description: 'Coaches give 3-2-1 votes after every match, plus one preseason ballot worth 25%.', closes_at: inDays(170), voter_roles: ['coach'], nominees: 'athletes', points: [3, 2, 1], by_match: true, preseason_weight: 25, preseason_closes_at: inDays(9), award_groups: [{ team_id: uuid(102) }, { team_id: uuid(103) }] }),
  award({ id: uuid(202), name: 'Players’ player', closes_at: inDays(12), voter_roles: ['athlete'], nominees: 'athletes', points: [3, 2, 1], award_groups: [{ team_id: uuid(102) }, { team_id: uuid(103) }] }),
  award({ id: uuid(203), name: 'Volunteer of the year', club_wide: true, per_group: false, closes_at: inDays(40), voter_roles: ['member'], nominees: 'members', points: [1], award_groups: [] }),
  award({ id: uuid(204), name: 'Umpire of the year', club_wide: true, per_group: false, opens_at: inDays(5, 0), closes_at: inDays(40), voter_roles: ['coach', 'committee'], nominees: 'listed', points: [1], award_groups: [], award_candidates: [{ id: uuid(401), name: 'Jo Smith' }, { id: uuid(402), name: 'Dee Walker' }, { id: uuid(403), name: 'Kai Morgan' }] }),
  award({ id: uuid(206), name: 'Rising star', description: 'The young athlete who has grown the most this season.', club_wide: true, per_group: false, closes_at: inDays(40), voter_roles: ['coach', 'committee'], nominees: 'athletes', points: [3, 2, 1], award_groups: [], nominee_min_age: 16, nominee_max_age: 21, nominee_age_on: '2027-01-01' }),
  award({ id: uuid(205), name: 'Coaches’ award', annual: false, club_wide: false, per_group: true, closes_at: inDays(40), voter_roles: ['coach'], nominees: 'athletes', points: [1], award_groups: [{ team_id: uuid(102) }, { team_id: uuid(103) }] }),
];

const r = (team, name, pre, main, score, votes) => ({ team_id: team, team_name: null, nominee_name: name, preseason_points: pre, match_points: main, votes, score });
const results = [
  r(uuid(102), 'Priya Shah', 3, 14, 33.6, 7), r(uuid(102), 'Lena Ortiz', 2, 11, 24.5, 6), r(uuid(102), 'Tom Becker', 1, 9, 16.6, 5), r(uuid(102), 'Sam Lee', 0, 6, 8.2, 3),
  r(uuid(103), 'Ash Kumar', 3, 10, 36.3, 5), r(uuid(103), 'Ruby Evans', 1, 8, 22.1, 4), r(uuid(103), 'Jordan Park', 2, 3, 17.4, 3),
];
const t = (team, label, ago, pre, ballots, voters) => ({ team_id: team, team_name: null, fixture_id: label ? label : null, fixture_label: label, starts_at: ago ? hoursAgo(ago) : null, preseason: pre, ballots, voters });
const turnout = [
  t(uuid(102), null, null, true, 2, 2), t(uuid(102), 'Round 1 v Comets', 24 * 14, false, 2, 2), t(uuid(102), 'Round 2 v Storm', 24 * 7, false, 2, 2), t(uuid(102), 'Round 3 v Rockets', 20, false, 1, 2),
  t(uuid(103), null, null, true, 1, 1), t(uuid(103), 'Round 1 v Hawks', 24 * 14, false, 1, 1), t(uuid(103), 'Round 2 v Swifts', 24 * 7, false, 1, 1),
];

const fixtures = [
  ['Mixed Open A', 'Rockets', 'Round 4', 3, 18, 'HBF Arena', 'Court 2', true],
  ['Open A', 'Swifts', 'Round 4', 3, 19, 'HBF Arena', 'Court 4', false],
  ['Mixed Open A', 'Comets', 'Round 5', 10, 18, 'Gold Netball Centre', 'Indoor 01', false],
  ['Open A', null, 'Round 5', 10, 0, null, null, null],
  ['Mixed Open A', 'Storm', 'Round 6', 17, 19, 'Gold Netball Centre', 'Indoor 03', true],
].map(([team_name, opponent, round_name, d, h, venue, court, is_home], i) => ({
  id: uuid(300 + i), team_id: team_name === 'Open A' ? uuid(103) : uuid(102), team_name, opponent, round_name, grade_name: 'State League', starts_at: inDays(d, h || 0), time_tbc: !h, venue, court, is_home, status: 'UPCOMING', team: { kind: 'team' },
}));

const comp = JSON.parse(readFileSync(new URL('./playhq-ec69e46d.json', import.meta.url)));
const playhqSeasons = [{
  playhq_season_id: 'a1b2c3d4', name: 'Netball WA State League · Winter 2026', url: 'https://www.playhq.com/netball-australia/org/netball-wa/state-league-winter-2026/a1b2c3d4', season: 2026,
  imported_at: hoursAgo(26), playhq_teams: [
    { playhq_team_id: 'p1', playhq_name: 'West Coast Thunder Mixed', team_id: uuid(102) },
    { playhq_team_id: 'p2', playhq_name: 'West Coast Thunder Men', team_id: uuid(103) },
  ],
}];

export function handle({ path, params, single }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [] : me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') {
    const ids = params.get('id')?.match(/^in\.\((.*)\)$/)?.[1].split(',');
    return ids ? teams.filter((t) => ids.includes(t.id)) : teams;
  }
  if (table === 'calendars') return [];
  if (table === 'message_recipients') return [];
  if (table === 'check_ins') return single ? null : [];
  if (table === 'rpc/award_slots') return slots;
  if (table === 'rpc/award_nominees') return nominees;
  if (table === 'award_ballots') return null;
  if (table === 'awards') {
    const id = params.get('id')?.replace('eq.', '');
    return id ? awards.find((a) => a.id === id) : awards;
  }
  if (table === 'rpc/award_results') return results;
  if (table === 'rpc/admin_award_missing_birthdays') return 3;
  if (table === 'rpc/award_turnout') return turnout;
  if (table === 'fixtures') return fixtures;
  if (table === 'playhq_seasons') return playhqSeasons;
  if (path === '/functions/v1/playhq') return comp;
  return undefined;
}

// GUIDE=1 shoots the user guide's copies: 700 px tall (1400 at 2x), named as the guide uses them.
const guideNames = {
  '2-awards': 'awards', '3-vote': 'award-vote', '4-coach-awards': 'awards-coach', '5-calendar-fixtures': 'calendar-fixtures',
  '6-admin-awards': 'admin-awards', '7-new-award': 'new-award', '12-duplicate': 'award-duplicate', '14-age-limit': 'award-age-limit', '15-rising-star': 'award-rising-star', '11-close-date': 'award-close-date', '8-mvp-results': 'award-results', '9-fixtures': 'fixtures', '10-playhq-lookup': 'playhq-lookup',
};

const prShots = {
  athlete: [
    { name: '1-athlete-home', path: '/', height: 844 },
    { name: '2-awards', path: '/awards', height: 844 },
    { name: '3-vote', path: `/awards/vote?award=${uuid(202)}&team=${uuid(102)}`, height: 1100, click: ['Priya Shah', 'Lena Ortiz', 'Sam Lee'] },
  ],
  coach: [
    { name: '4-coach-awards', path: '/awards', height: 844 },
    { name: '5-calendar-fixtures', path: '/calendar', height: 1100 },
  ],
  admin: [
    { name: '6-admin-awards', path: '/admin/awards', height: 1300 },
    { name: '7-new-award', path: '/admin/awards/edit', height: 1300, fill: [['Volunteer of the year', 'Coach’s MVP']] },
    { name: '11-close-date', path: '/admin/awards/edit', height: 1300, fill: [['Volunteer of the year', 'Club person of the year']], click: ['Season and voting dates', 'On a day I choose'], then: { press: ['Voting opens on', dayLabel(3)] }, to: 'Season and voting dates' },
    { name: '12-duplicate', path: `/admin/awards/edit?from=${uuid(201)}`, height: 2200 },
    { name: '13-unlinked', path: '/admin/awards/edit', height: 1500, fill: [['Volunteer of the year', 'Coach’s MVP']], click: ['Voters', 'Chosen squads and teams', 'Mixed Open Squad', 'Mixed Open A', 'A winner for each', 'Voters', 'Ballot', 'After every match'], scroll: 700 },
    { name: '14-age-limit', path: '/admin/awards/edit', height: 1700, fill: [['Volunteer of the year', 'Rising star']], click: ['Age restricted', 'Set ages', 'A day I choose'], then: { fill: [['e.g. 16', '16'], ['e.g. 21', '21']], click: ['15'] }, scroll: 500 },
    { name: '15-rising-star', path: `/admin/awards/${uuid(206)}`, height: 844 },
    { name: '8-mvp-results', path: `/admin/awards/${uuid(201)}`, height: 1500 },
    { name: '9-fixtures', path: '/admin/fixtures', height: 1300 },
    { name: '10-playhq-lookup', path: '/admin/fixtures', height: 1500, fill: [['https://www.playhq.com/netball-australia/org/…', 'https://www.playhq.com/netball-australia/org/australian-mens-and-mixed-netball-association/australian-championships-summer-202526/ec69e46d']], click: ['Look up'], then: { fill: [['Type part of a team name', 'WA Open']], click: ['WA Open Mixed', 'Mixed Open A'] } },
  ],
}[mode];

export const shots = process.env.GUIDE
  ? prShots.filter((s) => guideNames[s.name]).map((s) => ({ ...s, name: guideNames[s.name], height: 700 }))
  : prShots;
