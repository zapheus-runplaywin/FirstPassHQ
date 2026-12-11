// The game day card, for managers (docs/specs/game-day.md, GAME-10, GAME-11).
// Real screenshots: tools/screenshots/fixtures/game-day-card.mjs (PHASE=before, manager).
SERIES.label = 'More for managers'; SERIES.total = 2;
const SCENES = [
  title(1, 'Game day: kit<br>and the score', 'What your team wears,<br>and the score after',
    'The game day card, and the two parts a team manager sets.'),
  rscene('What the team sees', 'Today', 'The game day card', chip('Jess', 'Team manager', '#CBD5E1'),
    shot('game-day-card', { hl: [[24, 165, 342, 325, '0:1'], [24, 328, 342, 24, '1:2']] }), [
      'On the day of a PlayHQ game, the game day card leads **Today** for the team’s athletes, their parents and its staff.',
      'It says where to be, **Arrive by**, and what to wear. The line to the team is written by its coaches.',
      'Tap **Edit game day**, under the card, to set what to wear or add the score.',
    ]),
  rscene('What to wear', 'Game day card', 'What to wear', chip('Jess', 'Team manager', '#CBD5E1'),
    shot('game-day-manager', { hl: [[24, 220, 342, 160, '0:2'], [24, 382, 342, 48, '2:3']] }), [
      'Under **What to wear**, type the kit for this game.',
      'Or turn on **The team’s usual kit, for every game**. A game’s own kit wins over the usual one.',
      'Tap **Save what to wear**.',
    ]),
  rscene('The score', 'Game day card', 'The score', chip('Jess', 'Team manager', '#CBD5E1'),
    shot('game-day-manager', { hl: [[24, 455, 342, 150, '0:2'], [24, 614, 342, 48, '2:3']] }), [
      'After the game the card shows PlayHQ’s score. If PlayHQ doesn’t have it, add it here once the game has started.',
      'Type both scores, then tap **Save the score**. The card says who added it, and you can correct it later.',
      'Athletes, parents and physios only read the score.',
    ]),
  end(['<b>Edit game day</b> is under the card', 'What to wear, for one game or every game', 'Add the score when PlayHQ has none'], 'Your athletes’ community hours'),
];
