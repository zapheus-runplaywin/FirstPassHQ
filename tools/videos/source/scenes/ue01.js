// Nominating for an award, for everyone who votes (docs/specs/awards.md).
// Real screenshots: tools/screenshots/fixtures/award-nominations.mjs (MODE=athlete, minor).
SERIES.label = 'Newer, for everyone'; SERIES.total = 1;
const SCENES = [
  title(1, 'Nominating<br>for an award', 'Who should be<br>on the ballot',
    'Nominating people for a club award, before the vote opens.'),
  rscene('Waiting for you', 'Awards', 'Waiting for your nomination', chip('Alex', 'Athlete', 'var(--app-accent)'),
    shot('awards-nominations', { hl: [[24, 220, 342, 100, '0:1']], tap: [[195, 270, '0+1.4']] }), [
      'Some awards start with nominations. While they’re open, the award is under **Waiting for your nomination** on **Awards**, and in your to-do list. Tap it.',
    ]),
  rscene('Nominating', 'Nominate', 'Club person of the year', chip('Alex', 'Athlete', 'var(--app-accent)'),
    shot('award-nominate', { hl: [[24, 98, 342, 110, '0:1'], [24, 526, 342, 48, '1:2']], tap: [[195, 550, '1+0.8']] }) +
    shot('award-nominate', { y: 350, at: 'data-cap="2"', hl: [[24, 702, 342, 179, '2:3'], [24, 906, 342, 48, '3:4']], tap: [[195, 930, '3+1']] }), [
      'The award says how many people you can nominate, and when nominations close.',
      'Tap the person, or people, you nominate. You can’t nominate yourself.',
      'Adults can add a line on why, for the admins.',
      'Tap **Nominate**. You can change your nominations until they close.',
    ]),
  rscene('Under 18', 'Nominate', 'Names only', chip('Jordan', 'Athlete, 16', 'var(--app-accent)'),
    shot('award-nominate-under-18', { y: 150, hl: [[24, 418, 342, 52, '0:1'], [24, 526, 342, 48, '0:1'], [24, 714, 342, 48, '1:2']] }), [
      'Members under 18 just pick names, with nothing to type.',
      'Nominations are secret: only admins see them, and nobody, admins included, sees who nominated whom.',
    ]),
  rscene('The vote', 'Awards', 'After nominations', chip('Alex', 'Athlete', 'var(--app-accent)'),
    shot('awards-nominations', { hl: [[24, 366, 342, 133, '0:1']] }), [
      'When voting opens, the ballot holds the people nominated, unless an admin took someone off, and you vote as usual.',
    ]),
  end(['<b>Waiting for your nomination</b> on <b>Awards</b>', 'Tap who you nominate, then <b>Nominate</b>', 'Nominations are secret'], ''),
];
