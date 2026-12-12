// Posting community opportunities, the waiting list and confirming who came (docs/specs/community-hours.md, CH-10 to CH-17).
// Real screenshots: tools/screenshots/fixtures/community-opportunities.mjs (MODE=committee, post, signups).
SERIES.label = 'More for the committee'; SERIES.total = 3;
const SCENES = [
  title(2, 'Posting community<br>opportunities', 'Places to help,<br>and the hours logged for you',
    'Posting an opportunity, who signed up, and confirming who came.'),
  rscene('Posting', 'Community hours', 'Post an opportunity', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('community-opportunities-committee', { hl: [[24, 148, 342, 48, '0:1']], tap: [[195, 172, '0+1.2']] }) +
    shot('community-opportunity-post', { at: 'data-cap="1"', hl: [[24, 88, 342, 180, '1:2'], [24, 290, 342, 330, '2:3']] }), [
      'In **Community hours**, open **Opportunities** and tap **Post an opportunity**.',
      'Say what it is and where.',
      'One day, with a start and finish. It must start in the future. Then the hours each athlete is given, the places, or none for no limit, and any details.',
    ]),
  rscene('Run outside the club', 'Opportunity', 'Run by someone else', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('community-opportunity-post', { y: 600, hl: [[24, 846, 342, 30, '0:1'], [24, 990, 342, 220, '1:3']] }), [
      'Run by an organisation outside the club? Turn on **Run by someone outside the club** and say who runs it.',
      'It takes under 18s only when you name a club adult who will be there, with a current Working With Children Check.',
      'They see who signed up. The organiser gets nothing from the app. Tap **Post**.',
    ]),
  rscene('Who signed up', 'Opportunity', 'Who signed up', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('community-opportunity-signups', { hl: [[24, 236, 342, 76, '2:3'], [24, 336, 342, 168, '1:2'], [24, 528, 342, 192, '3:4']] }), [
      'Until it starts you can change it, or cancel it. The committee, admins and the named adult see who signed up. Everyone else sees a count.',
      'Once it has started, a to-do asks you to **Confirm who came**. For each athlete, tap **Came** or **Didn’t come**.',
      '**Came** logs the hours for them, already approved. **Didn’t come** logs nothing.',
      'A parent may have signed up their child. You never confirm your own sign-up, or your own child’s.',
    ]),
  rscene('The waiting list', 'Opportunity', 'The waiting list', chip('Kim', 'Committee, Secretary', '#FFFFFF'),
    shot('community-opportunities-committee', { hl: [[24, 336, 342, 124, '0:1']] }) +
    shot('community-opportunity-waitlist', { at: 'data-cap="1"', hl: [[24, 160, 342, 30, '1:2'], [24, 544, 342, 300, '2:4']] }), [
      'A full one says so, with how many places it has and how many are waiting.',
      '**Who signed up** lists the places first.',
      'Then the waiting list, in turn: first come, first served. A child is on it only once a parent has said yes.',
      'When a place opens, such as someone withdrawing or you adding places, it goes straight to the first in line. Nobody waiting can be marked as came.',
    ]),
  end(['<b>Post an opportunity</b> on the Opportunities tab', 'Under 18s need a named club adult', 'A full one fills from its waiting list', '<b>Came</b> logs the hours'], 'The community hours season report'),
];
