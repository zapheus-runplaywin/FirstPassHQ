// What each competition is for, and playing-up moves and games, for admins (docs/specs/playing-up.md, PLAY-1, PLAY-5, PLAY-6).
// Real screenshots: tools/screenshots/fixtures/playing-up.mjs (MODE=fixtures, moves, games).
SERIES.label = 'Newer, for admins'; SERIES.total = 3;
const SCENES = [
  title(2, 'Competitions and<br>playing up', 'What each competition is for,<br>and the moves it allows',
    'Setting what each PlayHQ competition is for, listing its playing-up moves, and confirming games played.'),
  rscene('Competitions', 'Fixtures', 'What it’s for', chip('Alex', 'Admin', '#94A3B8'),
    shot('playing-up-fixtures', { hl: [[24, 176, 342, 310, '0:1'], [24, 430, 342, 40, '1:2']], tap: [[195, 450, '1+1']] }), [
      'Each competition on **Fixtures** says what it’s for: the season’s **Main** competition, a **Preseason**, a **Tour**, whose games then show on the tour, or **Other**, which is where a competition starts.',
      'Tap **What it’s for**, or **Competition and playing up** when the club uses Playing up, to change it.',
    ]),
  rscene('Moves', 'Competition', 'What this competition allows', chip('Alex', 'Admin', '#94A3B8'),
    shot('playing-up-moves', { hl: [[130, 202, 100, 36, '0:1'], [24, 362, 342, 254, '1:2']] }) +
    shot('playing-up-moves', { y: 420, at: 'data-cap="2"', hl: [[18, 660, 354, 380, '2:3']] }), [
      'With **Playing up** turned on in Club features, open **Moves**.',
      'Each move says which team can play up into which, and how many games before they must move up for good, such as four. A move that isn’t listed can’t happen.',
      'Under **Add a move**, pick **From**, **Up to** and the number of games, empty for no limit, then **Save move**. You can also copy another competition’s moves, such as the main one’s into a preseason.',
    ]),
  rscene('Games', 'Competition', 'Confirming games played', chip('Alex', 'Admin', '#94A3B8'),
    shot('playing-up-games', { hl: [[196, 202, 172, 36, '0:1'], [24, 368, 342, 236, '1:2']], tap: [[195, 461, '1+1.4']] }) +
    shot('playing-up-games', { y: 350, at: 'data-cap="2"', hl: [[24, 674, 342, 260, '2:3']] }), [
      'Open **Games**. HQ never guesses who played.',
      'For each game **To confirm**, tap **Check PlayHQ’s lineup** to mark everyone brought in from the lineup the scorer entered, or mark **Played** or **Didn’t play** yourself.',
      'Only confirmed games count. Each athlete’s count shows here, with a warning at a move’s limit.',
    ]),
  rscene('Asking first', 'Competition', 'About', chip('Alex', 'Admin', '#94A3B8'),
    shot('playing-up-games', { hl: [[18, 202, 72, 36, '0:2']] }), [
      '**Ask before bringing in**, on the **About** tab, is for every competition: a head coach’s bring-in becomes an ask the athlete’s own head coach answers.',
      'An ask nobody answers in 24 hours, or by 7 am on game day, comes to the admins’ **Today**.',
    ]),
  end(['<b>What it’s for</b> on each competition', '<b>Moves</b>: who can play up, and how many games', '<b>Games</b>: confirm who played', '<b>Ask before bringing in</b> if you want it'], 'Nominations and score cards'),
];
