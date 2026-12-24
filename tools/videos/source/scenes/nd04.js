// The community hours target, extra hours and adjusting an athlete's hours, for admins (docs/specs/community-hours.md, CH-2, CH-3, CH-21, CH-22).
// Real screenshots: tools/screenshots/fixtures/community-hours.mjs (MODE=admin, settings, roles).
SERIES.label = 'More for admins'; SERIES.total = 6;
const SCENES = [
  title(4, 'Community hours<br>target and extra hours', 'The season’s target,<br>and more for some athletes',
    'Setting the season’s community hours target, extra hours for chosen athletes, and adjusting an athlete’s hours.'),
  rscene('The card', 'Community hours', 'Your three jobs', chip('Alex', 'Admin', '#94A3B8'),
    shot('community-hours-admin', { hl: [[24, 148, 342, 298, '0:1'], [24, 454, 342, 94, '1:2']], tap: [[195, 501, '1+1']] }), [
      'With **Community hours** on, its card is in the **Club** tab. Like the committee, you approve hours, see every athlete’s, and read the **Season report**.',
      'Tap **Target and extra hours**.',
    ]),
  rscene('Who it’s for', 'Target and extra hours', 'Who it applies to', chip('Alex', 'Admin', '#94A3B8'),
    shot('community-hours-roles', { hl: [[18, 88, 354, 60, '0:1'], [24, 172, 342, 64, '1:2']] }), [
      'At the top, choose **Who community hours apply to**. It starts on **Athletes**. Tap **Coaches** or **Managers** to give them community hours too.',
      'Each then has a target, logs their own hours for the committee to approve, and signs up to opportunities. Taking a role off keeps its hours for when you choose it again.',
    ]),
  rscene('The target', 'Target and extra hours', 'The season’s target', chip('Alex', 'Admin', '#94A3B8'),
    shot('community-hours-settings', { y: 30, hl: [[24, 245, 342, 52, '0:2'], [24, 320, 342, 82, '0:1'], [24, 420, 342, 82, '2:3'], [24, 588, 342, 48, '3:4']] }), [
      'Set the hours each of them aims for this season, in half hours.',
      'A new season keeps this target until you change it.',
      'Name the club’s extra hours once for everyone, such as AUSTEAM.',
      'Tap **Save**.',
    ]),
  rscene('Extra hours', 'Community hours', 'Extra hours for an athlete', chip('Alex', 'Admin', '#94A3B8'),
    shot('community-hours-admin-person', { hl: [[24, 88, 342, 188, '0:1'], [24, 302, 342, 44, '1:2']] }) +
    shot('community-hours-extra', { at: 'data-cap="2"', hl: [[24, 175, 342, 72, '2:3'], [24, 272, 342, 48, '3:4']] }), [
      'To give an athlete extra hours, open **Athletes’ hours** and tap the athlete.',
      'Tap **Change AUSTEAM hours**, named for what your club calls them.',
      'Type their extra hours for this season, or leave it empty for none. They don’t carry into next season.',
      'Tap **Save**. Their goal is now the target plus their extra hours. You can’t set your own.',
    ]),
  rscene('Adjusting hours', 'Community hours', 'Adjust hours', chip('Alex', 'Admin', '#94A3B8'),
    shot('community-hours-adjusted', { hl: [[24, 352, 342, 48, '0:1']], tap: [[195, 376, '0+1.6']] }) +
    shot('community-hours-adjust', { y: 80, at: 'data-cap="1"', hl: [[24, 212, 250, 36, '1:2'], [24, 300, 342, 245, '2:3'], [24, 652, 342, 48, '3:4']], tap: [[195, 676, '3+1']] }), [
      'Hours done before the season started, or agreed afterwards? On the athlete’s page, tap **Adjust hours**.',
      'Choose **Add hours** or **Take hours away**.',
      'Type the hours, in half hours, and the reason. The athlete, their parents if they’re under 18, the committee and admins see both, with your name.',
      'Tap **Add 2 hours**. They count at once, with nothing to approve. You never adjust your own hours, or your own child’s.',
    ]),
  rscene('Adjusted', 'Community hours', 'With the logs', chip('Alex', 'Admin', '#94A3B8'),
    shot('community-hours-adjusted', { hl: [[24, 88, 342, 168, '0:1'], [24, 424, 342, 202, '1:3']] }), [
      'Their hours go up straight away.',
      'The adjustment shows above their logs, with the reason, who made it and the day.',
      '**Remove** takes it away. It’s kept, marked as removed, and no longer counts.',
    ]),
  end(['<b>Target and extra hours</b> on the card', 'Athletes, coaches or managers', 'Extra hours, under the club’s own name', '<b>Adjust hours</b> on an athlete’s page'], 'Reminding athletes to log hours'),
];
