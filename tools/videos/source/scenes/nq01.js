// Approving community hours, for the committee (docs/specs/community-hours.md, CH-5 to CH-7).
// Real screenshots: tools/screenshots/fixtures/community-hours.mjs (MODE=committee, approve).
SERIES.label = 'More for the committee'; SERIES.total = 2;
const SCENES = [
  title(1, 'Approving<br>community hours', 'Every log checked,<br>never your own',
    'Approving the community hours athletes log, or sending them back.'),
  rscene('Where to start', 'Club tab', 'Community hours', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('community-hours-committee', { hl: [[24, 148, 342, 74, '0:2'], [24, 230, 342, 94, '2:3']], tap: [[195, 185, '1+1']] }), [
      'When your club has turned on **Community hours**, the **Club** tab has a **Community hours** card, in its season area.',
      'A to-do says when logs are waiting, such as **Approve 3 logs of community hours**. Tap **Approve hours**.',
      '**Athletes’ hours** lists every athlete against their target. Tap one for their logs.',
    ]),
  rscene('Approving', 'Approve hours', 'Approve, or send back', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('community-hours-approve', { hl: [[24, 152, 342, 108, '0:1'], [40, 268, 310, 48, '1:2'], [24, 412, 342, 112, '2:3']], tap: [[195, 292, '1+1']] }), [
      'Oldest first: who, the day, the hours, and what they did and where.',
      'Tap **Approve** and the hours count towards their target. An approved log can’t be changed.',
      'A parent may have logged for a child under 18. The log says who.',
    ]),
  rscene('Sending back', 'Approve hours', 'Send back, with a reason', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('community-hours-send-back', { hl: [[24, 270, 342, 70, '0:1'], [40, 352, 310, 48, '1:2']] }), [
      'Not sure? Tap **Send back** and say why. A reason is needed.',
      'The athlete, and a child’s parents, see your reason, fix the log and send it again.',
    ]),
  rscene('Never your own', 'Approve hours', 'Never your own', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('community-hours-approve', { hl: [[24, 88, 342, 44, '0:2']] }), [
      'Your own hours, and your own child’s, aren’t in your list. Someone else decides those.',
      'Your Working With Children Check must be current to approve or read logs.',
    ]),
  end(['<b>Approve hours</b> in the <b>Club</b> tab', '<b>Send back</b> needs a reason', 'Never your own, or your child’s'], 'Posting community opportunities'),
];
