// The game day card, for athletes (docs/specs/game-day.md, GAME-9 to GAME-11).
// Real screenshots: tools/screenshots/fixtures/game-day-card.mjs.
SERIES.label = 'More for athletes'; SERIES.total = 4;
const SCENES = [
  title(1, 'The game<br>day card', 'Where to be, what to wear,<br>and the score after',
    'On game day, Today leads with your team’s game.'),
  rscene('Before the game', 'Today', 'On game day', chip('Alex', 'Athlete'),
    shot('game-day-card', { hl: [[24, 165, 342, 325, '0:1'], [24, 245, 342, 52, '1:2'], [24, 298, 342, 54, '2:4'], [24, 358, 342, 120, '4:5']], tap: [[340, 311, '3+0.8']] }), [
      'On the day of one of your team’s PlayHQ games, the game day card takes the place of **Next up**, at the top of **Today**.',
      'It counts down to the start. **Arrive by** comes from your team’s warm-up before the game.',
      'Then the venue and court, and what to wear, set by your coaches or managers.',
      '**Directions** opens your maps app.',
      'Your coaches can write one line to the team. It goes one way: nobody replies to it, reacts to it or comments on it.',
    ]),
  rscene('Can’t make it', 'Today', 'Can’t make it?', chip('Alex', 'Athlete'),
    shot('game-day-card', { hl: [[24, 512, 342, 138, '0:1'], [34, 210, 150, 32, '1:2']], tap: [[195, 580, '0+1.6'], [100, 226, '1+1']] }), [
      'If you can’t be there, open the session, such as the warm-up in **Next up**, and tap **Can’t make it** to tell your coaches.',
      'Tap the opponent’s name to open the game itself.',
    ]),
  rscene('After the game', 'Today', 'Full time', chip('Alex', 'Athlete'),
    shot('game-day-card-after', { hl: [[24, 250, 342, 66, '0:2'], [24, 320, 342, 195, '2:4']] }), [
      'Once the game is over, the card shows the final score.',
      'It comes from PlayHQ. If PlayHQ doesn’t have it, your coaches or managers can add it, and the card says who did.',
      'Under it, how the team went on its team goals for the game, with a line from the coaches.',
      'There are no player stats on the card, only the team’s score.',
    ]),
  end(['The card leads <b>Today</b> on game day', '<b>Arrive by</b>, where, and what to wear', 'The score and team goals after'], 'Your tests and personal bests'),
];
