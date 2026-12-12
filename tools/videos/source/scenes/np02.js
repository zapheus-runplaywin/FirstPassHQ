// A child's milestones and the parent's yes (docs/specs/milestones.md, MILE-3, MILE-4).
// Real screenshots: tools/screenshots/fixtures/milestones.mjs (MODE=parent and child).
SERIES.label = 'More for parents'; SERIES.total = 4;
const SCENES = [
  title(2, 'Your child’s<br>milestones', 'Celebrated only with your yes',
    'How your child’s milestones are shown, and the yes only a parent can give.'),
  rscene('Your yes', 'Consent', 'The Milestones question', chip('Dana', 'Parent'),
    shot('milestones-consent', { hl: [[24, 60, 342, 255, '0:3']], tap: [[332, 185, '2+1']] }), [
      'When your club has turned on **Milestones**, your child’s consent screen has a **Milestones** question. Open it from your child in the **Family** tab.',
      'Say yes and, when your child reaches a milestone such as a debut or 50 games, an admin can show it.',
      'It’s up to you. Only a verified parent or guardian can answer, not your child or a coach.',
    ]),
  rscene('Who sees it', 'Milestones', 'Inside their own teams', chip('Mia', 'Athlete, 15', '#93C5FD'),
    shot('milestones-child', { hl: [[24, 152, 342, 100, '0:2'], [24, 152, 342, 296, '2:3']] }), [
      'Your child’s milestone shows by first name only.',
      'Only to your child, their parents, and the people in their own squads and teams. Never to the rest of the club, admins and the committee included.',
      'Members under 18 see only the newest five in their own squads and teams. Nobody can like it, share it or comment on it.',
    ]),
  rscene('Changing your mind', 'Consent', 'Changing your mind', chip('Dana', 'Parent'),
    shot('milestones-consent', { hl: [[300, 165, 66, 44, '0:2']] }), [
      'Turn the answer off at any time and your child’s milestones stop showing. They are kept, and come back if you say yes again.',
      'An admin checks and approves every milestone before it shows.',
    ]),
  end(['Your yes, on your child’s consent screen', 'First name only, inside their own teams', 'Change your mind at any time'], 'Your child’s tests'),
];
