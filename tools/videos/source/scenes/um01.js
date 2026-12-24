// Running a tour roster, for managers (docs/specs/tours.md, TOUR-2, TOUR-3, TOUR-11).
// Real screenshots: tools/screenshots/fixtures/tours.mjs (MODE=manager, managerday).
SERIES.label = 'Newer, for managers'; SERIES.total = 1;
const SCENES = [
  title(1, 'Running a<br>tour roster', 'Jobs for the team,<br>shared out fairly',
    'Adding your team’s tour jobs, giving them out, and changing your mind.'),
  rscene('Tasks', 'Tour roster', 'Your team’s jobs', chip('Jo', 'Manager', '#CBD5E1'),
    shot('tours-tasks-manager', { hl: [[192, 152, 84, 36, '0:1'], [144, 216, 112, 44, '1:2'], [24, 216, 112, 44, '2:3'], [24, 372, 342, 260, '3:4']], tap: [[200, 236, '1+1']] }), [
      'When your team is on a tour, **Tours** in your **Team** tab opens its roster. Only the team’s managers set it up. Open **Tasks**.',
      '**Add meals** adds breakfast, lunch and dinner, each as prep and cleanup, every day of the tour. Delete any you don’t need.',
      '**Add a task** for anything else, such as collecting the team bag: a name, one day or every day of the tour, and a time if it helps.',
      'Each task shows how many of its days are given out.',
    ]),
  rscene('Giving it out', 'Give out a task', 'One day', chip('Jo', 'Manager', '#CBD5E1'),
    shot('tours-day-manager', { hl: [[24, 88, 342, 60, '0:1'], [18, 176, 354, 192, '1:2'], [24, 480, 342, 48, '3:4']], tap: [[80, 221, '1+1.2']] }), [
      'Open a task and use **Share out to** to give its days to people in turn, or open one day, like this one, and choose who has it.',
      'The number beside each name is how many days of tour jobs they already have, so you can keep it even. Athletes, coaches, managers and physios can be given jobs, never parents.',
      'Choose someone else to reassign a day, or tap the person who has it to take it back.',
      '**Skip this day** when nobody needs to do it, such as dinner prep when the team eats out. **Put this day back** undoes it.',
    ]),
  rscene('Handed back', 'Tour roster', 'Can’t do it', chip('Jo', 'Manager', '#CBD5E1'),
    shot('tours-day-manager', { hl: [[24, 88, 342, 60, '0:2']] }), [
      'When someone taps **Can’t do it**, you get a to-do to give the job to someone else.',
      'You can also mark a job done for someone. On **Going**, **Not touring** takes an athlete off the tour, and their jobs come back to you.',
    ]),
  end(['<b>Tasks</b>: <b>Add meals</b> and <b>Add a task</b>', 'Give days out evenly', '<b>Skip this day</b> when it isn’t needed', 'Handed-back jobs come to your to-dos'], ''),
];
