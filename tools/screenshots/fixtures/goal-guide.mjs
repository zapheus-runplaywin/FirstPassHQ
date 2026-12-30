// The game goals process guide (tools/videos, gg01): one made-up team's week, from Sunday's team goals to
// the next game. Every goal, comment and reflection is what the script says, so change the two together.
// PHASE says how far the week has got; MODE says whose phone it is. Dates are fixed: Round 6 is on
// Saturday 29 May 2027 at 10 am, with each shot's clock pinned to the moment it shows. Sample people only.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'jordan';
const phase = process.env.PHASE ?? 'sunday';
export const clubProfile = { ...thunderProfile, features: { goals: true, checkIns: false, surveys: false } };

const base = {
  playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false,
  rejection_reason: null, verified_at: '2027-01-12T00:00:00Z', status: 'approved', preferred_name: null, title: null,
  extra_roles: [], date_of_birth: null, wwcc_number: null, wwcc_expires_on: null,
};
// Each athlete: their goals for Round 6 by Wednesday, and their reflections waiting for a coach on Saturday.
const P = {
  jordan: [31, 'Jordan Reid', 'athlete', 2, 3], priya: [39, 'Priya Shah', 'athlete', 2, 2], ella: [41, 'Ella Brooks', 'athlete', 2, 2],
  mia: [32, 'Mia Chen', 'athlete', 1, 0], ava: [33, 'Ava Thompson', 'athlete', 2, 0], zoe: [34, 'Zoe Patel', 'athlete', 3, 2],
  ruby: [35, 'Ruby Nguyen', 'athlete', 0, 0], leah: [36, 'Leah Martin', 'athlete', 1, 0], holly: [37, 'Holly Grant', 'athlete', 0, 0],
  chloe: [38, 'Chloe Kim', 'athlete', 2, 0],
  casey: [11, 'Casey Doyle', 'coach'], alex: [12, 'Alex Carter', 'coach'], sam: [13, 'Sam Barker', 'manager'],
  dana: [1, 'Dana Wells', 'admin'], logan: [51, 'Logan Reid', 'guardian'],
};
const id = (k) => uuid(P[k][0]);
const name = (k) => P[k][1];
const me = {
  ...base, id: id(mode), email: `${mode}@example.com`, full_name: name(mode), role: P[mode][2],
  ...(P[mode][2] === 'athlete' ? { date_of_birth: '2010-08-14' } : mode === 'logan' ? {} : { wwcc_number: 'WWC100', wwcc_expires_on: '2029-01-01' }),
};
export const user = { id: me.id, email: me.email };

const squad = { id: uuid(101), name: '17 & Under Squad', sort_order: 1, kind: 'squad', season: 2027, squad_id: null, selections_completed_at: null };
const team = { id: uuid(102), name: '17 & Under', sort_order: 2, kind: 'team', season: 2027, squad_id: uuid(101), selections_completed_at: null };
const memberships = { athlete: [{ team_role: 'athlete', coach_title: null, selection: 'touring', team }], coach: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team }] }[me.role] ?? [];

// How far the week has got, in order.
const ORDER = ['sunday', 'onegoal', 'teamgoals', 'comment', 'own', 'oneown', 'wednesday', 'thursday', 'played', 'reflectedone', 'reflected', 'reviewedone', 'reviewed', 'commented', 'next'];
const reached = (p) => ORDER.indexOf(phase) >= ORDER.indexOf(p);

const NOW = { sunday: '23T18:00', onegoal: '23T18:05', teamgoals: '23T18:10', comment: '23T19:30', own: '24T17:00', oneown: '24T17:05', wednesday: '26T12:30', thursday: '27T20:15',
  played: '29T12:30', reflectedone: '29T12:35', reflected: '29T16:00', reviewedone: '29T16:10', reviewed: '29T16:20', commented: '29T17:30', next: '30T10:00' }[phase];
