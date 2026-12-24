// Award nominations and score cards, for admins (docs/specs/awards.md).
// Real screenshots: tools/screenshots/fixtures/award-nominations.mjs (MODE=admin).
SERIES.label = 'Newer, for admins'; SERIES.total = 3;
const SCENES = [
  title(3, 'Nominations and<br>score cards', 'Two more ways<br>to run an award',
    'Setting up an award with nominations first, or with a score card, and looking after the shortlist.'),
  rscene('Nominations', 'New award', 'Who can be voted for', chip('Alex', 'Admin', '#94A3B8'),
    shot('award-nominations-step', { y: 60, hl: [[18, 318, 354, 100, '0:1'], [18, 448, 354, 72, '1:2'], [24, 530, 342, 120, '2:3']] }), [
      'In **New award**, on **Who can be voted for**, choose **Nominations first**.',
      'Choose how many each voter nominates: **One person**, **Up to 2** or **Up to 3**.',
      'The people who vote nominate first, never themselves. Adults can add a reason; under 18s pick names only.',
    ]),
  rscene('Dates', 'New award', 'When voting happens', chip('Alex', 'Admin', '#94A3B8'),
    shot('award-nominations-dates', { hl: [[18, 170, 354, 82, '0:1']] }) +
    shot('award-nominations-dates', { y: 300, at: 'data-cap="1"', hl: [[18, 347, 354, 101, '1:2']] }), [
      'On **When voting happens**, pick the day **Nominations close**.',
      'Voting then opens **When nominations close**, the next day, or **On a day I choose**. Only the people nominated go on the ballot.',
    ]),
  rscene('The shortlist', 'Club person of the year', 'Nominations', chip('Alex', 'Admin', '#94A3B8'),
    shot('admin-award-nominations', { y: 300, hl: [[24, 400, 342, 72, '0:1'], [24, 504, 342, 300, '1:2'], [24, 830, 342, 70, '2:3']], tap: [[328, 546, '1+1.6']] }), [
      'Open the award to see its **Nominations**: how many are on the shortlist, and when nominations close.',
      'Each person shows how many nominations they got and any reasons, never who gave them. **Take off** keeps someone off the ballot, and **Put back** undoes it.',
      'The shortlist is fixed once anyone votes.',
    ]),
  rscene('Score cards', 'New award', 'How they vote', chip('Alex', 'Admin', '#94A3B8'),
    shot('award-score-card-step', { hl: [[18, 212, 354, 80, '0:1'], [18, 340, 354, 40, '1:2'], [18, 490, 354, 116, '2:3']] }), [
      'For an award with a winner for each squad or team, the ballot can be a **Score card**.',
      'Voters score each person **0 to 10**, or **0 to 5**, skipping anyone who didn’t play, and the highest total wins.',
      'Choose **After every match** to open a score card for each PlayHQ game. The award’s standings show each person’s total, how many scores they got and their average.',
    ]),
  end(['<b>Nominations first</b>, up to three each', 'Only the nominated go on the ballot', '<b>Take off</b> and <b>Put back</b> on the shortlist', '<b>Score card</b>: 0 to 10, highest total wins'], ''),
];
