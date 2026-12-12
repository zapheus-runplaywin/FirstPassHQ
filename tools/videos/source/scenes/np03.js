// A child's tests, for parents (docs/specs/fitness-tests.md, FIT-5 to FIT-8).
// Real screenshots: tools/screenshots/fixtures/fitness-tests.mjs (MODE=parent; runs only).
SERIES.label = 'More for parents'; SERIES.total = 4;
const SCENES = [
  title(3, 'Your child’s<br>tests', 'Goals to achieve,<br>never a ranking',
    'Seeing your child’s fitness test results, goals and personal bests.'),
  rscene('Your child’s page', 'Tests', 'Your child’s tests', chip('Dana', 'Parent'),
    shot('tests-parent', { hl: [[24, 156, 296, 36, '1:2'], [24, 216, 342, 214, '2:4']] }), [
      'When your club has turned on **Tests and records**, the **Family** tab has a **Tests** card for your child under 18.',
      'It has three tabs: **Goals**, **Personal bests** and **All results**.',
      '**Goals** are this season’s, set by your child’s coaches, each with their best since the goal was set.',
      'You can see them, but only the coaches set them.',
    ]),
  rscene('Kept safe', 'Tests', 'Nothing is ranked', chip('Dana', 'Parent'),
    shot('tests-parent', { hl: [[24, 452, 342, 48, '0:3']] }), [
      'Nothing is ranked: no leaderboards, and no comparing children, not even inside their own team.',
      'Only your child, their parents, their coaches and admins see the results. When a coach or admin opens your child’s page, it shows in who has viewed your child’s records.',
      'No body weight is ever recorded for a child.',
    ]),
  end(['<b>Tests</b> is in the <b>Family</b> tab', 'Coaches set the goals', 'Nothing is ranked'], 'Your child’s community hours'),
];
