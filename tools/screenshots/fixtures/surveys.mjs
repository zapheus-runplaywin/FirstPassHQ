// Surveys. MODE=home|answer|answered|new|list|results|hidden|named|guardian.
// home: an athlete's home with the survey to-do and Surveys card.
// answer: an athlete under 18 answering an anonymous survey (height 2200).
// answered: the same after sending. new: a committee member making a survey
// (height 2600). list: the committee's All surveys. results: a closed
// anonymous survey's results (height 2200). hidden: an open anonymous survey's
// results. named: a named survey's results with who hasn't answered.
// guardian: a parent's copy of their child's named survey. coachnew: a
// head coach sending a one-question poll to their squad (height 1900).
// coachlist: the coach's My groups, with a captain's poll. captainnew: an
// athlete captain sending a poll to their squad (height 1700). download: a
// closed anonymous survey's results scrolled to the download buttons.
// waiting: a coach's named poll that everyone must answer, waiting for the
// rest (with Close now and see results). teamresults: an athlete's view of a
// coach's poll whose totals were shared with the squad.
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'home';
const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-01-01T00:00:00Z', status: 'approved', extra_roles: [], wwcc_number: null, wwcc_expires_on: null, stood_down_at: null, date_of_birth: null, preferred_name: null, title: null, head_physio: false };
const now = Date.now();
const ago = (days) => new Date(now - days * 86400000).toISOString();
const dob = (years) => { const d = new Date(now - years * 365.25 * 86400000); return d.toISOString().slice(0, 10); };
const people = {
  athlete: { ...base, id: uuid(10), email: 'mia@example.com', full_name: 'Mia Lopez', role: 'athlete', date_of_birth: dob(15) },
  committee: { ...base, id: uuid(3), email: 'kim@example.com', full_name: 'Kim Walsh', role: 'committee', title: 'Secretary', wwcc_number: 'WWC0100003', wwcc_expires_on: '2028-03-01' },
  guardian: { ...base, id: uuid(20), email: 'pat@example.com', full_name: 'Pat Lopez', role: 'guardian' },
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach', wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-03-01' },
};
const who = ['home', 'answer', 'answered', 'captainnew', 'teamresults'].includes(mode) ? 'athlete' : mode === 'guardian' ? 'guardian' : mode.startsWith('coach') || mode === 'waiting' ? 'coach' : 'committee';
const me = people[who];
export const user = { id: me.id, email: me.email };

const openSquad = { id: uuid(101), name: '17 & Under Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null };
// Captains are per team only (#253): the captain's poll goes to her team, 17 & Under A.
const u17Team = { id: uuid(111), name: '17 & Under A', sort_order: 1, kind: 'team', season: 2026, squad_id: uuid(101) };
const teams = [openSquad, u17Team, { id: uuid(102), name: 'Open Squad', sort_order: 2, kind: 'squad', season: 2026, squad_id: null }, { id: uuid(103), name: 'Mixed Open Squad', sort_order: 3, kind: 'squad', season: 2026, squad_id: null }];
const memberships = who === 'athlete' ? [{ team_role: 'athlete', coach_title: null, selection: null, team: openSquad }, { team_role: 'athlete', coach_title: null, selection: 'touring', team: u17Team }]
  : who === 'coach' ? [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: openSquad }, { team_role: 'coach', coach_title: 'head_coach', selection: null, team: u17Team }] : [];

const q = (n, o) => ({ id: uuid(500 + n), required: true, options: null, rating_max: null, ...o });
const seasonQuestions = [
  q(1, { kind: 'rating', prompt: 'How much did you enjoy this season?', rating_max: 5 }),
  q(2, { kind: 'choice', prompt: 'Which training night suits you best?', options: ['Tuesday', 'Wednesday', 'Thursday'] }),
  q(3, { kind: 'multi_choice', prompt: 'What would you like more of?', options: ['Match play', 'Skills drills', 'Fitness', 'Team social events'], required: false }),
  q(4, { kind: 'text', prompt: 'Anything else you’d like the committee to know?', required: false }),
];
const kitQuestions = [q(11, { kind: 'choice', prompt: 'Training top size', options: ['XS', 'S', 'M', 'L', 'XL'] }), q(12, { kind: 'text', prompt: 'Name to print on the back', required: false })];

