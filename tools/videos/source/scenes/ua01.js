// A tour's roster, for athletes (docs/specs/tours.md, TOUR-3, TOUR-4, TOUR-8).
// Real screenshots: tools/screenshots/fixtures/tours.mjs (MODE=calendar, eventathlete, athlete, day).
SERIES.label = 'Newer, for athletes'; SERIES.total = 1;
const SCENES = [
  title(1, 'Your tour<br>roster', 'Your jobs on tour,<br>and who does what',
    'Finding your team’s tour, accepting your jobs, and seeing who does what each day.'),
  rscene('On the calendar', 'Calendar', 'The tour, on its days', chip('Mia', 'Athlete', '#E09F00'),
    shot('tours-calendar', { hl: [[18, 222, 354, 140, '0:1'], [24, 520, 342, 92, '1:2']] }), [
      'When your club turns on **Tours** and your team is touring, the tour shows on your **Calendar** by itself, across every day from first to last.',
      'Tap it to see its days.',
    ]),
  rscene('Opening it', 'Event', 'Open the tour', chip('Mia', 'Athlete', '#E09F00'),
    shot('tours-event-athlete', { hl: [[24, 180, 342, 76, '0:1'], [24, 378, 342, 48, '1:2']], tap: [[195, 402, '1+1']] }), [
      'The entry comes from the tour, so only an admin changes it.',
      'Tap **Open the tour**. **Tours** in your **Team** tab opens it too.',
    ]),
  rscene('Mine', 'Tour roster', 'Your jobs first', chip('Mia', 'Athlete', '#E09F00'),
    shot('tours-roster-athlete', { hl: [[18, 152, 100, 36, '0:1'], [24, 285, 342, 150, '1:2'], [24, 460, 342, 132, '2:3'], [24, 210, 342, 42, '3:4']], tap: [[82, 552, '2+1.4']] }), [
      '**Mine** comes first: each job you’ve been given, with the day and any time.',
      'Tap **Done** once you’ve done it.',
      'Tap **Accept** to say you’ll do a job. If you can’t, tap **Can’t do it**: it goes back to your manager to give to someone else, with nothing to write.',
      '**Accept all** accepts every job waiting for you at once.',
    ]),
  rscene('By day', 'Tour roster', 'Who does what', chip('Mia', 'Athlete', '#E09F00'),
    shot('tours-roster-day', { hl: [[18, 152, 74, 36, '0:1'], [18, 210, 354, 40, '1:2'], [24, 272, 342, 340, '2:3']] }), [
      '**By day** shows every job on each day of the tour, and who has it.',
      'Pick a day. During the tour it opens on today.',
      'You can see who is doing what, whether they’ve accepted, and when it’s done. A day the manager skipped shows as **Skipped**.',
    ]),
  rscene('To-dos', 'Tour roster', 'Reminders, kept private', chip('Mia', 'Athlete', '#E09F00'),
    shot('tours-roster-athlete', { hl: [[178, 152, 92, 36, '0:1']] }), [
      '**Going** lists who is on the tour.',
      'When you’re given jobs you get a to-do to accept them, and on a day you have a job, a to-do saying so. Neither says what the job is, so nothing shows on a locked phone.',
      'Only the touring team, the parents of its athletes and admins see the roster, and there are no comments on a job.',
    ]),
  end(['The tour is on your <b>Calendar</b>', '<b>Accept</b>, then <b>Done</b>', '<b>Can’t do it</b> hands it back', '<b>By day</b> shows who does what'], ''),
];
