// Game goals. MODE=athlete|reflect|coach|guardian. reflect, coach and guardian also show the athlete's own
// stats from the recorded game on the played game (the game-stats function); coaches get Net Points.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'athlete';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: null, status: 'approved', date_of_birth: '2009-03-14', wwcc_number: null, wwcc_expires_on: null };
const athlete = { ...base, id: uuid(10), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete' };
const me = mode === 'coach'
  ? { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach', date_of_birth: null, wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-03-01' }
  : mode === 'guardian'
    ? { ...base, id: uuid(3), email: 'jo@example.com', full_name: 'Jo Nguyen', role: 'guardian', date_of_birth: null }
    : athlete;
export const user = { id: me.id, email: me.email };

// PlayHQ games belong to teams, so goals live on a team's page.
const squad = { id: uuid(101), name: '17 & Under A', sort_order: 2, kind: 'team', season: 2026, squad_id: uuid(100), selections_completed_at: null };
const memberships = mode === 'guardian' ? [{ team_role: 'guardian', coach_title: null, selection: null, team: squad }]
  : [{ team_role: mode === 'coach' ? 'coach' : 'athlete', coach_title: mode === 'coach' ? 'head_coach' : null, selection: null, team: squad }];

const at = (days, hour) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d; };
const game = (id, round, opponent, start, counts = [0, 0, 0]) => ({
  fixture_id: uuid(id), team_id: squad.id, team_name: '17 & Under A', round_name: round, opponent, starts_at: start.toISOString(), time_tbc: false,
  venue: 'Matthews Netball Centre', court: `Court ${(id % 6) + 1}`, is_home: true,
  goals_close_at: start.toISOString(), played_at: new Date(start.getTime() + 90 * 60000).toISOString(),
  goal_count: counts[0], reflected_count: counts[1], comment_count: counts[2],
});
const next = game(206, 'Round 6', 'Swan Districts', at(2, 10), mode === 'athlete' ? [0, 0, 0] : [2, 0, 0]);
const opponents = ['Hawks', 'Kalamunda', 'Rockingham', 'Fremantle', 'Joondalup', 'Perth', 'Mandurah', 'Bunbury', 'Midland', 'Armadale', 'Wanneroo', 'Cockburn'];
const past = opponents.map((o, i) => game(205 - i, i < 5 ? `Round ${5 - i}` : `Practice match ${i - 4}`, o, at(-5 - i * 7, 10),
  i === 0 ? [3, mode === 'athlete' ? 0 : 2, 1] : i < 4 ? [2, 2, i % 2] : [0, 0, 0]));
const played = past[0];

const goal = (id, fixture, body, setBy, coach, extra = {}) => ({
  id: uuid(id), athlete_id: athlete.id, fixture_id: fixture.fixture_id, body, set_by: null, set_by_name: setBy, set_by_coach: coach,
  outcome: null, reflection: null, reflected_at: null, created_at: new Date().toISOString(), ...extra,
});
const goals = {
  [next.fixture_id]: mode === 'athlete' ? [] : [
    goal(301, next, 'Win at least 3 centre pass receives each quarter', 'Alex Nguyen', false),
    goal(302, next, 'Call for the ball early and hold space at the top of the circle', 'Cam Roberts', true),
  ],
  [played.fixture_id]: [
    goal(311, played, 'Stay on my feet in defence, no contact penalties', 'Alex Nguyen', false,
      mode === 'athlete' ? {} : { outcome: 'achieved', reflection: 'Only one contact all game, and that was in the first quarter.' }),
    goal(312, played, 'Shoot at 80% or better', 'Alex Nguyen', false,
      mode === 'athlete' ? {} : { outcome: 'partly', reflection: 'Started well (9 from 10) but rushed my shots in the last quarter, 14 from 20 overall.' }),
    goal(313, played, 'Talk to the circle defenders before every centre pass', 'Cam Roberts', true),
  ],
};
const comments = mode === 'athlete' ? [] : [
  { id: uuid(401), goal_id: uuid(311), author_id: uuid(2), author_name: 'Cam Roberts', body: 'Great discipline. You stayed patient and let the turnovers come.', created_at: new Date().toISOString() },
];

const board = [
  ['Alex Nguyen', 10, 2, mode === 'coach' ? 1 : 0],
  ['Priya Shah', 11, 3, 0],
  ['Tom Becker', 12, 0, 2],
  ['Mia Chen', 13, 1, 0],
  ['Jordan Park', 14, 0, 0],
].map(([name, n, count, waiting]) => ({
  team_id: squad.id, team_name: squad.name, team_kind: 'team', athlete_id: uuid(n), athlete_name: name,
  next_fixture_id: next.fixture_id, next_label: 'Round 6 v Swan Districts', next_starts_at: next.starts_at,
  next_goal_count: count, reflections_to_answer: waiting,
}));

