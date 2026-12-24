// A tour's roster, for athletes (docs/specs/tours.md, TOUR-3, TOUR-4, TOUR-8).
// Real screenshots: tools/screenshots/fixtures/tours.mjs (MODE=calendar, eventathlete, athlete, day).
SERIES.label = 'Newer, for athletes'; SERIES.total = 1;
const SCENES = [
  title(1, 'Your tour<br>roster', 'Your jobs on tour,<br>and who does what',
    'Finding your team’s tour, accepting your jobs, and seeing who does what each day.'),
  rscene('On the calendar', 'Calendar', 'The tour, on its days', chip('Mia', 'Athlete', 'var(--app-accent)'),
    shot('tours-calendar', { hl: [[18, 344, 354, 94, '0:1'], [24, 460, 342, 92, '1:2']] }), [
      'When your club turns on **Tours** and your team is touring, the tour shows on your **Calendar** by itself, across every day from first to last.',
      'Tap it to see its days.',
    ]),
  rscene('Opening it', 'Event', 'Open the tour', chip('Mia', 'Athlete', 'var(--app-accent)'),
    shot('tours-event-athlete', { hl: [[24, 180, 342, 76, '0:1'], [24, 380, 342, 48, '1:2']], tap: [[195, 404, '1+1']] }), [
      'The entry comes from the tour, so only an admin changes it.',
      'Tap **Open the tour**. **Tours** in your **Team** tab opens it too.',
    ]),
  rscene('Mine', 'Tour roster', 'Your jobs first', chip('Mia', 'Athlete', 'var(--app-accent)'),
    shot('tours-roster-athlete', { hl: [[24, 152, 86, 36, '0:1'], [24, 322, 342, 118, '1:2'], [310, 388, 42, 42, '2:3'], [24, 380, 284, 56, '3:5'], [254, 214, 112, 44, '5:6']], tap: [[331, 409, '2+1'], [160, 408, '3+1']] }), [
      '**Mine** comes first, with how many jobs you’ve accepted and how many are waiting.',
      'Your jobs are listed under each day, with the time and where each one is up to.',
      'Tap the tick beside a job to say you’ll do it.',
      'Tap the job itself for the rest. **Done**, once you’ve done it.',
      'Or **Can’t do it**: it goes back to your manager to give to someone else, with nothing to write.',
      '**Accept all** accepts every job waiting for you at once.',
    ]),
  rscene('By day', 'Tour roster', 'Who does what', chip('Mia', 'Athlete', 'var(--app-accent)'),
    shot('tours-roster-day', { hl: [[116, 152, 68, 36, '0:1'], [18, 210, 354, 40, '1:2'], [24, 268, 342, 366, '2:3']] }), [
      '**By day** shows every job on each day of the tour, and who has it.',
      'Pick a day. During the tour it opens on today.',
      'You can see who is doing what, whether they’ve accepted, and when it’s done. A day the manager skipped shows as **Skipped**.',
    ]),
  rscene('To-dos', 'Tour roster', 'Reminders, kept private', chip('Mia', 'Athlete', 'var(--app-accent)'),
    shot('tours-roster-athlete', { hl: [[194, 152, 88, 36, '0:1']] }), [
      '**Going** lists who is on the tour.',
      'When you’re given jobs you get a to-do to accept them, and on a day you have a job, a to-do saying so. Neither says what the job is, so nothing shows on a locked phone.',
      'Only the touring team, the parents of its athletes and admins see the roster, and there are no comments on a job.',
    ]),
  end(['The tour is on your <b>Calendar</b>', 'Tap the tick to accept a job', '<b>Can’t do it</b> hands it back', '<b>By day</b> shows who does what'], ''),
];
