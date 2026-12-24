// The Playing up report, for the committee and admins (docs/specs/playing-up.md, PLAY-7).
// Real screenshots: tools/screenshots/fixtures/playing-up.mjs (MODE=report, reportlist).
SERIES.label = 'Newer, for the committee'; SERIES.total = 1;
const SCENES = [
  title(1, 'The playing up<br>report', 'Every ask, every answer,<br>and how long it took',
    'Reading the season’s playing up report, and saving it as a PDF.'),
  rscene('The figures', 'Playing up report', 'This season', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('playing-up-report', { y: 160, hl: [[24, 304, 342, 300, '0:1'], [24, 458, 342, 262, '1:2'], [24, 304, 342, 416, '2:3']] }), [
      'When the club uses **Playing up**, admins and the committee find a **Playing up** report in **Reports**. It leads with this season’s asks: how many were released, kept, not answered or taken back, and how many went to the admins.',
      'Then the typical time to answer, and athletes brought in without an ask.',
      'Tap a figure to see who or what is behind it.',
    ]),
  rscene('The asks', 'Playing up report', 'Asks and releases', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('playing-up-report-list', { y: 150, hl: [[24, 210, 342, 238, '0:1'], [24, 466, 342, 236, '1:2']] }), [
      'Each ask shows the game, the athlete and the teams they moved between, who asked and when, and the answer, who gave it and how long it took.',
      'It says whether it went to the admins, and whether the athlete played. Asks that went to the admins, or are still unanswered, are marked.',
    ]),
  rscene('Saving it', 'Playing up report', 'Export PDF', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('playing-up-report', { y: 300, hl: [[24, 756, 342, 48, '0:1'], [24, 864, 342, 170, '1:2']], tap: [[195, 780, '0+1']] }), [
      'Tap **Export PDF** to save it to OneDrive or attach it to an email.',
      'An ask goes to the admins when nobody answers within 24 hours, or by 7 am on game day. A committee member needs a current Working With Children Check to read it.',
    ]),
  end(['<b>Playing up</b> in <b>Reports</b>', 'Tap a figure for who is behind it', '<b>Export PDF</b> to save or send it'], ''),
];