const now = `2027-05-${NOW}:00+08:00`;
const iso = (day, time) => new Date(`${day}T${time}:00+08:00`).toISOString();
const game = (n, day, round, opponent, court, counts) => ({
  fixture_id: uuid(200 + n), team_id: team.id, team_name: team.name, round_name: round, opponent, starts_at: iso(day, '10:00'), time_tbc: false,
  venue: 'Bayside Netball Centre', court: `Court ${court}`, is_home: true, goals_close_at: iso(day, '10:00'), played_at: iso(day, '11:30'),
  goal_count: counts[0], reflected_count: counts[1], comment_count: counts[2],
});
const own = reached('wednesday') ? 3 : reached('oneown') ? 1 : 0;
const G6 = game(6, '2027-05-29', 'Round 6', 'Comets', 4, [own, reached('reflected') ? own : phase === 'reflectedone' ? 1 : 0, reached('commented') ? 1 : 0]);
const G7 = game(7, '2027-06-05', 'Round 7', 'Harbour', 2, [0, 0, 0]);
const earlier = [
  game(5, '2027-05-22', 'Round 5', 'Rockets', 3, [2, 2, 1]), game(4, '2027-05-15', 'Round 4', 'Falcons', 1, [2, 2, 2]),
  game(3, '2027-05-08', 'Round 3', 'Breakers', 4, [2, 2, 1]), game(2, '2027-05-01', 'Round 2', 'Harbour', 2, [1, 1, 0]),
];
const next = reached('played') ? G7 : G6;
const past = reached('played') ? [G6, ...earlier] : earlier;

const goal = (n, who, body, extra = {}, coach = false) => ({
  id: uuid(n), athlete_id: id(who), fixture_id: G6.fixture_id, body, set_by: null, set_by_name: name(coach ? 'casey' : who), set_by_coach: coach,
  outcome: null, reflection: null, reflected_at: null, created_at: iso('2027-05-24', '17:00'), ...extra,
});
const TIRED = 'Good until the last quarter. I got tired and forced two long passes.';
const EDGE = goal(301, 'jordan', 'Be on the circle edge for every centre pass.', reached('reflectedone') ? { outcome: 'achieved' } : {});
const CARE = goal(302, 'jordan', 'No more than 4 turnovers.', reached('reflected') ? { outcome: 'partly', reflection: TIRED } : {});
const SHORT = goal(303, 'jordan', 'When the circle is crowded, take the short pass first.', reached('reflected') ? { outcome: 'partly', reflection: 'I did it early on. I stopped looking for it when I got tired.' } : {}, true);
const own6 = {
  jordan: phase === 'oneown' ? [EDGE] : phase === 'wednesday' && mode === 'casey' ? [EDGE, CARE] : reached('wednesday') ? [EDGE, CARE, SHORT] : [],
  ella: [goal(311, 'ella', 'Shoot better')],
  mia: [goal(321, 'mia', 'Win five turnovers in our defensive circle.')],
};
const goalsOf = (who, fixture) => (fixture === G6.fixture_id ? own6[Object.keys(P).find((k) => id(k) === who)] ?? [] : []);
const PRACTISE = 'You held the circle edge all day. The late passes were tired legs, so we’ll practise the short one at the end of training.';
const goalComments = reached('commented') ? [{ id: uuid(401), goal_id: CARE.id, author_id: id('casey'), author_name: name('casey'), body: PRACTISE, created_at: iso('2027-05-29', '17:00') }] : [];

const teamGoal = (n, body, extra = {}) => ({ id: uuid(n), fixture_id: G6.fixture_id, body, set_by_name: name('casey'), outcome: null, review: null, reviewed_by_name: null, created_at: iso('2027-05-23', '18:00'), ...extra });
const teamGoals = [
  ...(reached('onegoal') ? [teamGoal(601, 'Win the third quarter.', reached('reviewedone') ? { outcome: 'achieved', review: 'You talked from the first whistle, and we won it by three.', reviewed_by_name: name('casey') } : {})] : []),
  ...(reached('teamgoals') ? [teamGoal(602, 'Fewer than 15 turnovers.', reached('reviewed') ? { outcome: 'not_yet', review: 'We had 18, mostly long passes late. Short options at training on Tuesday.', reviewed_by_name: name('casey') } : {})] : []),
];
const QUIET = 'We went quiet after half time. I’ll call us in before we go back on.';
const teamComments = reached('own') || phase === 'commented' ? [{ id: uuid(701), goal_id: uuid(601), author_id: id('priya'), author_name: name('priya'), author_role: 'athlete', body: QUIET, created_at: iso('2027-05-23', '19:31') }] : [];