const pollQuestion = q(21, { kind: 'choice', prompt: 'Can you come to an extra session on Friday at 6 pm?', options: ['Yes', 'No'] });
const survey = (o) => ({ id: uuid(401), title: 'End of season survey', intro: 'Help us plan next season. It takes about two minutes.', identity: 'anonymous', audience: 'club', audience_role: null, audience_label: null, opens_at: ago(3), closes_at: ago(-11), created_by: people.committee.id, created_by_name: 'Kim Walsh', created_at: ago(3), sent_as: 'committee', share_with_committee: false, share_with_admins: false, everyone_answers: false, results_at_percent: null, results_to_group: false, from_child: false, is_open: true, is_scheduled: false, is_recipient: true, for_child_names: null, can_answer: true, responded: false, questions: seasonQuestions, my_answers: null, children: [], ...o });
const answered = mode === 'answered';
const detail = {
  athlete: mode === 'teamresults'
    ? survey({ id: uuid(405), title: 'Extra session on Friday?', intro: null, identity: 'named', audience: 'group', audience_label: '17 & Under Squad', created_by: people.coach.id, created_by_name: 'Cam Roberts', sent_as: 'leader', results_to_group: true, questions: [pollQuestion], can_answer: false, responded: true, my_answers: [{ question_id: pollQuestion.id, choices: [0], rating: null, text: null }] })
    : survey({ can_answer: !answered, responded: answered }),
  committee: survey({ is_recipient: false, can_answer: false }),
  guardian: survey({ id: uuid(402), title: 'Kit sizes', intro: 'For the new training tops.', identity: 'named', audience: 'group', audience_label: '17 & Under Squad', questions: kitQuestions, for_child_names: ['Mia Lopez'], can_answer: false, children: [{ name: 'Mia Lopez', responded: true, answers: [{ question_id: uuid(511), choices: [2], rating: null, text: null }, { question_id: uuid(512), choices: null, rating: null, text: 'MIA' }] }] }),
}[who];

const my = [
  { id: uuid(401), title: 'End of season survey', identity: 'anonymous', opens_at: ago(3), closes_at: ago(-11), created_by_name: 'Kim Walsh', for_child_names: null, responded: answered, is_open: true },
  { id: uuid(403), title: 'Training times', identity: 'optional', opens_at: ago(40), closes_at: ago(26), created_by_name: 'Kim Walsh', for_child_names: null, responded: true, is_open: false },
];
const managed = [
  { id: uuid(401), title: 'End of season survey', identity: 'anonymous', audience: 'club', audience_role: null, audience_label: null, opens_at: ago(3), closes_at: ago(-11), created_by: people.committee.id, created_by_name: 'Kim Walsh', sent_to: 86, answered: 41, sent_as: 'committee', share_with_committee: false, share_with_admins: false, status: 'open' },
  { id: uuid(402), title: 'Kit sizes', identity: 'named', audience: 'group', audience_role: null, audience_label: '17 & Under Squad', opens_at: ago(6), closes_at: ago(-1), created_by: people.committee.id, created_by_name: 'Kim Walsh', sent_to: 14, answered: 11, sent_as: 'committee', share_with_committee: false, share_with_admins: false, status: 'open' },
  { id: uuid(404), title: 'Coaches’ planning day', identity: 'optional', audience: 'role', audience_role: 'coach', audience_label: null, opens_at: ago(-2), closes_at: ago(-9), created_by: uuid(1), created_by_name: 'Sam Taylor', sent_to: 12, answered: 0, sent_as: 'committee', share_with_committee: false, share_with_admins: false, status: 'scheduled' },
  { id: uuid(403), title: 'Training times', identity: 'optional', audience: 'club', audience_role: null, audience_label: null, opens_at: ago(40), closes_at: ago(26), created_by: people.committee.id, created_by_name: 'Kim Walsh', sent_to: 84, answered: 52, sent_as: 'committee', share_with_committee: false, share_with_admins: false, status: 'closed' },
];
const summary = { id: uuid(401), title: 'End of season survey', identity: 'anonymous', audience: 'club', audience_role: null, audience_label: null, opens_at: ago(17), closes_at: ago(3), created_by_name: 'Kim Walsh', sent_as: 'committee', everyone_answers: false, results_at_percent: null, results_to_group: false };
const results = {
  results: { survey: summary, can_export: true, sent_to: 86, answered: 41, hidden: false, wait: null, closed: true, can_close: false, min_responses: 3, respondents: [], waiting: [], questions: [
    { ...seasonQuestions[0], answered: 41, counts: [1, 2, 6, 15, 17], average: 4.1, texts: null },
    { ...seasonQuestions[1], answered: 41, counts: [19, 7, 15], average: null, texts: null },
    { ...seasonQuestions[2], answered: 33, counts: [24, 12, 9, 18], average: null, texts: null },
    { ...seasonQuestions[3], answered: 4, counts: null, average: null, texts: [
      { text: 'Can we have a parents’ info night before the season starts?', name: null },
      { text: 'Loved the new coaches this year.', name: null },
      { text: 'More court time for the younger squads please.', name: null },
      { text: 'Thursday clashes with school sport for some of us.', name: null },
    ] },
  ] },
  hidden: { survey: { ...summary, closes_at: ago(-11) }, can_export: false, sent_to: 86, answered: 41, hidden: true, wait: 'closing', closed: false, can_close: true, min_responses: 3, respondents: [], waiting: [], questions: [] },
  waiting: { survey: { ...summary, id: uuid(405), title: 'Extra session on Friday?', identity: 'named', audience: 'group', audience_label: '17 & Under Squad', created_by_name: 'Cam Roberts', sent_as: 'leader', everyone_answers: true, results_to_group: true, closes_at: ago(-2) }, can_export: false, sent_to: 14, answered: 9, hidden: true, wait: 'everyone', closed: false, can_close: true, min_responses: 3, questions: [], respondents: [], waiting: ['Ava Wilson', 'Jess Brown', 'Noah Smith', 'Ruby Chen', 'Zoe Martin'] },
  named: { survey: { ...summary, id: uuid(402), title: 'Kit sizes', identity: 'named' }, can_export: true, sent_to: 14, answered: 11, hidden: false, wait: null, closed: false, can_close: true, min_responses: 3, questions: [
    { ...kitQuestions[0], answered: 11, counts: [1, 3, 4, 2, 1], average: null, texts: null },
    { ...kitQuestions[1], answered: 3, counts: null, average: null, texts: [{ text: 'MIA', name: 'Mia Lopez' }, { text: 'NGUYEN', name: 'Alex Nguyen' }, { text: 'TJ', name: 'Taylor James' }] },
  ], respondents: [
    { name: 'Alex Nguyen', submitted_at: ago(2), answers: [{ question_id: uuid(511), choices: [1], rating: null, text: null }, { question_id: uuid(512), choices: null, rating: null, text: 'NGUYEN' }] },
    { name: 'Mia Lopez', submitted_at: ago(1), answers: [{ question_id: uuid(511), choices: [2], rating: null, text: null }, { question_id: uuid(512), choices: null, rating: null, text: 'MIA' }] },
  ], waiting: ['Jess Brown', 'Noah Smith', 'Ruby Chen'] },
}[mode === 'download' ? 'results' : mode];

