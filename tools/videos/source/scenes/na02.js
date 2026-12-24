// Tests, personal bests and club records, for athletes (docs/specs/fitness-tests.md, FIT-1 to FIT-12).
// Real screenshots: tools/screenshots/fixtures/fitness-tests.mjs (an adult athlete).
SERIES.label = 'More for athletes'; SERIES.total = 4;
const SCENES = [
  title(2, 'Your tests and<br>personal bests', 'Goals your coach sets,<br>and nothing ranked',
    'Your fitness test results, the goals your coaches set you, and your personal bests.'),
  rscene('The Tests card', 'Team tab', 'The Tests card', chip('Tayla', 'Athlete'),
    shot('tests-team-card', { hl: [[24, 252, 342, 74, '0:2']], tap: [[200, 289, '1+1']] }), [
      'When your club has turned on **Tests and records**, the **Team** tab has a **Tests** card.',
      'Tap it for your goals and personal bests.',
    ]),
  rscene('Goals', 'Tests', 'Your goals', chip('Tayla', 'Athlete'),
    shot('tests-goals', { hl: [[24, 88, 64, 36, '0:1'], [24, 148, 342, 280, '1:3'], [268, 258, 86, 24, '2:3']] }), [
      '**Goals** opens first: this season’s goal for each test, set by your coaches.',
      'Beside each, your best result since the goal was set, such as a Bronco of 4:58 against a goal of 4:50.',
      'Reach it and it says **Reached**. Only results a coach saw, or confirmed, count.',
    ]),
  rscene('Personal bests', 'Tests', 'Personal bests', chip('Tayla', 'Athlete'),
    shot('tests-bests', { hl: [[94, 88, 144, 36, '0:1'], [24, 148, 342, 278, '1:3'], [24, 450, 342, 170, '3:5']] }), [
      '**Personal bests** has your best in each test, and **All results** has every one, newest first.',
      'For a lift, you see about how much you could lift once, and your lift for your body weight, if your coach entered one. Members under 18 have no lifts.',
      'Nobody’s body weight is recorded: a coach enters the lift for body weight as a ratio, such as 1.4.',
      'Here, a 2 km time Tayla added is **Waiting for a coach**.',
      'It counts once a coach confirms it. Until then you can **Take it back**.',
    ]),
  rscene('Your own time', 'Tests', 'Add your own time', chip('Tayla', 'Athlete'),
    shot('tests-own-time', { y: 520, hl: [[24, 644, 342, 350, '0:1'], [40, 833, 312, 47, '1:2'], [40, 889, 310, 45, '2:3']], tap: [[195, 910, '2+0.8']] }), [
      'Ran a 1 km or 2 km time trial on your own? Tap **Add your own 1 km or 2 km time**, pick which, and the day.',
      'Type the time, in minutes and seconds.',
      'Tap **Add the time**. Other tests are only recorded by your coaches.',
    ]),
  rscene('Who sees them', 'Tests', 'Nothing is ranked', chip('Tayla', 'Athlete'),
    shot('tests-goals', { hl: [[24, 448, 342, 50, '0:2']] }), [
      'Nothing is ranked. There are no leaderboards, and nobody sees how you compare.',
      'Only you, your coaches and admins see your results, and a parent if you’re under 18. Never your teammates.',
    ]),
  rscene('Club records', 'Tests', 'Club records', chip('Tayla', 'Athlete'),
    shot('club-records-link', { hl: [[24, 516, 342, 98, '0:1']], tap: [[195, 564, '0+1.4']] }) +
    shot('club-records', { at: 'data-cap="1"', hl: [[24, 186, 342, 262, '1:2'], [24, 506, 342, 162, '2:3']] }), [
      'If your club has turned on **Club records**, adults have a **Club records** card under their goals.',
      'Each test has one open record, not by age: the best result a coach has recorded for an adult. Your own times don’t count.',
      'A lift has the heaviest and the best for body weight, and nobody’s body weight is shown. Members under 18 never see the records, and are never on them.',
    ]),
  end(['<b>Tests</b> is a card in the <b>Team</b> tab', 'Your coaches set your goals', 'Add your own 1 km or 2 km time', 'Nothing is ranked', 'Adults see <b>Club records</b>'], 'Logging community hours'),
];
