// Process guide 3: athletes register their interest, and phase 1 is their own lower level games (Matt, 28 December 2026).
STAGES = ['Interest', 'Phase 1', 'Squad', 'Phase 2', 'Teams', 'Report'];
SERIES.label = 'Process guide'; SERIES.total = 3;
const LIST = [['interest', 0], ['joinSquad', 0], ['open', 1], ['guest', 1], ['criteria', 1], ['observe', 1], ['sign', 1], ['share', 1], ['another', 1],
  ['discuss', 2, 'the squad is chosen'], ['cut', 2], ['fitness', 3], ['match', 3],
  ['discuss', 4, 'the teams are chosen'], ['propose', 4], ['agree', 4], ['audit', 4], ['confirm', 4], ['report', 5]];
const SCENES = [
  title(3, 'Selections from expressions of interest', 'Athletes are watched in the<br>games they already play',
    'Selections from expressions of interest. Athletes are watched in the games they already play.'),
  { name: 'No trial day',
    html: phead(-1, 'Before we start', 'No trial day') + plines([
      ['This is one way a club could run its selections. Yours may do it differently', '0'],
      ['Athletes say they’d like to be considered, while they play in a lower level competition', '1'],
      ['Selectors watch them there, over one or more rounds. Together, those rounds are phase 1', '2'],
      ['Everyone hears how they went after each round, and nobody is cut until phase 1 ends', '3'],
    ], 420),
    captions: [
      'This is one way a club could run its selections. Yours may do it differently.',
      'There is no trial day. Athletes say they would like to be considered, while they play in a lower level competition.',
      'Selectors watch them there, in person or on video, over one or more rounds. Together, those rounds are phase 1.',
      'Every athlete hears how they went after each round, and nobody is cut until phase 1 is over.',
    ] },
  wholeProcess([
    ['Interest', 'Register in PlayHQ, then join one squad in the app'],
    ['Phase 1', 'Watched in their own games, with feedback after each round'],
    ['Squad', 'The selectors meet, and the squad is chosen'],
    ['Phase 2', 'Fitness testing and match play'],
    ['Teams', 'Proposed, agreed, checked by an auditor, then named'],
    ['Report', 'The committee sees how it was all done'],
  ], [
    'There are six stages. The bar along the top always shows which one you are in.',
    'For every step, this guide says what happens, who does it, who can see it, and what is kept. Then it shows the step in the app.',
  ]),
  ...steps(LIST, EOI).map(eoiShots),
  end(['Athletes are watched in <b>their own games</b>', 'Everyone hears how they went <b>after every round</b>',
    'Nobody is cut until <b>phase 1 ends</b>', 'The selectors say if they <b>agree</b>, and an auditor <b>checks</b>'], ''),
];