const teamGame = (g, isNext, count, reviewed) => ({
  team_id: team.id, team_name: team.name, team_kind: 'team', fixture_id: g.fixture_id, is_next: isNext, round_name: g.round_name, opponent: g.opponent,
  starts_at: g.starts_at, time_tbc: false, goals_close_at: g.goals_close_at, played_at: g.played_at, goal_count: count, reviewed_count: reviewed,
});
const reviewed = teamGoals.filter((g) => g.outcome).length;
const coachTeamGames = reached('played') ? [teamGame(G7, true, 0, 0), teamGame(G6, false, 2, reviewed)] : [teamGame(G6, true, teamGoals.length, 0), teamGame(earlier[0], false, 2, 2)];

const athletes = Object.keys(P).filter((k) => P[k][2] === 'athlete');
const board = athletes.map((k) => ({
  team_id: team.id, team_name: team.name, team_kind: 'team', athlete_id: id(k), athlete_name: name(k),
  next_fixture_id: next.fixture_id, next_label: `${next.round_name} v ${next.opponent}`, next_starts_at: next.starts_at,
  next_goal_count: reached('played') ? 0 : reached('wednesday') ? P[k][3] : 0, reflections_to_answer: reached('reflected') ? P[k][4] : 0,
}));
const roster = [
  ...['casey', 'alex'].map((k) => ({ profile_id: id(k), full_name: name(k), team_role: 'coach', coach_title: k === 'casey' ? 'head_coach' : 'assistant_coach', selection: null, temporary_until: null })),
  { profile_id: id('sam'), full_name: name('sam'), team_role: 'manager', coach_title: null, selection: null, temporary_until: null },
  ...athletes.map((k) => ({ profile_id: id(k), full_name: name(k), team_role: 'athlete', coach_title: null, selection: 'touring', temporary_until: null })),
];
// Jordan's figures from the game recorded in Vantage: the coaches' only.
const stats = { goals: 0, shots: 0, gains: 2, turnovers: 5, feeds: 17, offensiveRebounds: 0, defensiveRebounds: 0, minutes: 45, positions: ['WA'], netPoints: 6.5 };

// The competition as PlayHQ answers it.
const TEAMS = [['b1', 'Bayside 17U'], ['b2', 'Comets 17U'], ['b3', 'Rockets 17U'], ['b4', 'Harbour 17U'], ['b5', 'Falcons 17U'], ['b6', 'Breakers 17U']];
const side = (n) => ({ id: TEAMS[n][0], name: TEAMS[n][1] });
const rounds = [['2027-04-24', 4], ['2027-05-01', 3], ['2027-05-08', 5], ['2027-05-15', 4], ['2027-05-22', 2], ['2027-05-29', 1], ['2027-06-05', 3], ['2027-06-12', 5], ['2027-06-19', 2], ['2027-06-26', 1]];
const competition = {
  id: 'c17b2027', name: 'Metro Netball League · Winter 2027', teams: TEAMS.map(([tid, tname]) => ({ id: tid, name: tname, grade: '17 & Under' })),
  games: rounds.map(([date, other], i) => ({ id: `g${i + 1}`, date, time: '10:00:00', timezone: 'Australia/Perth', round: `Round ${i + 1}`, is_final: false, grade: '17 & Under', venue: 'Bayside Netball Centre', court: `Court ${(i % 4) + 1}`, status: 'UPCOMING', home: side(0), away: side(other) })),
};

