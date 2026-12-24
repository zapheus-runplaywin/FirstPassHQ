// The club's tests, for admins (docs/specs/fitness-tests.md, FIT-2, FIT-3, FIT-6).
// Real screenshots: tools/screenshots/fixtures/fitness-tests.mjs (MODE=admin).
SERIES.label = 'More for admins'; SERIES.total = 6;
const SCENES = [
  title(3, 'The club’s<br>tests', 'Choosing the tests<br>coaches record',
    'Choosing which fitness tests the club uses, and adding its own.'),
  rscene('The set list', 'Tests', 'The club’s tests', chip('Alex', 'Admin', '#94A3B8'),
    shot('tests-setup', { hl: [[24, 85, 342, 66, '0:1'], [24, 172, 342, 594, '1:2'], [24, 372, 342, 216, '2:3']] }), [
      'With **Tests and records** on, open the **Tests** card, then **The club’s tests**.',
      'The set list is the yo-yo test, the Bronco, 1 km and 2 km time trials, three lifts and chin-ups. All start switched on. Lifts are for adults only.',
      'Athletes can add their own 1 km and 2 km times, which wait for a coach to confirm.',
    ]),
  rscene('Switching off', 'Tests', 'Switching one off', chip('Alex', 'Admin', '#94A3B8'),
    shot('tests-setup', { y: 470, hl: [[24, 712, 342, 76, '0:2'], [24, 1012, 342, 76, '2:3']] }), [
      'Switch off a test the club doesn’t use. It’s hidden, and its results and goals are kept.',
      'Turn it back on and they come back.',
      'Tests the club added itself are marked as its own.',
    ]),
  rscene('Your own', 'Tests', 'Adding the club’s own', chip('Alex', 'Admin', '#94A3B8'),
    shot('tests-setup', { y: 860, hl: [[24, 1116, 342, 232, '0:2']] }), [
      'Under **Add the club’s own test**, name it, choose timed, a distance or reps, and tap **Add the test**. A club’s own test is never a lift.',
      'Only admins choose the tests. Coaches record them and set goals, and so can admins, but never for themselves.',
    ]),
  end(['<b>The club’s tests</b> on the <b>Tests</b> card', 'Switch off a test, keep its results', 'Add the club’s own'], 'Community hours target and extra hours'),
];
