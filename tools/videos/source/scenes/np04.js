// A child's community hours and opportunities, for parents (docs/specs/community-hours.md, CH-4, CH-12, CH-17, CH-18).
// Real screenshots: tools/screenshots/fixtures/community-hours.mjs and community-opportunities.mjs.
SERIES.label = 'More for parents'; SERIES.total = 4;
const SCENES = [
  title(4, 'Your child’s<br>community hours', 'Logging for them,<br>and saying yes to sign-ups',
    'Your child’s community hours, logging hours for them, and their sign-ups.'),
  rscene('Their hours', 'Family tab', 'Your child’s hours', chip('Li', 'Parent', 'var(--app-accent)'),
    shot('community-hours-guardian', { hl: [[24, 148, 342, 188, '0:1'], [24, 360, 342, 48, '1:2'], [24, 432, 342, 242, '2:4']] }), [
      'When your club has turned on **Community hours**, the **Family** tab has a card for your child: their approved hours against their goal, and what’s waiting.',
      'You can **Log hours** for your child, the same way they do. The log names you.',
      'Until the committee approves it, you can **Change** it or **Withdraw** it.',
      'If the committee sends a log back, a to-do tells you, with their reason on the log.',
    ]),
  rscene('Their sign-ups', 'Opportunity', 'Say yes or no', chip('Li', 'Parent', 'var(--app-accent)'),
    shot('community-opportunity-parent', { hl: [[24, 412, 342, 22, '0:1'], [24, 440, 342, 48, '1:2'], [24, 496, 342, 48, '2:3']], tap: [[195, 464, '1+1']] }), [
      'When your child asks to sign up for an opportunity, a to-do asks you to **Say yes or no**.',
      'Tap **Say yes** and they have a place. If it’s full, they join the waiting list, and your yes covers the place when it comes.',
      '**Say no** and they can’t ask again for that one. You can still sign them up yourself later.',
    ]),
  rscene('Your part', 'Opportunity', 'Only you can say yes', chip('Li', 'Parent', 'var(--app-accent)'),
    shot('community-opportunity-parent', { hl: [[24, 88, 342, 300, '0:3']] }), [
      'Only a verified parent or guardian answers: not your child, a coach or the committee. You can also sign them up, or put them on a waiting list, yourself.',
      'One run by someone outside the club takes under 18s only when a club adult with a Working With Children Check will be there. Once your child turns 18, they look after their own hours.',
      'Once your child has a place, it shows on your **Calendar** and **Today** too.',
    ]),
  end(['Their hours are in the <b>Family</b> tab', '<b>Log hours</b> for your child', '<b>Say yes</b> before they hold a place'], ''),
];
