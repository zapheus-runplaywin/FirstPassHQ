// A child's tour jobs, for parents and guardians (docs/specs/tours.md, TOUR-5).
// Real screenshots: tools/screenshots/fixtures/tours.mjs (MODE=parent, parentday).
SERIES.label = 'Newer, for parents'; SERIES.total = 1;
const SCENES = [
  title(1, 'Your child’s<br>tour jobs', 'What your child does<br>on tour',
    'Seeing your child’s jobs on a tour, and the to-dos you get.'),
  rscene('Their jobs', 'Tour roster', 'Mine', chip('Li', 'Parent', '#CBD5E1'),
    shot('tours-roster-parent', { hl: [[24, 152, 86, 36, '0:1'], [24, 300, 342, 138, '1:2'], [24, 300, 342, 138, '2:3']] }), [
      'When your child’s team is touring, **Tours** in the **Family** tab shows the team’s roster.',
      '**Mine** lists your child’s jobs under each day, each marked **(your child)**, with any time.',
      'It also shows where each one is up to: accepted, done, or not accepted yet.',
    ]),
  rscene('By day', 'Tour roster', 'The whole team', chip('Li', 'Parent', '#CBD5E1'),
    shot('tours-roster-parent-day', { hl: [[18, 210, 354, 40, '0:1'], [24, 346, 342, 46, '1:2']] }), [
      '**By day** shows every job on each day, and who has it.',
      'Your child’s are marked, so you can see where they fit in.',
    ]),
  rscene('Your part', 'Tour roster', 'To-dos for you', chip('Li', 'Parent', '#CBD5E1'),
    shot('tours-roster-parent', { hl: [[24, 361, 342, 77, '0:2']] }), [
      'You get a to-do when your child has jobs to accept, and on a day they have one.',
      'Your child accepts each job and marks it done in their own app. You can’t do it for them, and parents aren’t given jobs, even if you travel with the team.',
    ]),
  end(['<b>Tours</b> in the <b>Family</b> tab', 'Your child’s jobs are marked', 'Your child accepts and marks them done'], ''),
];
