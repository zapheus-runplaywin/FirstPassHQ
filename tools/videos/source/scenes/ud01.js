// Setting up a tour, for admins (docs/specs/tours.md, TOUR-1, TOUR-8, TOUR-9).
// Real screenshots: tools/screenshots/fixtures/tours.mjs (MODE=admin, adminbring, calendar).
SERIES.label = 'Newer, for admins'; SERIES.total = 3;
const SCENES = [
  title(1, 'Setting up<br>a tour', 'The days, the teams,<br>and who can be brought in',
    'Setting up a tour, letting head coaches bring athletes in, and changing a tour later.'),
  rscene('The tour', 'Tour', 'Set up a tour', chip('Alex', 'Admin', '#94A3B8'),
    shot('tours-edit-admin', { hl: [[24, 88, 342, 72, '0:1'], [18, 188, 354, 184, '1:2'], [18, 396, 354, 154, '2:3']] }) +
    shot('tours-edit-admin', { y: 500, at: 'data-cap="3"', hl: [[24, 1041, 342, 46, '3:4']], tap: [[195, 1064, '3+1']] }), [
      'With **Tours** turned on in Club features, the **Club** tab has a **Tours** card. Tap **Set up a tour** and give it a name, such as Nationals.',
      'Choose the first and last day, up to 31 days.',
      'Tick the touring teams, or a whole squad under **Touring squads**, from this season’s.',
      'Tap **Set up tour**. Each team’s managers then add its jobs and give them out. Admins read every roster but don’t change it.',
    ]),
  rscene('Bring in athletes', 'Tour', 'Short of players?', chip('Alex', 'Admin', '#94A3B8'),
    shot('tours-edit-bring-in', { y: 560, hl: [[24, 554, 342, 110, '0:1'], [24, 684, 342, 110, '1:2'], [24, 794, 342, 92, '2:3']] }), [
      'Turn on **Bring in athletes** to let a touring team’s head coach add athletes from its squad for the tour.',
      '**Also from outside the squad** lets them pick from any of this season’s squads and teams. Athletes touring with another team are never offered.',
      '**Days before** and **Days after** set how long either side of the tour they’re in the team: 2 and 1 to start.',
    ]),
  rscene('Changing it', 'Calendar', 'On the calendar', chip('Alex', 'Admin', '#94A3B8'),
    shot('tours-calendar', { hl: [[18, 344, 354, 94, '0:1'], [24, 460, 342, 92, '1:2']] }), [
      'The tour goes on the calendar by itself, across all its days, for the touring teams, their parents and admins.',
      'To change it, change the tour: tap the entry, then **Edit**, which opens it for an admin. **Edit tour** changes the name, the days or the teams, and **Delete tour** removes it with every team’s jobs.',
    ]),
  end(['<b>Tours</b> card in the <b>Club</b> tab', 'Name, days and touring teams', '<b>Bring in athletes</b> if you want it', 'Change the tour, and the calendar follows'], 'Competitions and playing up'),
];
