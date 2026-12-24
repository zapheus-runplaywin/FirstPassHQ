// Score cards for match awards, for coaches (docs/specs/awards.md).
// Real screenshots: tools/screenshots/fixtures/award-nominations.mjs (MODE=coach).
SERIES.label = 'Newer, for coaches'; SERIES.total = 3;
const SCENES = [
  title(3, 'Score cards after<br>each match', 'Score every athlete<br>from 0 to 10',
    'Filling in a score card for an award such as a best and fairest.'),
  rscene('The card', 'Best and fairest', 'Mixed Open A, Round 3', chip('Cam', 'Coach', 'var(--app-accent)'),
    shot('award-score-card', { hl: [[24, 98, 342, 153, '0:1'], [18, 272, 354, 40, '1:2']] }), [
      'Some awards with a winner for each squad or team use a score card instead of places. After each match it’s in your to-do list and under **Awards**.',
      'Score each person from 0 to 10, or 0 to 5 if the award says so.',
    ]),
  rscene('Scoring', 'Best and fairest', 'One row at a time', chip('Cam', 'Coach', 'var(--app-accent)'),
    shot('award-score-card', { y: 250, hl: [[24, 504, 342, 158, '0:1'], [286, 608, 56, 38, '1:2'], [24, 808, 342, 48, '2:3']], tap: [[304, 578, '0+1'], [195, 832, '2+1']] }), [
      'Tap a row and pick a score, and the next person opens.',
      'Tap **Skip** for anyone who didn’t play.',
      'Tap **Send my scores**. You can **Change my scores** until it closes.',
    ]),
  rscene('Secret', 'Awards', 'Like any vote', chip('Cam', 'Coach', 'var(--app-accent)'),
    shot('award-score-card', { hl: [[24, 98, 342, 153, '0:2']] }), [
      'The highest total wins. A score card is as secret as any vote: only admins see the results.',
      'A member on an older version of the app is asked to update before they can fill one in.',
    ]),
  end(['After each match, under <b>Awards</b>', 'Score 0 to 10, <b>Skip</b> who didn’t play', '<b>Send my scores</b>'], ''),
];
