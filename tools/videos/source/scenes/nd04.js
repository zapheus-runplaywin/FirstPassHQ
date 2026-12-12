// The community hours target and extra hours, for admins (docs/specs/community-hours.md, CH-2, CH-3).
// Real screenshots: tools/screenshots/fixtures/community-hours.mjs (MODE=admin, settings).
SERIES.label = 'More for admins'; SERIES.total = 6;
const SCENES = [
  title(4, 'Community hours<br>target and extra hours', 'The season’s target,<br>and more for some athletes',
    'Setting the season’s community hours target, and extra hours for chosen athletes.'),
  rscene('The card', 'Community hours', 'Your three jobs', chip('Alex', 'Admin', '#94A3B8'),
    shot('community-hours-admin', { hl: [[24, 148, 342, 298, '0:1'], [24, 454, 342, 94, '1:2']], tap: [[195, 501, '1+1']] }), [
      'With **Community hours** on, its card is in the **Club** tab. Like the committee, you approve hours, see every athlete’s, and read the **Season report**.',
      'Tap **Target and extra hours**.',
    ]),
  rscene('The target', 'Target and extra hours', 'The season’s target', chip('Alex', 'Admin', '#94A3B8'),
    shot('community-hours-settings', { hl: [[24, 88, 342, 50, '0:1'], [24, 155, 342, 72, '0:2'], [24, 255, 342, 72, '2:3'], [24, 416, 342, 48, '3:4']] }), [
      'Set the hours every athlete aims for this season, in half hours.',
      'A new season keeps this target until you change it. Only athletes have a target.',
      'Name the club’s extra hours once for everyone, such as AUSTEAM.',
      'Tap **Save**.',
    ]),
  rscene('Extra hours', 'Community hours', 'Extra hours for an athlete', chip('Alex', 'Admin', '#94A3B8'),
    shot('community-hours-admin-person', { hl: [[24, 88, 342, 188, '0:1'], [24, 300, 342, 48, '1:2']] }) +
    shot('community-hours-extra', { at: 'data-cap="2"', hl: [[24, 175, 342, 72, '2:3'], [24, 272, 342, 48, '3:4']] }), [
      'To give an athlete extra hours, open **Athletes’ hours** and tap the athlete.',
      'Tap **Change AUSTEAM hours**, named for what your club calls them.',
      'Type their extra hours for this season, or leave it empty for none. They don’t carry into next season.',
      'Tap **Save**. Their goal is now the target plus their extra hours. You can’t set your own.',
    ]),
  end(['<b>Target and extra hours</b> on the card', 'One target a season, for athletes', 'Extra hours, under the club’s own name'], 'Reminding athletes to log hours'),
];
