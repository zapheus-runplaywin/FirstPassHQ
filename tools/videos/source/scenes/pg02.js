// Process guide 2: trials outside the app are phase 1, and the app starts with the squad (Matt, 27 December 2026).
STAGES = ['Trials', 'Squad', 'Set up', 'Phase 2', 'Teams', 'Check'];
SERIES.label = 'Process guide'; SERIES.total = 2;
const LIST = [['registerTrials', 0], ['trialsOutside', 0], ['squadAdded', 1], ['open', 2], ['criteria', 2], ['fitness', 3], ['match', 3], ['observe', 3], ['sign', 3], ['share', 3],
  ['discuss', 4, 'the teams are chosen'], ['propose', 4], ['confirm', 4], ['audit', 5], ['report', 5]];
const SCENES = [
  title(2, 'Selections after your trials', 'Trials as you run them now,<br>then the app',
    'Selections after your trials. You run trials the way you do now, and the app takes over once the squad is chosen.'),
  wholeProcess([
    ['Trials', 'Register in PlayHQ, and trial as you do now. This is phase 1'],
    ['Squad', 'The squad is chosen, and added to the app'],
    ['Set up', 'Dates, criteria and selectors for phase 2'],
    ['Phase 2', 'Fitness testing and match play'],
    ['Teams', 'Teams and training partners are named'],
    ['Check', 'An auditor signs it off, and the committee gets a report'],
  ], [
    'There are six stages. The bar along the top always shows which one you are in.',
    'For every step, this guide says what happens, who does it, who can see it, and what is kept. Then it shows the step in the app.',
  ]),
  ...steps(LIST),
  end(['Trials stay <b>as they are</b>', 'The app keeps the record <b>from the squad on</b>',
    'Every athlete <b>hears how they went</b>', 'An admin confirms, an auditor <b>checks</b>'], ''),
];
