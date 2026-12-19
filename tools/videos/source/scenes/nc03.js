// Community hours totals, for coaches (docs/specs/community-hours.md, CH-6).
// Real screenshots: tools/screenshots/fixtures/community-hours.mjs (MODE=coach, coachown).
SERIES.label = 'More for coaches'; SERIES.total = 3;
const SCENES = [
  title(3, 'Your athletes’<br>community hours', 'Totals only',
    'What you see of your athletes’ community hours.'),
  rscene('Athletes’ hours', 'Community hours', 'Athletes’ hours', chip('Sam', 'Coach', '#F75C03'),
    shot('community-hours-coach', { hl: [[24, 85, 342, 105, '0:1'], [24, 216, 342, 36, '1:2'], [24, 276, 342, 270, '2:4']] }), [
      'When your club has turned on **Community hours**, the **Team** tab has a **Community hours** card. It opens **Athletes’ hours**.',
      '**Still to do**, **Reached** and **All** sort the athletes you coach by where they stand.',
      'Each shows their approved hours against their goal, and how many are waiting.',
      'You see totals only, never what the hours were for. That stays with the athlete, their parents and the committee.',
    ]),
  rscene('Your part', 'Community hours', 'Logging and approving', chip('Sam', 'Coach', '#F75C03'),
    shot('community-hours-coach', { hl: [[24, 85, 342, 105, '0:2']] }), [
      'Coaches never approve hours. Athletes log their own, or a parent logs for a child, and the committee approves.',
      'There’s no leaderboard, and no reminders about hours still to do.',
    ]),
  rscene('Your own hours', 'Community hours', 'When the club includes coaches', chip('Sam', 'Coach', '#F75C03'),
    shot('community-hours-coach-own', { hl: [[24, 100, 342, 222, '0:1'], [24, 362, 342, 92, '1:2']] }), [
      'If the club gives community hours to coaches too, **Community hours** in the **Team** tab shows your own target, and you log your hours just as an athlete does.',
      '**Athletes’ hours** is still there for your athletes. You never see another coach’s hours.',
    ]),
  end(['<b>Athletes’ hours</b> in the <b>Team</b> tab', 'Totals only', 'The committee approves'], ''),
];