export function handle({ path, body }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return teams;
  if (['calendars', 'fixtures', 'message_recipients', 'personal_tasks', 'guardianships'].includes(table)) return [];
  if (table === 'rpc/my_surveys') return who === 'guardian' ? [{ ...my[0], id: uuid(402), title: 'Kit sizes', identity: 'named', for_child_names: ['Mia Lopez'], responded: false }] : who === 'athlete' ? my : [];
  if (table === 'team_captains') return mode === 'captainnew' ? [{ team_id: u17Team.id, profile_id: me.id, captain_role: 'captain' }] : [];
  if (table === 'rpc/manage_surveys') return who === 'coach' ? [
    { id: uuid(407), title: 'Team dinner night', identity: 'named', audience: 'group', audience_role: null, audience_label: '17 & Under A', opens_at: ago(0.2), closes_at: ago(-4), created_by: people.athlete.id, created_by_name: 'Mia Lopez', sent_to: 15, answered: 6, sent_as: 'captain', share_with_committee: false, share_with_admins: false, status: 'open' },
    { id: uuid(405), title: 'Extra session on Friday?', identity: 'named', audience: 'group', audience_role: null, audience_label: '17 & Under Squad', opens_at: ago(1), closes_at: ago(-2), created_by: people.coach.id, created_by_name: 'Cam Roberts', sent_to: 14, answered: 9, sent_as: 'leader', share_with_committee: false, share_with_admins: false, status: 'open' },
    { id: uuid(406), title: 'How did the camp go?', identity: 'anonymous', audience: 'group', audience_role: null, audience_label: '17 & Under Squad', opens_at: ago(20), closes_at: ago(13), created_by: people.coach.id, created_by_name: 'Cam Roberts', sent_to: 14, answered: 12, sent_as: 'leader', share_with_committee: true, share_with_admins: true, status: 'closed' },
  ] : who === 'athlete' ? [] : [managed[0], managed[1], { id: uuid(406), title: 'How did the camp go?', identity: 'anonymous', audience: 'group', audience_role: null, audience_label: '17 & Under Squad', opens_at: ago(20), closes_at: ago(13), created_by: people.coach.id, created_by_name: 'Cam Roberts', sent_to: 14, answered: 12, sent_as: 'leader', share_with_committee: true, share_with_admins: true, status: 'closed' }, managed[2], managed[3]];
  if (table === 'rpc/survey_detail' && mode === 'waiting') return survey({ id: uuid(405), title: 'Extra session on Friday?', intro: null, identity: 'named', audience: 'group', audience_label: '17 & Under Squad', created_by: people.coach.id, created_by_name: 'Cam Roberts', sent_as: 'leader', everyone_answers: true, results_to_group: true, questions: [pollQuestion], is_recipient: false, can_answer: false, can_see_results: true, can_close: true });
  if (table === 'rpc/survey_detail') return mode === 'named' ? survey({ id: uuid(402), title: 'Kit sizes', identity: 'named', questions: kitQuestions, is_recipient: false, can_answer: false }) : detail;
  if (table === 'rpc/survey_results') return results;
  if (table === 'rpc/survey_group_results') return { sent_to: 14, answered: 12, wait: null, closed: false, questions: [{ ...pollQuestion, answered: 12, counts: [9, 3], average: null }] };
  if (table === 'rpc/submit_survey_response') return null;
  if (table === 'rpc/my_child_consents') return who === 'guardian' ? [{ athlete_id: uuid(10), full_name: 'Mia Lopez', data: true, health: true, can_consent: true }] : [];
  return undefined;
}

