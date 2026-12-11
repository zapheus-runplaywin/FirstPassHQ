// The game day card, for coaches (docs/specs/game-day.md, GAME-9 to GAME-11).
// Real screenshots: tools/screenshots/fixtures/game-day-card.mjs (PHASE=before, edit).
SERIES.label = 'More for coaches'; SERIES.total = 3;
const SCENES = [
  title(1, 'Your team’s<br>game day card', 'Your line to the team,<br>what to wear, and the score',
    'What your team sees on game day, and the parts you write.'),
  rscene('What the team sees', 'Today', 'The game day card', chip('Cam', 'Head Coach', '#F75C03'),
    shot('game-day-card', { hl: [[24, 165, 342, 325, '0:1'], [24, 358, 342, 120, '1:2'], [24, 328, 342, 24, '2:3']] }), [
      'On the day of a PlayHQ game, the game day card leads **Today** for the team’s athletes, their parents, and its coaches, managers and physios.',
      'It counts down, says where to be and **Arrive by**, from your team’s warm-up event. And it carries your line to the team.',
      'And what to wear. Tap **Edit game day**, under the card, to change them.',
    ]),
  rscene('Your line', 'Game day card', 'Your line to the team', chip('Cam', 'Head Coach', '#F75C03'),
    shot('game-day-edit', { hl: [[24, 225, 342, 210, '0:2'], [24, 450, 342, 48, '2:3']] }), [
      'Write one line to the team, up to 120 characters. It shows with your name and title.',
      'It goes one way. Nobody replies to it, reacts to it or comments on it, and parents see the same card as their child.',
      'Tap **Save the line**.',
    ]),
  rscene('What to wear', 'Game day card', 'What to wear', chip('Cam', 'Head Coach', '#F75C03'),
    shot('game-day-edit', { y: 200, hl: [[24, 525, 342, 160, '0:2'], [24, 682, 342, 48, '2:3']] }), [
      'Under **What to wear**, type the kit for this game.',
      'Or turn on **The team’s usual kit, for every game**. A game’s own kit wins, and clearing it goes back to the usual one.',
      'Tap **Save what to wear**. Your team’s managers can set this too.',
    ]),
  rscene('The score', 'Game day card', 'The score', chip('Cam', 'Head Coach', '#F75C03'),
    shot('game-day-edit', { y: 330, hl: [[24, 755, 342, 156, '0:2'], [24, 914, 342, 48, '2:3']] }), [
      'After the game, the card shows PlayHQ’s score. If PlayHQ doesn’t have it, add it here once the game has started.',
      'Type both scores, then tap **Save the score**. The card says you added it.',
      'You can correct it, or **Take the score away**. Athletes, parents and physios only read it.',
    ]),
  end(['One line to the team, one way', 'What to wear, for one game or every game', 'Add the score when PlayHQ has none'], 'Recording tests and setting goals'),
];
