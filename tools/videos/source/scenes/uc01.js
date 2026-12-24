// Bringing athletes in for a tour, and Not touring, for head coaches (docs/specs/tours.md, TOUR-9 to TOUR-11).
// Real screenshots: tools/screenshots/fixtures/tours.mjs (MODE=coach, bringin).
SERIES.label = 'Newer, for coaches'; SERIES.total = 3;
const SCENES = [
  title(1, 'Bringing athletes<br>in for a tour', 'When some of the team<br>can’t make it',
    'Adding athletes to your team for a tour, and marking an athlete not touring.'),
  rscene('Going', 'Tour roster', 'Who is on the tour', chip('Sam', 'Head Coach', 'var(--app-accent)'),
    shot('tours-going-coach', { hl: [[112, 152, 84, 36, '0:1'], [24, 212, 342, 48, '1:2']], tap: [[195, 236, '1+1']] }), [
      'Open the tour from **Tours** in your **Team** tab, then **Going**.',
      'If the admin let this tour **Bring in athletes**, the head coach sees **Bring in athletes**. Tap it.',
    ]),
  rscene('Choosing', 'Bring in athletes', 'From your squad', chip('Sam', 'Head Coach', 'var(--app-accent)'),
    shot('tours-bring-in', { hl: [[18, 90, 354, 60, '0:1'], [24, 220, 342, 82, '1:2']], tap: [[195, 262, '1+1']] }), [
      'The list starts with your squad’s athletes. Athletes from outside it show only if the admin allowed that for this tour, and anyone touring with another team is never offered.',
      'Tap an athlete to bring them in.',
    ]),
  rscene('Brought in', 'Tour roster', 'For the tour only', chip('Sam', 'Head Coach', 'var(--app-accent)'),
    shot('tours-going-coach', { y: 720, hl: [[24, 1114, 342, 106, '0:2'], [40, 1166, 158, 40, '2:3']] }), [
      'They keep their own team. For the tour’s days, and a few days either side, they’re also in yours: its roster, chat groups and games.',
      'It ends by itself after the tour. A child brought in has the same protections as in their own team.',
      '**Take off the tour** ends it early. Any jobs they hadn’t done go back to the managers.',
    ]),
  rscene('Not touring', 'Tour roster', 'When someone can’t go', chip('Sam', 'Head Coach', 'var(--app-accent)'),
    shot('tours-going-coach', { hl: [[24, 440, 342, 110, '0:1']], tap: [[110, 510, '0+1.4']] }), [
      'When one of your athletes can’t go, tap **Not touring** beside them. They stay in the team, but come off the tour: no jobs, and it leaves their calendar and their parents’.',
      '**Put back** undoes it. The managers and admins can do this too.',
    ]),
  end(['<b>Going</b>, then <b>Bring in athletes</b>', 'They keep their own team', '<b>Take off the tour</b> ends it early', '<b>Not touring</b> for anyone who can’t go'], 'Bringing an athlete in for a game'),
];
