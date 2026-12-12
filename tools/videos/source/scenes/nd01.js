// Turning on the newer features, for admins (CLUB-1; MILE-1, FIT-1, GAME-9, CH-1).
// Real screenshots: tools/screenshots/fixtures/milestones.mjs (MODE=admin, Club features).
SERIES.label = 'More for admins'; SERIES.total = 4;
const SCENES = [
  title(1, 'Turning on the<br>new features', 'Milestones, tests, game day<br>and community hours',
    'Four newer features, each off until you turn it on.'),
  rscene('Club features', 'Club setup', 'Club features', chip('Alex', 'Admin', '#94A3B8'),
    shot('club-settings-milestones', { hl: [[24, 6, 342, 232, '0:2'], [24, 252, 342, 214, '2:3']] }), [
      'In the **Club** tab, open **Club setup**, then **Club features**. Changes save as you make them.',
      '**Milestones** is the club’s wall of games, years and anything else the club celebrates. You approve every one.',
      '**Tests and records** keeps athletes’ fitness tests, personal bests and the goals coaches set. Nothing is ranked.',
    ]),
  rscene('Two more', 'Club setup', 'Two more', chip('Alex', 'Admin', '#94A3B8'),
    shot('club-settings-milestones', { y: 780, hl: [[24, 806, 342, 196, '0:1'], [24, 1276, 342, 176, '1:2']] }), [
      '**Game day card** leads **Today** on a team’s game day, with where to be, what to wear, a coach’s line, then the score.',
      '**Community hours** gives each athlete a season’s target, with logs the committee approves, and opportunities to sign up for.',
    ]),
  rscene('Pilot teams', 'Club setup', 'Everyone, or pilot teams', chip('Alex', 'Admin', '#94A3B8'),
    shot('club-settings-milestones', { y: 1280, hl: [[24, 1760, 342, 156, '0:1'], [24, 1276, 342, 176, '1:3']] }), [
      'Each is off until you turn it on. Once on, choose **Everyone**, or **Pilot teams only** to try it with the teams under **Pilot squads and teams** first.',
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
