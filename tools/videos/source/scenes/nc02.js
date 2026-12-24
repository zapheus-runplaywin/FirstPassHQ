// Recording tests and setting goals, for coaches (docs/specs/fitness-tests.md, FIT-3 to FIT-8).
// Real screenshots: tools/screenshots/fixtures/fitness-tests.mjs (MODE=coach).
SERIES.label = 'More for coaches'; SERIES.total = 3;
const SCENES = [
  title(2, 'Recording tests<br>and setting goals', 'A whole squad at once,<br>and nothing ranked',
    'Recording a test for your squad or team, and setting each athlete’s goals.'),
  rscene('Your squads', 'Tests', 'Record a test', chip('Chris', 'Head Coach', '#F75C03'),
    shot('tests-home', { hl: [[24, 88, 342, 194, '0:2']], tap: [[195, 182, '1+1']] }), [
      'When your club has turned on **Tests and records**, open the **Tests** card in the **Team** tab.',
      'Under **Record a test** are the squads and teams you coach. Pick one.',
    ]),
  rscene('Entering results', 'Record a test', 'The whole squad at once', chip('Chris', 'Head Coach', '#F75C03'),
    shot('tests-record', { y: 240, hl: [[24, 268, 342, 124, '0:1'], [24, 420, 342, 78, '1:2'], [24, 526, 342, 152, '2:3']] }) +
    shot('tests-record', { y: 560, at: 'data-cap="3"', hl: [[24, 850, 342, 114, '3:4']] }), [
      'Choose the test, such as the Bronco.',
      'Choose the day: today, or any day in the last year.',
      'Each athlete shows their last result and this season’s goal. Enter what you saw, and leave anyone who didn’t do it blank.',
      'An athlete with an open injury shows as **Injured, left out**.',
    ]),
  rscene('Saving', 'Record a test', 'Save results', chip('Chris', 'Head Coach', '#F75C03'),
    shot('tests-record', { y: 760, hl: [[24, 1164, 342, 48, '0:2']] }), [
      'Tap **Save results** at the bottom. They are all saved, or none are.',
      'You never record your own result. Managers, physios and the committee don’t record tests.',
    ]),
  rscene('Goals', 'Tests', 'Setting a goal', chip('Chris', 'Head Coach', '#F75C03'),
    shot('tests-set-goal', { hl: [[24, 216, 342, 280, '0:1']] }) +
    shot('tests-set-goal', { y: 420, at: 'data-cap="1"', hl: [[24, 520, 342, 246, '1:2'], [40, 773, 310, 42, '2:3']], tap: [[195, 794, '2+1']] }), [
      'Tap an athlete’s name for their page: their goals, personal bests and all results.',
      'Under **Set a goal**, pick a test and type the goal for this season.',
      'Tap **Set the goal**. You can change or remove it later. A goal is reached by a result you saw from the day it was set.',
    ]),
  rscene('Their own times', 'Tests', 'Athletes’ own times', chip('Chris', 'Head Coach', '#F75C03'),
    shot('tests-bests', { hl: [[24, 450, 342, 170, '0:2']] }), [
      'Athletes can add their own 1 km or 2 km time. It counts for nothing until you tap **Confirm** on their page.',
      'Results are seen by the athlete, a junior’s parents, their coaches and admins. Never their teammates. Nothing is ranked.',
    ]),
  end(['<b>Tests</b> is a card in the <b>Team</b> tab', 'Record a test for the whole squad', 'Set each athlete’s goals'], 'Your athletes’ community hours'),
];
