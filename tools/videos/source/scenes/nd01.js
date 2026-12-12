// Turning on the newer features, for admins (CLUB-1; MILE-1, FIT-1, FIT-10, GAME-9, CH-1).
// Real screenshots: tools/screenshots/fixtures/milestones.mjs (MODE=admin, Club features).
SERIES.label = 'More for admins'; SERIES.total = 6;
const SCENES = [
  title(1, 'Turning on the<br>new features', 'Milestones, tests, records,<br>game day and community hours',
    'Five newer features, each off until you turn it on.'),
  rscene('Club features', 'Club setup', 'Club features', chip('Alex', 'Admin', '#94A3B8'),
    shot('club-settings-milestones', { y: 2480, hl: [[24, 2558, 342, 258, '0:2']] }) +
    shot('club-settings-milestones', { y: 3600, at: 'data-cap="2"', hl: [[24, 3684, 342, 258, '2:3']] }) +
    shot('club-settings-milestones', { y: 820, at: 'data-cap="3"', hl: [[24, 888, 342, 278, '3:4']] }), [
      'In the **Club** tab, open **Club setup**, then **Club features**, listed A to Z. Changes save as you make them.',
      '**Milestones** is the club’s wall of games, years, adults’ club records and goals reached, and anything else the club celebrates. You approve every one.',
      '**Tests and records** keeps athletes’ fitness tests, personal bests and the goals coaches set. Nothing is ranked.',
      '**Club records** shows the best result a coach recorded for an adult in each test. It needs **Tests and records** on too.',
    ]),
  rscene('Two more', 'Club setup', 'Two more', chip('Alex', 'Admin', '#94A3B8'),
    shot('club-settings-milestones', { y: 1140, hl: [[24, 1502, 342, 194, '0:1'], [24, 1174, 342, 174, '1:2']] }), [
      '**Game day card** leads **Today** on a team’s game day, with where to be, what to wear, a coach’s line, then the score.',
      '**Community hours** gives each athlete a season’s target, with logs the committee approves, and opportunities to sign up for.',
    ]),
  rscene('Pilot teams', 'Club setup', 'Everyone, or pilot teams', chip('Alex', 'Admin', '#94A3B8'),
    shot('club-settings-milestones', { y: 820, hl: [[40, 1112, 270, 40, '0:1'], [24, 888, 342, 278, '1:3']] }), [
      'Each is off until you turn it on. Once on, choose **Everyone**, or **Pilot teams only** to try it first with the teams under **Pilot squads and teams**, further down.',
      'Turning one off hides it from everyone, and deletes nothing. Turning it back on brings it all back.',
      'The videos about a feature show only while it’s on.',
    ]),
  rscene('A game’s score', 'Calendar', 'Adding a game’s score', chip('Alex', 'Admin', '#94A3B8'),
    shot('game-day-manager', { y: 60, hl: [[24, 220, 342, 450, '1:2']] }), [
      'With **Game day card** on, an admin who isn’t one of a team’s staff opens the game in the **Calendar**, and taps **Game day card**.',
      'There you can set what to wear, and add the score when PlayHQ has none.',
      'Only the team’s coaches write the line to the team, and admins outside the team never read it.',
    ]),
  end(['<b>Club features</b> in <b>Club setup</b>', 'Each is off until you turn it on', '<b>Everyone</b> or <b>Pilot teams only</b>'], 'Approving milestones'),
];
