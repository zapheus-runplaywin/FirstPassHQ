// The community hours season report, for the committee and admins (docs/specs/community-hours.md, CH-19).
// Real screenshots: tools/screenshots/fixtures/community-opportunities.mjs (MODE=report) and community-hours.mjs (MODE=committee).
SERIES.label = 'More for the committee'; SERIES.total = 3;
const SCENES = [
  title(3, 'The community hours<br>season report', 'Every athlete’s hours<br>and every opportunity, in numbers',
    'Reading the season’s community hours report, and saving it as a PDF.'),
  rscene('Opening it', 'Community hours', 'Season report', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('community-hours-committee', { hl: [[24, 332, 342, 114, '0:2']], tap: [[195, 389, '1+1']] }), [
      'In **Community hours**, the committee and admins have a **Season report** card. Admins also find it in **Reports**.',
      'Tap it. A committee member needs a current Working With Children Check to read it.',
    ]),
  rscene('The figures', 'Community hours report', 'This season, in numbers', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('community-hours-report', { hl: [[24, 308, 342, 140, '0:1'], [24, 460, 342, 186, '1:2'], [24, 308, 342, 340, '2:3']] }), [
      'It leads with this season’s athletes: how many reached their target, and how many still have hours to do.',
      'Then the hours approved and waiting, the opportunities posted, opportunities with who came still to confirm, and the hours from opportunities.',
      'Tap a figure to see who or what is behind it, then open an athlete’s page or an opportunity.',
    ]),
  rscene('Saving it', 'Community hours report', 'Export PDF', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('community-hours-report', { y: 380, hl: [[24, 736, 342, 48, '0:1'], [24, 854, 342, 140, '1:3']], tap: [[195, 760, '0+1']] }), [
      'Tap **Export PDF** to save it to OneDrive or attach it to an email.',
      'Only approved hours count towards a target. The report lists no logs and names nobody on an opportunity.',
      'Coaches, managers, physios, athletes and parents have no report.',
    ]),
  end(['<b>Season report</b> on the Community hours card', 'Tap a figure for who is behind it', '<b>Export PDF</b> to save or send it'], ''),
];
