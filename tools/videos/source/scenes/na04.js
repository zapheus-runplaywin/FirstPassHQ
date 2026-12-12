// Community opportunities, for athletes (docs/specs/community-hours.md, CH-10 to CH-18).
// Real screenshots: tools/screenshots/fixtures/community-opportunities.mjs.
SERIES.label = 'More for athletes'; SERIES.total = 4;
const SCENES = [
  title(4, 'Community<br>opportunities', 'Sign up to help,<br>and the hours log themselves',
    'Signing up for community hours opportunities the committee posts.'),
  rscene('What’s on', 'Community hours', 'Opportunities', chip('Mia', 'Athlete', '#93C5FD'),
    shot('community-opportunities-list', { hl: [[98, 88, 122, 36, '0:1'], [24, 148, 342, 124, '1:3'], [24, 544, 342, 124, '3:4']] }), [
      'The committee posts opportunities to help, on the **Opportunities** tab of **Community hours**. A to-do tells you when there are new ones.',
      'Each says the day and time, where, the hours each athlete is given, and how many places are taken.',
      'You never see who else signed up, only how many.',
      '**You have a place** shows on the ones you’re signed up for.',
    ]),
  rscene('Signing up', 'Opportunity', 'Sign up', chip('Mia', 'Athlete, 22', '#93C5FD'),
    shot('community-opportunity-adult', { hl: [[24, 88, 342, 300, '0:1'], [24, 412, 342, 48, '1:3']], tap: [[195, 436, '1+1']] }), [
      'Open one for the details, such as what to bring.',
      'If you’re 18 or over, tap **Sign up** and you have a place, while there’s room.',
      'You can withdraw until it starts. Your place then goes to the next person on the waiting list.',
    ]),
  rscene('Full', 'Opportunity', 'The waiting list', chip('Mia', 'Athlete, 22', '#93C5FD'),
    shot('community-opportunity-waiting', { hl: [[24, 288, 342, 22, '0:1'], [24, 346, 342, 44, '1:2'], [24, 396, 342, 48, '2:3']] }), [
      'When one is full, it says how many are waiting. Tap **Join the waiting list**.',
      'It tells you your turn, such as **You’re 2nd on the waiting list**. If a place opens, it’s yours straight away, and a to-do tells you.',
      '**Leave the waiting list** gives up your turn. Joining again starts at the back.',
    ]),
  rscene('Under 18', 'Opportunity', 'Under 18? Ask first', chip('Noah', 'Athlete, 15', '#60A5FA'),
    shot('community-opportunity-child', { hl: [[24, 412, 342, 48, '0:1'], [24, 466, 342, 44, '1:3']] }), [
      'If you’re under 18, you tap **Ask to sign up** instead.',
      'A parent or guardian says yes before you have a place, so it could fill up meanwhile. If it’s full, you tap **Ask to join the waiting list**.',
      'One run by someone outside the club takes under 18s only when a club adult with a Working With Children Check will be there.',
    ]),
  rscene('Your calendar', 'Event', 'On your calendar', chip('Mia', 'Athlete', '#93C5FD'),
    shot('community-opportunity-calendar', { hl: [[24, 88, 342, 376, '0:1'], [24, 488, 342, 48, '1:2']], tap: [[195, 512, '1+1']] }), [
      'Once you have a place, it shows on your **Calendar** and on **Today**. Not one you’re only waiting for.',
      'Tap **Open the opportunity** for the details, or to withdraw.',
    ]),
  rscene('After it', 'Community hours', 'The hours log themselves', chip('Mia', 'Athlete', '#93C5FD'),
    shot('community-opportunities-list', { hl: [[24, 676, 342, 76, '0:2']] }), [
      'Afterwards, the committee confirms who came. The hours are logged for you, already approved.',
      'Finished ones stay on the list for 30 days.',
    ]),
  end(['Opportunities are a tab in <b>Community hours</b>', '<b>Sign up</b>, or <b>Ask to sign up</b> under 18', 'Full? <b>Join the waiting list</b>', 'The hours log once the committee confirms'], ''),
];