export function handle({ path, params, body }) {
  if (path === '/functions/v1/game-stats') return { stats: mode === 'casey' && body.fixtureId === G6.fixture_id ? stats : null };
  if (path === '/functions/v1/playhq') return competition;
  const table = path.replace('/rest/v1/', '');
  const eq = (k) => (params.get(k) ?? '').replace('eq.', '');
  if (table === 'profiles') return params.get('status') ? [] : me;
  if (table === 'team_members') return mode === 'logan' ? [{ team_role: 'guardian', coach_title: null, selection: null, team }] : memberships;
  if (table === 'team_captains') return [{ team_id: team.id, profile_id: id('priya'), captain: 'captain', role: 'captain' }];
  if (table === 'club_captains') return [];
  if (table === 'rpc/is_club_captain') return false;
  if (table === 'guardianships') return mode === 'logan' ? [{ athlete_id: id('jordan'), athlete: { id: id('jordan'), full_name: name('jordan'), status: 'approved', date_of_birth: '2010-08-14' } }] : [];
  if (table === 'teams') return params.get('select') === 'season' ? [{ season: 2027 }] : [squad, team];
  if (['calendars', 'message_recipients', 'check_ins', 'playhq_seasons', 'rpc/visible_injuries', 'rpc/my_link_requests', 'rpc/my_no_app_child_requests', 'rpc/child_activity_new'].includes(table)) return [];
  if (table === 'rpc/my_medical_reviews') return [];
  if (table === 'rpc/my_child_consents') return [{ athlete_id: id('jordan'), full_name: name('jordan'), data: true, health: true, publish: true, can_consent: true }];
  if (table === 'rpc/admin_safety_todos') return [{ wwcc_missing: 0, wwcc_expiring: 0, minors_without_guardian: 0, turning_18: 0 }];
  if (table === 'rpc/my_athletes') return [{ profile_id: id('jordan'), full_name: name('jordan') }];
  // The team's games in the calendar.
  if (table === 'fixtures') return mode === 'dana' ? [] : [G6, G7].filter((g) => new Date(g.starts_at) > new Date(now)).map((g) => ({
    id: g.fixture_id, team_id: team.id, team_name: team.name, opponent: g.opponent, round_name: g.round_name, grade_name: '17 & Under', starts_at: g.starts_at, time_tbc: false,
    venue: g.venue, court: g.court, is_home: true, status: 'UPCOMING', team: { kind: 'team' },
  }));
  if (table === 'rpc/goal_next_game') return [next];
  if (table === 'rpc/goal_past_games') return past.slice(body.p_offset, body.p_offset + body.p_limit);
  if (table === 'rpc/goal_game') return [[G6, G7, ...earlier].find((g) => g.fixture_id === body.p_fixture_id)];
  if (table === 'rpc/goal_board') return board;
  if (table === 'rpc/coach_team_games') return me.role === 'coach' ? coachTeamGames : [];
  if (table === 'rpc/team_roster') return roster;
  if (table === 'game_goals') return goalsOf(eq('athlete_id'), eq('fixture_id'));
  if (table === 'game_goal_comments') return goalComments.filter((c) => (params.get('goal_id') ?? '').includes(c.goal_id));
  if (table === 'team_game_goals') return eq('fixture_id') === G6.fixture_id ? teamGoals : [];
  if (table === 'team_game_goal_comments') return teamComments.filter((c) => (params.get('goal_id') ?? '').includes(c.goal_id));
  return undefined;
}

const at = { clock: now, timezone: 'Australia/Perth', cachedClub: true };
const page = (who, g = G6, view = '') => `/goals/game?athlete=${id(who)}&fixture=${g.fixture_id}${mode === who ? '' : `&name=${encodeURIComponent(name(who))}`}${view}`;
const teamPage = `/goals/team?fixture=${G6.fixture_id}`;
const GOAL = 'For example, win 3 centre pass receives';
const TEAMGOAL = 'For example, win the third quarter';
const WHY = 'What worked, and what will you try next time?';
const REVIEW = 'What worked, and what to work on at training';
// The games go in before the season starts.
const BEFORE = '2027-04-12T10:00:00+08:00';
const LINK = 'https://www.playhq.com/netball-australia/org/metro-netball/winter-2027/c17b2027';