const teamGoal = (id, fixture, body, extra = {}) => ({
  id: uuid(id), fixture_id: fixture.fixture_id, body, set_by_name: 'Cam Roberts', outcome: null, review: null,
  reviewed_by_name: null, created_at: new Date().toISOString(), ...extra,
});
const teamGoals = {
  [next.fixture_id]: [teamGoal(601, next, 'Win the third quarter'), teamGoal(602, next, 'Fewer than 10 turnovers')],
  [played.fixture_id]: [
    teamGoal(611, played, 'Keep them under 40 goals', { outcome: 'achieved', review: 'Held them to 38. Great pressure through the mid-court.', reviewed_by_name: 'Cam Roberts' }),
    teamGoal(612, played, 'Fewer than 10 turnovers', mode === 'coach' ? {} : { outcome: 'not_yet', review: '14 turnovers, mostly from long passes. Short options at training this week.', reviewed_by_name: 'Cam Roberts' }),
  ],
};
// Team members' comments on team goals (everyone in the team can comment).
const teamComment = (id, goalId, name, role, body, authorId = uuid(id)) => ({
  id: uuid(id), goal_id: uuid(goalId), author_id: authorId, author_name: name, author_role: role, body, created_at: new Date().toISOString(),
});
const teamComments = [
  teamComment(701, 601, 'Priya Shah', 'athlete', 'We faded in the third last week. Let’s start it the way we start the first.', uuid(11)),
  teamComment(702, 601, 'Cam Roberts', 'coach', 'Love it, Priya. Fresh legs on at the break.', uuid(2)),
  teamComment(711, 611, 'Alex Nguyen', 'athlete', 'Our mid-court pressure felt really good. Keen to keep that going.', athlete.id),
  teamComment(712, 612, 'Tom Becker', 'athlete', 'I threw a few long ones. I’ll look for the short pass first this week.', uuid(12)),
];
const teamGame = (g, isNext, count, reviewed) => ({
  team_id: squad.id, team_name: squad.name, team_kind: 'team', fixture_id: g.fixture_id, is_next: isNext,
  round_name: g.round_name, opponent: g.opponent, starts_at: g.starts_at, time_tbc: false,
  goals_close_at: g.goals_close_at, played_at: g.played_at, goal_count: count, reviewed_count: reviewed,
});
const coachTeamGames = [teamGame(next, true, 2, 0), teamGame(played, false, 2, 1)];

const roster = [
  { profile_id: uuid(2), full_name: 'Cam Roberts', team_role: 'coach', coach_title: 'head_coach', selection: null },
  ...board.map((row) => ({ profile_id: row.athlete_id, full_name: row.athlete_name, team_role: 'athlete', coach_title: null, selection: null })),
];

// The athlete's own figures for the played game, as the game-stats function answers.
const stats = { goals: 14, shots: 20, gains: 3, turnovers: 4, feeds: 9, offensiveRebounds: 2, defensiveRebounds: 0, minutes: 52.5, positions: ['GS', 'GA'] };

export function handle({ path, params, body }) {
  if (path === '/functions/v1/game-stats') {
    if (mode === 'athlete' || body.fixtureId !== played.fixture_id) return { stats: null };
    return { stats: mode === 'coach' ? { ...stats, netPoints: 11.5 } : stats };
  }
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return params.get('status') ? [] : me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return [squad];
  if (table === 'calendars') return [];
  if (table === 'fixtures') return [];
  if (table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'check_ins') return [];
  if (table === 'rpc/my_athletes') return [{ profile_id: athlete.id, full_name: athlete.full_name }];
  if (table === 'rpc/goal_next_game') return [next];
  if (table === 'rpc/goal_past_games') return past.slice(body.p_offset, body.p_offset + body.p_limit);
  if (table === 'rpc/goal_game') return [[next, ...past].find((g) => g.fixture_id === body.p_fixture_id)];
  if (table === 'rpc/goal_board') return board;
  if (table === 'game_goals') return goals[(params.get('fixture_id') ?? '').replace('eq.', '')] ?? [];
  if (table === 'game_goal_comments') return comments;
  if (table === 'team_game_goal_comments') return teamComments.filter((c) => (params.get('goal_id') ?? '').includes(c.goal_id));
  if (table === 'team_game_goals') return teamGoals[(params.get('fixture_id') ?? '').replace('eq.', '')] ?? [];
  if (table === 'rpc/team_roster') return roster;
  if (table === 'rpc/coach_team_games') return mode === 'coach' ? coachTeamGames : [];
  return undefined;
}

const nextPath = `/goals/game?athlete=${athlete.id}&fixture=${next.fixture_id}`;
const playedPath = `/goals/game?athlete=${athlete.id}&fixture=${played.fixture_id}`;
export const shots = {
  athlete: [
    { name: '1-athlete-home', path: '/', height: 844 },
    { name: '2-athlete-team', path: `/team/${squad.id}`, height: 1400 },
    { name: '3-set-goals', path: nextPath, height: 700, to: 'Personal goals', fill: [['For example, win 3 centre pass receives', 'Win at least 3 centre pass receives each quarter']] },
    { name: '4-reflect', path: playedPath, height: 2000 },
    { name: '16-team-goal-comment', path: nextPath, height: 1400, click: ['Comment'], then: { fill: [['What you think, and what you’ll do to help', 'I’ll talk to the centre court early every quarter']] } },
  ],
  reflect: [
    { name: '5-next-game-goals', path: nextPath, height: 1100 },
    { name: '6-reflected', path: playedPath, height: 2900 },
  ],
  coach: [
    { name: '7-coach-home', path: '/', height: 844 },
    { name: '8-coach-team', path: `/team/${squad.id}`, height: 1300 },
    { name: '9-coach-comment', path: `${playedPath}&name=Alex%20Nguyen`, height: 2300 },
    { name: '12-team-goals-open', path: `/goals/team?fixture=${next.fixture_id}`, height: 1000 },
    { name: '13-team-goals-review', path: `/goals/team?fixture=${played.fixture_id}`, height: 1600 },
  ],
  guardian: [
    { name: '10-guardian-home', path: '/', height: 1100 },
    { name: '11-guardian-athlete', path: `/goals/athlete/${athlete.id}?name=Alex%20Nguyen&view=guardian`, height: 1400 },
    // Guardians only read goals and reflections (Matt, 2026-10-09).
    { name: '14-guardian-next-game', path: `${nextPath}&name=Alex%20Nguyen&view=guardian`, height: 1100 },
    { name: '15-guardian-played-game', path: `${playedPath}&name=Alex%20Nguyen&view=guardian`, height: 2000 },
  ],
}[mode];
