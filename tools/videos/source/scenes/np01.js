// The game day card, for parents (docs/specs/game-day.md, GAME-9 to GAME-11).
// Real screenshots: tools/screenshots/fixtures/game-day-card.mjs (the card is the same for a parent).
SERIES.label = 'More for parents'; SERIES.total = 4;
const SCENES = [
  title(1, 'Game day,<br>for parents', 'The same card your child sees',
    'On your child’s game day, your Today leads with their game.'),
  rscene('Before the game', 'Today', 'On game day', chip('Logan', 'Parent'),
    shot('game-day-card', { hl: [[24, 165, 342, 325, '0:1'], [24, 245, 342, 52, '1:2'], [24, 298, 342, 54, '2:3'], [24, 358, 342, 120, '3:4'], [24, 512, 342, 138, '4:5']] }), [
      'On the day of one of your child’s PlayHQ games, you see the same game day card as they do, at the top of **Today**.',
      'The countdown, and **Arrive by**, from the team’s warm-up.',
      'Where, with **Directions** to your maps app, and what to wear.',
      'And the coaches’ line to the team. It goes one way: nobody replies, reacts or comments.',
      'If your child can’t be there, open the session, such as the warm-up in **Next up**, and report it there.',
    ]),
  rscene('After the game', 'Today', 'Full time', chip('Logan', 'Parent'),
    shot('game-day-card-after', { hl: [[24, 250, 342, 66, '0:2'], [24, 320, 342, 195, '2:3']] }), [
      'After the game, the card shows the final score, from PlayHQ or added by the team’s coaches or managers.',
      'Parents and athletes read the score; they never add one.',
      'And how the team went on its team goals. There are no player stats on the card.',
    ]),
  end(['The same card as your child', 'Where, when and what to wear', 'The score after the game'], 'Your child’s milestones'),
];
