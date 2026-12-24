// A child's milestones and the parent's yes (docs/specs/milestones.md, MILE-3, MILE-4;
// whole-club wall, Matt, 11 December 2026).
// Real screenshots: tools/screenshots/fixtures/milestones.mjs (MODE=parent and child).
SERIES.label = 'More for parents'; SERIES.total = 4;
const SCENES = [
  title(2, 'Your child’s<br>milestones', 'Celebrated only with your yes',
    'How your child’s milestones are shown, and the yes only a parent can give.'),
  rscene('Your yes', 'Consent', 'The Milestones question', chip('Dana', 'Parent'),
    shot('milestones-consent', { hl: [[24, 278, 342, 160, '0:3']], tap: [[330, 303, '2+1']] }), [
      'When your club has turned on **Milestones**, your child’s consent screen has a **Milestones** question. Open it from your child in the **Family** tab.',
      'Say yes and, when your child reaches a milestone such as 50 games or a state selection, an admin can show it on the club’s wall.',
      'It’s up to you. Only a verified parent or guardian can answer, not your child or a coach.',
    ]),
  rscene('Who sees it', 'Milestones', 'First name and last initial', chip('Mia', 'Athlete, 15', '#93C5FD'),
    shot('milestones-child', { hl: [[24, 262, 342, 94, '0:2'], [24, 252, 342, 356, '2:3']] }), [
      'Your child’s milestone shows by first name and last initial, like **Mia C.** here. Never their surname.',
      'It’s on the club’s wall, which the club’s members see. Guests and temporary helpers don’t.',
      'Members under 18 see the same wall. Nobody can like it, share it or comment on it, and there are no photos.',
    ]),
  rscene('Changing your mind', 'Consent', 'Changing your mind', chip('Dana', 'Parent'),
    shot('milestones-consent', { hl: [[300, 280, 66, 41, '0:2']] }), [
      'Turn the answer off at any time and your child’s milestones stop showing. They are kept, and come back if you say yes again.',
      'An admin checks and approves every milestone before it shows.',
    ]),
  end(['Your yes, on your child’s consent screen', 'First name and last initial, on the club’s wall', 'Change your mind at any time'], 'Your child’s tests'),
];
