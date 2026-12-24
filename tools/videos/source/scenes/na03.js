// Community hours, for athletes (docs/specs/community-hours.md, CH-1 to CH-8).
// Real screenshots: tools/screenshots/fixtures/community-hours.mjs (an adult athlete).
SERIES.label = 'More for athletes'; SERIES.total = 4;
const SCENES = [
  title(3, 'Logging<br>community hours', 'The time you give back,<br>and where you stand',
    'Logging the community hours you’ve done, and seeing what’s left for the season.'),
  rscene('Where you stand', 'Community hours', 'Where you stand', chip('Mia', 'Athlete', '#93C5FD'),
    shot('community-hours-athlete', { hl: [[24, 148, 342, 164, '0:3']] }), [
      'When your club has turned on **Community hours**, open the **Community hours** card in the **Team** tab.',
      'It opens on where you stand: approved hours against your goal for the season, what’s left, and what’s waiting.',
      'Your goal is the club’s target, plus any extra hours the club has given you, such as for AUSTEAM.',
    ]),
  rscene('Logging hours', 'Community hours', 'Log hours', chip('Mia', 'Athlete', '#93C5FD'),
    shot('community-hours-athlete', { hl: [[24, 336, 342, 48, '0:1']], tap: [[195, 360, '0+1']] }) +
    shot('community-hours-log', { y: 116, at: 'data-cap="1"', hl: [[24, 155, 342, 84, '1:2'], [24, 256, 342, 160, '2:3'], [24, 444, 342, 232, '3:4'], [24, 700, 342, 48, '4:5']] }), [
      'Tap **Log hours**.',
      'Choose the day. It can’t be in the future, or more than a year back.',
      'Choose the hours, in half hours, or type them.',
      'Say what you did and where. There are no photos or files. The committee and admins read this. Your coaches and managers see your total hours only.',
      'Tap **Send for approval**. Only approved hours count.',
    ]),
  rscene('Waiting and sent back', 'Community hours', 'Waiting, or sent back', chip('Mia', 'Athlete', '#93C5FD'),
    shot('community-hours-athlete', { y: 380, hl: [[24, 678, 342, 238, '0:1'], [24, 408, 342, 262, '1:3'], [24, 924, 342, 122, '3:4']] }), [
      'While a log waits for the committee, you can **Change** it or **Withdraw** it.',
      'If the committee sends it back, it’s at the top with their reason, and a to-do tells you.',
      'Tap **Fix and send again**, change what they asked, and send it.',
      'Once approved, it says who approved it, and it can’t be changed.',
    ]),
  end(['<b>Community hours</b> is in <b>Team</b>', '<b>Log hours</b>, then the committee approves', 'Fix a log that’s sent back'], 'Community opportunities'),
];
