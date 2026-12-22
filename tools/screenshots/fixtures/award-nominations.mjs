// Award nominations and score cards (AWD-8, AWD-9, 13 December 2026).
// MODE=athlete|minor|coach|admin. The club, teams and awards of awards.mjs.
// node shoot.mjs fixtures/award-nominations.mjs <outDir>; GUIDE=1 names them as the guide uses them.
const mode = process.env.MODE ?? 'athlete';
process.env.MODE = mode === 'minor' ? 'athlete' : mode;
const awards = await import('./awards.mjs');
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const inDays = (d, h = 21) => { const t = new Date(); t.setDate(t.getDate() + d); t.setHours(h, 0, 0, 0); return t.toISOString(); };
const dayLabel = (d) => { const t = new Date(); t.setDate(t.getDate() + d); return t.toDateString(); };

export const user = awards.user;
const minor = mode === 'minor';

const nominationAward = {
  id: uuid(210), season: 2026, name: 'Club person of the year', description: 'Who gave the most to the club this year, on and off court?',
  opens_at: inDays(8, 0), closes_at: inDays(30), club_wide: true, per_group: false, voter_roles: ['member'], nominees: 'members',
  points: [1], by_match: false, match_vote_hours: 48, preseason_weight: 0, preseason_closes_at: null, annual: true, copied_from: null,
  nominee_min_age: null, nominee_max_age: null, nominee_age_on: null, nominations_close_at: inDays(7, 23), nominations_each: 2, score_max: null,
  award_groups: [], award_candidates: [],
};
const scoreAward = {
  ...nominationAward, id: uuid(211), name: 'Best and fairest', description: 'Coaches score every athlete after each match.',
  opens_at: null, closes_at: inDays(170), club_wide: false, per_group: true, voter_roles: ['coach'], nominees: 'athletes', by_match: true,
  nominations_close_at: null, nominations_each: 1, score_max: 10, award_groups: [{ team_id: uuid(102) }],
};

const nominationSlots = mode === 'athlete' || minor
  ? [{ award_id: uuid(210), award_name: 'Club person of the year', description: nominationAward.description, nominees: 'members', team_id: null, team_name: null, closes_at: inDays(7, 23), nominations_each: 2, nominated: 0 }]
  : [];
const scoreSlot = { award_id: uuid(211), award_name: 'Best and fairest', description: scoreAward.description, points: [1], nominees: 'athletes', team_id: uuid(102), team_name: 'Mixed Open A', fixture_id: uuid(301), fixture_label: 'Round 3 v Rockets', preseason: false, closes_at: inDays(1, 21), voted: false };

const people = ['Priya Shah', 'Tom Becker', 'Lena Ortiz', 'Sam Lee', 'Mia Chen', 'Jordan Park'];
const choices = people.map((name, i) => ({ id: uuid(20 + i), is_candidate: false, name, nominated: false, reason: null })).sort((a, b) => a.name.localeCompare(b.name));
const nominees = choices.map(({ id, is_candidate, name }) => ({ id, is_candidate, name }));
const nominations = [
  { team_id: null, team_name: null, nominee_key: uuid(20), is_candidate: false, nominee_name: 'Priya Shah', nominations: 6, reasons: ['Ran the canteen at every home game', 'Coached the juniors on Saturdays'], removed: false },
  { team_id: null, team_name: null, nominee_key: uuid(22), is_candidate: false, nominee_name: 'Lena Ortiz', nominations: 3, reasons: ['Set up the new uniform order'], removed: false },
  { team_id: null, team_name: null, nominee_key: uuid(23), is_candidate: false, nominee_name: 'Sam Lee', nominations: 1, reasons: [], removed: true },
];

export function handle(req) {
  const table = req.path.replace('/rest/v1/', '');
  if (table === 'profiles' && minor && !req.params.get('status')) {
    const me = awards.handle(req);
    return { ...me, date_of_birth: '2011-03-02', under_17: true };
  }
  if (table === 'rpc/award_nomination_slots') return nominationSlots;
  if (table === 'rpc/award_nomination_choices') return choices;
  if (table === 'rpc/admin_award_nominations') return nominations;
  if (table === 'rpc/award_slots') return mode === 'coach' ? [scoreSlot, ...awards.handle(req)] : awards.handle(req);
  if (table === 'rpc/award_nominees' && mode === 'coach') return nominees;
  if (table === 'rpc/award_results' && mode === 'admin') return [];
  if (table === 'rpc/award_turnout' && mode === 'admin') return [];
  if (table === 'awards') {
    const id = req.params.get('id')?.replace('eq.', '');
    if (id === uuid(210)) return nominationAward;
    if (id === uuid(211)) return scoreAward;
    const ids = req.params.get('id')?.match(/^in\.\((.*)\)$/)?.[1].split(',');
    if (ids) return [nominationAward, scoreAward].filter((a) => ids.includes(a.id)).map((a) => ({ id: a.id, score_max: a.score_max }));
  }
  return awards.handle(req);
}

const name = [['Volunteer of the year', 'Club person of the year']];
const prShots = {
  athlete: [
    { name: 'awards-nominations', path: '/awards', height: 844 },
    { name: 'award-nominate', path: `/awards/nominate?award=${uuid(210)}&team=`, height: 1000, click: ['Priya Shah'], then: { fill: [['A line for the admins', 'Ran the canteen at every home game']] } },
  ],
  minor: [
    { name: 'award-nominate-under-18', path: `/awards/nominate?award=${uuid(210)}&team=`, height: 900, click: ['Priya Shah', 'Lena Ortiz'] },
  ],
  coach: [
    { name: 'award-score-card', path: `/awards/vote?award=${uuid(211)}&team=${uuid(102)}&fixture=${uuid(301)}&preseason=`, height: 1100, then: { press: ['Score 8', 'Score 6', 'Score 9'] } },
  ],
  admin: [
    { name: 'award-nominations-step', path: '/admin/awards/edit', height: 1300, fill: name, click: ['Next', 'Next', 'Nominations first', 'Up to 2'] },
    { name: 'award-nominations-dates', path: '/admin/awards/edit', height: 1300, fill: name, click: ['Next', 'Next', 'Nominations first', 'Up to 2', 'Next', 'Next'], then: { press: ['Nominations close', dayLabel(7)] } },
    { name: 'award-score-card-step', path: '/admin/awards/edit', height: 1300, fill: [['Volunteer of the year', 'Best and fairest']], click: ['Next', 'Chosen squads and teams', 'Mixed Open A', 'A winner for each', 'Coaches', 'Next', 'Next', 'Score card', 'After every match'] },
    { name: 'admin-award-nominations', path: `/admin/awards/${uuid(210)}`, height: 1300 },
  ],
}[mode];

export const shots = prShots;