export const shots = {
  home: [{ name: 'survey-home', path: '/', height: 1100 }],
  answer: [{ name: 'survey-answer', path: `/surveys/${uuid(401)}`, height: 1300, click: ['4', 'Thursday', 'Match play', 'Fitness'], then: { fill: [['Write your answer', 'More court time for the younger squads please.']] } }],
  answered: [{ name: 'survey-answered', path: `/surveys/${uuid(401)}`, height: 1400 }],
  new: [
    { name: 'survey-new', path: '/surveys/new', height: 700, fill: [['For example, End of season survey', 'Kit sizes']], click: ['Named', 'A squad or team'] },
    { name: 'survey-new-questions', path: '/surveys/new', height: 700, fill: [['For example, End of season survey', 'Kit sizes'], ['Write the question', 'Training top size']], click: ['Named', 'A squad or team'], then: { fill: [['Write a choice', 'Small']] }, to: 'Question 1' },
    { name: 'survey-new-results', path: '/surveys/new', height: 700, fill: [['For example, End of season survey', 'Kit sizes'], ['Write the question', 'Training top size']], click: ['Named', 'A squad or team'], then: { click: ['17 & Under Squad', 'Results and dates', '50% answered'], fill: [['Write a choice', 'Small']] }, to: 'Results and dates' },
  ],
  list: [{ name: 'surveys-list', path: '/surveys', height: 844 }],
  results: [{ name: 'survey-results', path: `/surveys/results?id=${uuid(401)}`, height: 1250 }],
  download: [{ name: 'survey-results-download', path: `/surveys/results?id=${uuid(401)}`, height: 1100, scroll: 3000 }],
  hidden: [{ name: 'survey-results-hidden', path: `/surveys/results?id=${uuid(401)}`, height: 844 }],
  named: [{ name: 'survey-results-named', path: `/surveys/results?id=${uuid(402)}`, height: 1700 }],
  coachnew: [{ name: 'survey-coach-new', path: '/surveys/new', height: 700, fill: [['For example, End of season survey', 'Extra session on Friday?'], ['Write the question', 'Can you come to an extra session on Friday at 6 pm?']], click: ['17 & Under Squad', 'Named'], then: { click: ['Results and dates', 'Everyone must answer', 'Yes, the totals'], fill: [['Write a choice', 'Yes']] }, to: 'Results and dates' }],
  waiting: [{ name: 'survey-results-waiting', path: `/surveys/results?id=${uuid(405)}`, height: 844 }],
  teamresults: [{ name: 'survey-team-results', path: `/surveys/${uuid(405)}`, height: 1000 }],
  coachlist: [{ name: 'surveys-coach-list', path: '/surveys', height: 844 }],
  captainnew: [{ name: 'survey-captain-new', path: '/surveys/new', height: 700, fill: [['For example, End of season survey', 'Team dinner night'], ['Write the question', 'Which nights can you come?']], click: ['Named', 'Several choices'], then: { click: ['Results and dates', 'Yes, the totals'], fill: [['Write a choice', 'Friday']] }, to: 'Results and dates' }],
  guardian: [{ name: 'survey-guardian', path: `/surveys/${uuid(402)}`, height: 1400 }],
}[mode];
