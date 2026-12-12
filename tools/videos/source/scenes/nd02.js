// Approving milestones, for admins (docs/specs/milestones.md, MILE-2, MILE-3, MILE-8).
// Real screenshots: tools/screenshots/fixtures/milestones.mjs (MODE=admin).
SERIES.label = 'More for admins'; SERIES.total = 6;
const SCENES = [
  title(2, 'Approving<br>milestones', 'HQ suggests,<br>you check and approve',
    'Approving the milestones HQ suggests, adding your own, and taking one down.'),
  rscene('What HQ suggests', 'Approve milestones', 'To approve', chip('Alex', 'Admin', '#94A3B8'),
    shot('milestones-approve', { hl: [[24, 88, 122, 36, '0:1'], [24, 232, 342, 288, '1:3'], [40, 456, 310, 48, '3:4']] }), [
      'A to-do, such as **Approve 4 milestones**, opens **Approve milestones**. So does the **Milestones** card.',
      'HQ suggests games at 50 and every 50 after, years at 5 and every 5, and adults’ new club records and goals reached. It never suggests debuts.',
      'Each says how it was counted. HQ knows the team’s PlayHQ games, not who took the court, so check the count.',
      '**Approve** puts it on the wall. **Edit** lets you word it yourself first. **Not now** means it isn’t suggested again.',
    ]),
  rscene('A child’s milestone', 'Approve milestones', 'A child’s milestone', chip('Alex', 'Admin', '#94A3B8'),
    shot('milestones-approve', { y: 380, hl: [[24, 544, 342, 272, '0:2']] }), [
      'A child’s milestone, once approved, waits until a parent has said yes.',
      'Then it shows on the club’s wall like anyone’s, by first name and last initial.',
    ]),
  rscene('Adding one', 'Approve milestones', 'Add one', chip('Alex', 'Admin', '#94A3B8'),
    shot('milestones-add', { hl: [[150, 88, 88, 36, '0:1'], [24, 354, 342, 96, '1:2']] }) +
    shot('milestones-add', { y: 200, at: 'data-cap="2"', hl: [[24, 474, 342, 74, '2:3'], [24, 570, 342, 130, '3:4'], [24, 716, 342, 48, '3:4']] }), [
      'Tap **Add one** for anything else the club celebrates, such as a captaincy or a state selection.',
      'Search for the member.',
      'Write what the wall says.',
      'Choose the day, then tap **Add to the wall**.',
    ]),
  rscene('On the wall', 'Approve milestones', 'Taking one down', chip('Alex', 'Admin', '#94A3B8'),
    shot('milestones-on-wall', { hl: [[24, 148, 342, 148, '0:1'], [24, 512, 342, 192, '1:2']] }), [
      '**On the wall** lists what’s showing. **Take down** removes one for everyone, after a warning.',
      'A child’s with no parent’s yes says **Not showing**.',
    ]),
  rscene('Counts', 'Member page', 'Milestone details', chip('Alex', 'Admin', '#94A3B8'),
    shot('milestones-details', { hl: [[24, 195, 342, 72, '1:2'], [24, 295, 342, 72, '2:3'], [24, 496, 342, 48, '3:4']] }), [
      'HQ doesn’t know what happened before the club used it. So on a member’s page, open the **Milestones** card.',
      'Enter the year they joined, under **With the club since**.',
      'And **Games for the club before HQ**, from the club’s own records.',
      'Tap **Save**. Only admins approve milestones or enter counts.',
    ]),
  end(['HQ suggests, you check each count', 'A child’s needs a parent’s yes', '<b>Add one</b> for anything else'], 'The club’s tests'),
];
