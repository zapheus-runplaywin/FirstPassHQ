// Community opportunities, for athletes (docs/specs/community-hours.md, CH-10 to CH-16).
// Real screenshots: tools/screenshots/fixtures/community-opportunities.mjs.
SERIES.label = 'More for athletes'; SERIES.total = 4;
const SCENES = [
  title(4, 'Community<br>opportunities', 'Sign up to help,<br>and the hours log themselves',
    'Signing up for community hours opportunities the committee posts.'),
  rscene('What’s on', 'Community hours', 'Opportunities', chip('Mia', 'Athlete', '#93C5FD'),
    shot('community-opportunities-list', { hl: [[98, 88, 122, 36, '0:1'], [24, 148, 342, 124, '1:3'], [24, 412, 342, 124, '3:4']] }), [
      'The committee posts opportunities to help, on the **Opportunities** tab of **Community hours**. A to-do tells you when there are new ones.',
      'Each says the day and time, where, the hours each athlete is given, and how many places are taken.',
      'You never see who else signed up, only how many.',
      '**You have a place** shows on the ones you’re signed up for.',
    ]),
  rscene('Signing up', 'Opportunity', 'Sign up', chip('Mia', 'Athlete, 22', '#93C5FD'),
    shot('community-opportunity-adult', { hl: [[24, 88, 342, 300, '0:1'], [24, 412, 342, 48, '1:3']], tap: [[195, 436, '1+1']] }), [
      'Open one for the details, such as what to bring.',
      'If you’re 18 or over, tap **Sign up** and you have a place, while there’s room.',
      'There’s no waiting list. If it’s full, it says so. You can withdraw until it starts.',
    ]),
  rscene('Under 18', 'Opportunity', 'Under 18? Ask first', chip('Noah', 'Athlete, 15', '#60A5FA'),
    shot('community-opportunity-child', { hl: [[24, 412, 342, 48, '0:1'], [24, 466, 342, 44, '1:3']] }), [
      'If you’re under 18, you tap **Ask to sign up** instead.',
      'A parent or guardian says yes before you have a place, so it could fill up meanwhile.',
      'One run by someone outside the club takes under 18s only when a club adult with a Working With Children Check will be there.',
    ]),
  rscene('After it', 'Community hours', 'The hours log themselves', chip('Mia', 'Athlete', '#93C5FD'),
    shot('community-opportunities-list', { hl: [[24, 545, 342, 74, '0:2']] }), [
      'Afterwards, the committee confirms who came. The hours are logged for you, already approved.',
      'Finished ones stay on the list for 30 days.',
    ]),
  end(['Opportunities are a tab in <b>Community hours</b>', '<b>Sign up</b>, or <b>Ask to sign up</b> under 18', 'The hours log once the committee confirms'], ''),
];
