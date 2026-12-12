// Club records, for admins (docs/specs/fitness-tests.md, FIT-10 to FIT-13; milestones.md, MILE-8).
// Real screenshots: tools/screenshots/fixtures/milestones.mjs (MODE=admin) and fitness-tests.mjs (MODE=records).
SERIES.label = 'More for admins'; SERIES.total = 6;
const SCENES = [
  title(6, 'Club records', 'One open record for each test,<br>adults only',
    'Turning on club records, what they show, and how they are kept.'),
  rscene('Turning it on', 'Club setup', 'Club records', chip('Alex', 'Admin', '#94A3B8'),
    shot('club-settings-milestones', { y: 820, hl: [[24, 888, 342, 278, '0:2'], [40, 1112, 270, 40, '1:2']] }), [
      'In **Club features**, turn on **Club records**. It works only while **Tests and records** is on too.',
      'Choose **Everyone**, or **Pilot teams only**. Turning it off hides the records and deletes nothing.',
    ]),
  rscene('The records', 'Club records', 'The best in each test', chip('Alex', 'Admin', '#94A3B8'),
    shot('club-records', { hl: [[24, 180, 342, 256, '0:2'], [24, 488, 342, 160, '2:3']] }), [
      'Each test in use has one open record, not by age: the best result a coach or admin recorded for an adult. An athlete’s own time never counts.',
      'The holder shows by initial and surname. A tie never takes a record: the first to set it keeps it.',
      'A lift has the heaviest and the best for body weight. Nobody’s body weight is ever shown.',
    ]),
  rscene('Who sees them', 'Club records', 'Adults only', chip('Alex', 'Admin', '#94A3B8'),
    shot('club-records', { hl: [[24, 88, 342, 44, '0:2']] }), [
      'Adults with a role see them. Guests and temporary helpers don’t.',
      'Members under 18 never see the records, and are never on them. A result from before someone turned 18 never counts, even later.',
    ]),
  rscene('On the wall', 'Approve milestones', 'A new record', chip('Alex', 'Admin', '#94A3B8'),
    shot('milestones-approve', { y: 860, hl: [[24, 1072, 342, 210, '0:2']] }), [
      'With **Milestones** on too, a new record is suggested for the wall, and so is a goal an adult reached.',
      'You approve it like any other milestone, or choose **Not now**.',
    ]),
  rscene('Kept', 'Club records', 'Kept like an honour board', chip('Alex', 'Admin', '#94A3B8'),
    shot('club-records', { hl: [[24, 180, 342, 468, '0:2']] }), [
      'A record keeps its holder’s name, result and day, even when old results are removed or the holder leaves the club.',
      'Only if a coach or admin removes the very result that holds a record, as a mistake, is the record worked out again.',
    ]),
  end(['Turn on <b>Club records</b> in Club features', 'One open record a test, adults only', 'Kept like an honour board'], ''),
];
