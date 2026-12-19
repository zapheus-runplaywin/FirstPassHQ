// Community hours totals, for managers (docs/specs/community-hours.md, CH-6).
// Real screenshots: tools/screenshots/fixtures/community-hours.mjs (MODE=coach).
SERIES.label = 'More for managers'; SERIES.total = 2;
const SCENES = [
  title(2, 'Your athletes’<br>community hours', 'Totals only',
    'What you see of your athletes’ community hours.'),
  rscene('Athletes’ hours', 'Community hours', 'Athletes’ hours', chip('Jess', 'Team manager', '#CBD5E1'),
    shot('community-hours-coach', { hl: [[24, 85, 342, 105, '0:1'], [24, 216, 342, 36, '1:2'], [24, 276, 342, 270, '2:4']] }), [
      'When your club has turned on **Community hours**, the **Team** tab has a **Community hours** card. It opens **Athletes’ hours**.',
      '**Still to do**, **Reached** and **All** sort the athletes you manage by where they stand.',
      'Each shows their approved hours against their goal, and how many are waiting.',
      'You see totals only, never what the hours were for. That stays with the athlete, their parents and the committee.',
    ]),
  rscene('Your part', 'Community hours', 'Logging and approving', chip('Jess', 'Team manager', '#CBD5E1'),
    shot('community-hours-coach', { hl: [[24, 85, 342, 105, '0:2']] }), [
      'Managers never approve hours. Athletes log their own, or a parent logs for a child, and the committee approves.',
      'If the club gives community hours to managers too, you log your own from the **Team** tab, just as an athlete does, and never see another manager’s hours.',
      'There’s no leaderboard, and no reminders about hours still to do.',
    ]),
  end(['<b>Athletes’ hours</b> in the <b>Team</b> tab', 'Totals only', 'The committee approves'], ''),
];
