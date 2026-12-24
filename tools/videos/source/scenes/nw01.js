// The club milestones wall, for everyone who sees it (docs/specs/milestones.md, MILE-1 to MILE-8, FIT-12;
// whole-club wall and no debuts, Matt, 11 December 2026).
// Real screenshots: tools/screenshots/fixtures/milestones.mjs.
SERIES.label = 'Club milestones'; SERIES.total = 1;
const SCENES = [
  title(1, 'The club<br>milestones wall', '100 games, 10 years:<br>what the club celebrates',
    'The milestones wall: where it is, what is on it, and who sees what.'),
  rscene('Where the wall is', 'Milestones', 'The Milestones card', chip('Tayla', 'Athlete'),
    shot('milestones-team-card', { hl: [[24, 252, 342, 94, '0:2']], tap: [[200, 299, '1+1.2']] }) +
    shot('milestones-wall', { at: 'data-cap="2"', hl: [[24, 374, 342, 386, '2:4']] }), [
      'When your club has turned on **Milestones**, a **Milestones** card shows the newest one.',
      'It’s in **Team** if you play or work in a squad or team, in **Family** for a parent, and in **Club** for the committee and admins.',
      'Open it for the wall: games for the club, years with the club, adults’ club records and goals reached, and anything else the club celebrates.',
      'Newest first. Nothing shows until an admin has checked and approved it.',
    ]),
  rscene('Club records', 'Milestones', 'Club records', chip('Tayla', 'Athlete'),
    shot('milestones-wall', { hl: [[24, 192, 342, 98, '0:1']], tap: [[195, 240, '0+1.4']] }) +
    shot('club-records', { at: 'data-cap="1"', hl: [[24, 186, 342, 262, '1:2'], [24, 506, 342, 162, '2:3']] }), [
      'If your club has turned on **Club records**, adults have a **Club records** card on the wall.',
      'It shows one open record for each test, not by age: the best result a coach has recorded for an adult.',
      'A lift has the heaviest and the best for body weight. Nobody’s body weight is ever shown.',
    ]),
  rscene('Earlier milestones', 'Milestones', 'Last 12 months, or earlier', chip('Tayla', 'Athlete'),
    shot('milestones-earlier', { hl: [[158, 314, 72, 36, '0:1'], [24, 374, 342, 176, '1:3']] }), [
      '**Last 12 months** is the wall as it opens. **Earlier** holds the ones before that.',
      'It’s a noticeboard, not a feed. There’s nothing to like, share, comment on or reply to, no photos and no notifications.',
      'And nothing is ranked: it celebrates each person, never who is ahead.',
    ]),
  rscene('Under 18s', 'Milestones', 'Members under 18', chip('Mia', 'Athlete, 15', '#93C5FD'),
    shot('milestones-child', { hl: [[24, 252, 342, 356, '0:1'], [24, 262, 342, 94, '1:3'], [24, 252, 342, 356, '3:4']] }), [
      'Members under 18 see the same wall as everyone else.',
      'A child’s own milestone shows only once a parent has said yes.',
      'It shows by first name and last initial, like **Mia C.** here, never their surname.',
      'Members under 18 don’t see club records, and are never on them.',
    ]),
  rscene('Leaving the wall', 'Your details', 'On the milestones wall', chip('Tayla', 'Athlete'),
    shot('milestones-leave', { hl: [[24, 80, 342, 178, '0:2']], tap: [[332, 168, '1+0.6']] }), [
      'If you’re 18 or over, you can leave the wall. Tap your name on **Today**, then open **Your details**.',
      'Turn off **On the milestones wall**. Nothing of yours is suggested or shown, to anyone. Turn it back on and what was approved comes back.',
      'For a member under 18, a parent answers for them, on the child’s consent screen.',
    ]),
  end(['The wall is on the <b>Milestones</b> card', 'An admin approves every milestone', 'Nothing to like, share or answer', 'Adults can leave it in <b>Your details</b>'], ''),
];
