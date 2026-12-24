SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(12, 'Awards', 'Setting up a vote,<br>and the results',
    'How to set up a club award in six steps, and read its results.'),
  {
    name: 'Six steps',
    html: hdr('Season', 'New award', role('dana')) + flag('If your club uses Awards', 0) + body(stack(
      point('1', 'The award', 'name, description and season', 'var(--app-accent)', 0) +
      point('2', 'Who votes', 'the whole club, or chosen squads and teams', '#2274A5', 1) +
      point('3', 'Who can be voted for', 'athletes, coaches, anyone, or names you list', '#4ADE80', 2) +
      point('4', 'How they vote', 'one vote, 3-2-1 or 5-4-3-2-1', '#F472B6', 3) +
      point('5', 'When', 'voting opens and closes', '#94A3B8', 4)), 380),
    captions: [
      'Open **Awards** under **Season** and tap **New award**. Step one: the name, and a description of what voters should think about.',
      'Who votes: the whole club, or chosen squads and teams, with one winner or a winner for each. Parents and guardians don’t vote.',
      'Who can be voted for: athletes, coaches, any member, or names you list, such as umpires. You can set an age range, such as for a Rising Star award.',
      'How they vote: one vote, 3-2-1 or 5-4-3-2-1. An award with a winner for each team can be voted after every match, using the PlayHQ fixtures.',
      'When voting opens and closes. Step six reads it all back: tap **Save award**.',
    ],
  },
  {
    name: 'Results',
    html: hdr('Season', 'Standings and results') + body(stack(
      point('📊', 'Standings', 'for each squad or team, and how many voted', '#2274A5', 0) +
      point('🔒', 'Fixed once voting starts', 'only names, dates and descriptions change', 'var(--app-accent)', 1) +
      point('⧉', 'Duplicate', 'run it again next season', '#4ADE80', 2)), 400),
    captions: [
      'Open an award to see its standings and how many have voted. Once voting closes, **Full results report** saves the result as a PDF.',
      'Once anyone has voted, only the name, description, closing dates and listed names can change.',
      '**Duplicate** sets up the same award for next season.',
    ],
  },
  end(['Six steps to a new award', 'Match votes use PlayHQ fixtures', 'Save the full results as a PDF'], 'Integrity training and KPI reviews'),
];