// Each is taken with the MODE and PHASE beside it in tools/videos/retake-goal-shots.sh.
export const shots = [
  { name: 'goal-lookup', path: '/admin/fixtures', height: 900, ...at, clock: BEFORE, fill: [['https://www.playhq.com/netball-australia/org/…', LINK]] },
  { name: 'goal-import', path: '/admin/fixtures', height: 1000, ...at, clock: BEFORE, fill: [['https://www.playhq.com/netball-australia/org/…', LINK]], click: ['Look up'],
    then: { fill: [['Type part of a team name', 'Bayside']], click: ['Bayside 17U'] }, last: { click: ['17 & Under'] } },
  { name: 'goal-todo-team', path: '/', height: 900, ...at },
  { name: 'goal-team-first', path: teamPage, height: 900, ...at, fill: [[TEAMGOAL, 'Win the third quarter.']] },
  { name: 'goal-team-second', path: teamPage, height: 1000, ...at, fill: [[TEAMGOAL, 'Fewer than 15 turnovers.']] },
  { name: 'goal-say', path: page('priya'), height: 1200, ...at },
  { name: 'goal-say-typed', path: page('priya'), height: 1200, ...at, click: ['Comment'], then: { fill: [['What you think, and what you’ll do to help', QUIET]] } },
  { name: 'goal-my-team', path: '/team', height: 900, ...at },
  { name: 'goal-own-first', path: page('jordan'), height: 1200, ...at, fill: [[GOAL, EDGE.body]] },
  { name: 'goal-own-second', path: page('jordan'), height: 1300, ...at, fill: [[GOAL, CARE.body]] },
  { name: 'goal-ella', path: page('ella'), height: 1200, ...at },
  { name: 'goal-ella-edit', path: page('ella'), height: 1400, ...at, click: ['Edit'], then: { fill: [['Goal', 'Set my feet before every shot, and shoot at 80 percent.']] } },
  { name: 'goal-people', path: '/team', height: 1300, ...at },
  { name: 'goal-athlete', path: `/goals/athlete/${id('jordan')}?name=Jordan%20Reid&team=${team.id}`, height: 900, ...at },
  { name: 'goal-coach-adds', path: page('jordan'), height: 1500, ...at, fill: [[GOAL, SHORT.body]] },
  { name: 'goal-mia-before', path: page('mia'), height: 1200, ...at },
  { name: 'goal-mia', path: page('mia'), height: 1400, ...at, click: ['Edit'], then: { fill: [['Goal', 'Watch their goal attack, and tell our defenders what I see at each break.']] } },
  { name: 'goal-todo-reflect', path: '/', height: 900, ...at },
  { name: 'goal-reflect-first', path: page('jordan'), height: 1500, ...at, click: ['Achieved'] },
  { name: 'goal-reflect-second', path: page('jordan'), height: 1900, ...at, then: { fill: [[WHY, TIRED, 1]], click: [['Partly', 1]] } },
  { name: 'goal-review-first', path: teamPage, height: 1200, ...at, click: ['Achieved'], then: { fill: [[REVIEW, 'You talked from the first whistle, and we won it by three.']] } },
  { name: 'goal-review-second', path: teamPage, height: 1700, ...at, then: { fill: [[REVIEW, 'We had 18, mostly long passes late. Short options at training on Tuesday.', 1]], click: [['Not yet', 1]] } },
  { name: 'goal-todo-comment', path: '/', height: 900, ...at },
  { name: 'goal-look', path: '/team', height: 1300, ...at },
  { name: 'goal-reflected', path: page('jordan'), height: 2300, ...at },
  { name: 'goal-comment', path: page('jordan'), height: 2300, ...at, then: { click: [['Comment on this goal', 1]] }, last: { fill: [['Feedback for the athlete', PRACTISE]] } },
  { name: 'goal-family', path: '/family', height: 900, ...at },
  { name: 'goal-child', path: `/child/${id('jordan')}?name=Jordan%20Reid`, height: 900, ...at },
  { name: 'goal-parent-games', path: `/goals/athlete/${id('jordan')}?name=Jordan%20Reid&view=guardian`, height: 1000, ...at },
  { name: 'goal-casey-said', path: page('jordan'), height: 2300, ...at },
  { name: 'goal-next-open', path: page('jordan', G7), height: 900, ...at },
  { name: 'goal-next', path: page('jordan', G7), height: 900, ...at, fill: [[GOAL, 'Short pass first in the last quarter.']] },
];
