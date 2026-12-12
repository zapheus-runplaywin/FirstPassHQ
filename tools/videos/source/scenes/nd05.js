// Reminding athletes to log their community hours, for admins (docs/specs/community-hours.md, CH-20).
// Real screenshots: tools/screenshots/fixtures/community-opportunities.mjs (MODE=remind, reminder).
SERIES.label = 'More for admins'; SERIES.total = 6;
const SCENES = [
  title(5, 'Reminding athletes<br>to log hours', 'A to-do when you choose,<br>never on a timer',
    'Sending athletes with hours left to log a reminder, and stopping it.'),
  rscene('Who has hours left', 'Athletes’ hours', 'Hours left to log', chip('Alex', 'Admin', '#94A3B8'),
    shot('community-hours-remind', { hl: [[24, 88, 342, 24, '0:1'], [24, 132, 342, 166, '1:2'], [24, 132, 342, 324, '2:3']] }), [
      'Open **Athletes’ hours** from the **Community hours** card. It leads with how many have reached their target.',
      'A card says how many athletes still have hours to log. Nobody is reminded unless you send a reminder.',
      'Each of them gets a to-do to log their hours, and so do the parents of under 18s.',
    ]),
  rscene('Sending it', 'Athletes’ hours', 'Send the reminder', chip('Alex', 'Admin', '#94A3B8'),
    shot('community-hours-remind', { hl: [[40, 298, 310, 40, '0:1'], [40, 340, 310, 48, '1:2']], tap: [[195, 364, '1+1']] }), [
      'Choose how long it shows: 1, 2 or 4 weeks.',
      'Tap **Send the reminder**. Only an admin can send one, and nothing sends one by itself.',
    ]),
  rscene('While it shows', 'Athletes’ hours', 'While it shows', chip('Alex', 'Admin', '#94A3B8'),
    shot('community-hours-reminder', { hl: [[24, 132, 342, 124, '0:2'], [40, 262, 310, 40, '2:3'], [40, 312, 310, 40, '2:3']] }), [
      'The card says until when it shows, and how many still have the to-do. You see a count, never who.',
      'A to-do goes once they’ve logged enough, counting hours waiting for approval, or after the last day.',
      '**Send a new reminder** replaces it. **Stop the reminder** clears every to-do.',
    ]),
  end(['From <b>Athletes’ hours</b>', '1, 2 or 4 weeks, then <b>Send the reminder</b>', 'Parents of under 18s get it too'], 'Club records'),
];
