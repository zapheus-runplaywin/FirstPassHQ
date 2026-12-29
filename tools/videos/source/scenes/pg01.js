// Process guide 1: selections run in the app from the first trial date (Matt, 27 December 2026).
STAGES = ['Set up', 'Phase 1', 'Squad', 'Phase 2', 'Teams', 'Report'];
SERIES.label = 'Process guide'; SERIES.total = 3;
const LIST = [['registerEoi', 0], ['open', 0], ['guest', 0], ['criteria', 0], ['observe', 1], ['sign', 1], ['share', 1], ['discuss', 2, 'the squad is chosen'], ['cut', 2],
  ['fitness', 3], ['match', 3], ['discuss', 4, 'the teams are chosen'], ['propose', 4], ['agree', 4], ['audit', 4], ['confirm', 4], ['report', 5]];
const all = steps(LIST);
const at4 = all.findIndex((s) => s.name === STEP.sign.title);
const SCENES = [
  title(1, 'How selections work', 'Run in the app from<br>the first trial date',
    'How selections work, when they run in the app from the first trial date.'),
  { name: 'One way to run it',
    html: phead(-1, 'Before we start', 'One way to run it') + plines([
      ['This is one way a club could run its selections. Yours may do it differently', '0'],
      ['Your trial dates can be your phase 1 rounds. One trial date is one round', '1'],
      ['Everyone hears how they went after each round, and nobody is cut until phase 1 ends', '2'],
    ], 420),
    captions: [
      'This is one way a club could run its selections. Yours may do it differently.',
      'It starts from something most people know: a set of trial dates. Here, each trial date is one round, and together they are phase 1.',
      'Every athlete hears how they went after each round, and nobody is cut until phase 1 is over.',
    ] },
  wholeProcess([
    ['Set up', 'Dates, criteria and selectors, agreed before anyone is watched'],
    ['Phase 1', 'Trial dates, with feedback after each one'],
    ['Squad', 'The selectors meet, and the squad is chosen'],
    ['Phase 2', 'Fitness testing and match play'],
    ['Teams', 'Proposed, agreed, checked by an auditor, then named'],
    ['Report', 'The committee sees how it was all done'],
  ], [
    'There are six stages. The bar along the top always shows which one you are in.',
    'For every step, this guide says what happens, who does it, who can see it, and what is kept. Then it shows the step in the app.',
  ]),
  ...all.slice(0, at4),
  { name: 'No trial date? The same steps',
    html: phead(1, 'Phase 1 · Another way', 'No trial date? The same steps') + plines([
      ['Athletes register their interest while they play in a lower level competition', '0'],
      ['Selectors watch them in their own games, in person or on video', '1'],
      ['The round’s first and last day are set around those games', '2'],
      ['Everything else stays the same. The third guide shows it all', '3'],
    ], 420),
    captions: [
      'A club can also do this without a trial date. Athletes register their interest while they play in a lower level competition.',
      'Selectors watch them in their own games, in person or on video.',
      'The round’s first and last day are set around those games, instead of around a trial.',
      'Everything else stays the same. The third guide shows this way from start to finish.',
    ] },
  ...all.slice(at4),
  end(['Everyone knows the dates and the criteria <b>first</b>', 'Each selector writes and signs <b>on their own</b>',
    'Every athlete <b>hears how they went</b>', 'The selectors say if they <b>agree</b>, and an auditor <b>checks</b>'], 'Selections after your trials'),
];
