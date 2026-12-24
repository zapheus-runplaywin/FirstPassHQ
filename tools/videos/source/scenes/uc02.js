// Playing up for one PlayHQ game, for head coaches (docs/specs/playing-up.md, PLAY-2 to PLAY-4).
// Real screenshots: tools/screenshots/fixtures/playing-up.mjs (MODE=game, ask).
SERIES.label = 'Newer, for coaches'; SERIES.total = 3;
const SCENES = [
  title(2, 'Bringing an athlete<br>in for a game', 'Playing up,<br>within the competition’s rules',
    'Bringing an athlete from a lower team into yours for one game, and answering when one of yours is asked for.'),
  rscene('The game', 'Playing up', 'Open v Comets', chip('Sam', 'Head Coach, Open', 'var(--app-accent)'),
    shot('playing-up-game', { hl: [[18, 90, 354, 100, '0:1'], [24, 452, 342, 104, '1:2']] }) +
    shot('playing-up-game', { y: 400, at: 'data-cap="2"', hl: [[24, 604, 342, 202, '2:3']] }), [
      'When your club turns on **Playing up**, open your team’s game in the calendar and tap **Playing up**.',
      'Only the moves the game’s competition allows are offered, grouped by the athlete’s own team.',
      'Each shows how many games they’ve played up, such as **Played up 4 of 4**. At a limit HQ warns you, but doesn’t stop you: the competition decides.',
    ]),
  rscene('Bringing in', 'Playing up', 'Ask their head coach', chip('Sam', 'Head Coach, Open', 'var(--app-accent)'),
    shot('playing-up-game', { y: 320, hl: [[24, 826, 342, 112, '0:1']], tap: [[195, 914, '0+1.2']] }) +
    shot('playing-up-game', { at: 'data-cap="1"', hl: [[24, 266, 342, 152, '1:2']] }), [
      'Tap **Bring in**. If your club asks first, the button says **Ask their head coach**.',
      'Once they’re in, they keep their own team, and for that game’s day they’re also in yours. **Take off this game** undoes it.',
      'Their own head coach is always told on **Today**.',
    ]),
  rscene('When you’re asked', 'Playing up', 'Release or keep', chip('Chris', 'Head Coach, 20 & Under', '#CBD5E1'),
    shot('playing-up-ask', { hl: [[24, 268, 342, 212, '0:1'], [24, 360, 342, 48, '1:2'], [24, 418, 342, 48, '2:3']], tap: [[195, 384, '1+1.2']] }), [
      'When the club asks first, the athlete’s own head coach gets a to-do and answers on the game.',
      '**Release** lets the athlete play up.',
      '**Keep them** says no. An ask nobody answers within 24 hours, or by 7 am on game day, goes to the admins.',
    ]),
  rscene('Counting', 'Playing up', 'Never guessed', chip('Sam', 'Head Coach, Open', 'var(--app-accent)'),
    shot('playing-up-game', { hl: [[24, 266, 342, 152, '0:2']] }), [
      'Games played up are never guessed: an admin confirms each one from PlayHQ’s lineup, or by hand.',
      'A child brought in has the same protections in your team as in their own.',
    ]),
  end(['Open the game, then <b>Playing up</b>', 'Only the moves the competition allows', 'Their own head coach is told, or asked', 'Admins confirm games played'], 'Score cards after each match'),
];
