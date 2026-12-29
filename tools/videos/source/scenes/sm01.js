// Starting selector mode for a guest selector on a club tablet, for admins (Matt, 29 December 2026:
// "this isn’t going to be obvious"; docs/specs/selections.md, SEL-37 to SEL-39).
// Real screenshots: ../../retake-process-shots.sh.
SERIES.label = 'Selections for admins'; SERIES.total = 1;
const dana = chip('Dana', 'Admin', '#94A3B8');
// A tablet scene, under the usual header.
const tscene = (name, tag, heading, who, shotName, views, captions) =>
  ({ name, html: hdr(tag, heading, who) + ptablet(shotName, views), captions });
const SCENES = [
  title(1, 'Setting up a tablet<br>for a guest selector', 'Selector mode, from start<br>to log out',
    'Setting up a club tablet for a guest selector, with selector mode.'),
  { name: 'What selector mode is',
    html: hdr('Before you start', 'What selector mode is', dana) + plines([
      ['For a selector from outside the club, with no account of their own', '0'],
      ['The tablet opens one selection round, in their name, and nothing else', '1'],
      ['They need a current Working With Children Check first', '2'],
      ['The round is already open. You need a club tablet with HQ on it', '3'],
    ], 420),
    captions: [
      'Selector mode is for a selector from outside the club, who doesn’t have an account of their own.',
      'The tablet opens one selection round, in their name, and nothing else in the app.',
      'They need a current Working With Children Check first, like every selector.',
      'You can do the first steps on your phone, before the day. The last ones are on the club’s tablet.',
    ] },
  rscene('Open the round', 'Step 1', 'Open the round', dana,
    shot('sel-admin-rounds', { hl: [[24, 278, 342, 152, '0:2']], tap: [[195, 354, '1+1']] }) +
    shot('sel-admin-add', { at: 'data-cap="2"', hl: [[130, 218, 118, 40, '2:3']] }), [
      'Open **Club**. Under **Season**, open **Selection rounds and criteria**.',
      'Then open the round they’re helping with.',
      'Tap **Selectors**.',
    ]),
  rscene('Add the guest', 'Step 2', 'Add the guest', dana,
    shot('sel-admin-guest', { y: 1250, hl: [[24, 1350, 342, 440, '0:1'], [40, 1540, 310, 170, '1:2'], [204, 1720, 150, 54, '2:3']], tap: [[279, 1748, '2+1']] }), [
      'Tap **Add a selector**, then **Add a guest with no account**.',
      'Enter their full name, and their date of birth checked against ID. They must be 18 or over.',
      'Tap **Add guest**. Their member page opens.',
    ]),
  rscene('Record their check', 'Step 3', 'Record their check', dana,
    shot('sel-admin-member', { hl: [[250, 104, 118, 44, '0:1'], [24, 462, 342, 56, '1:2']], tap: [[195, 490, '1+1']] }) +
    shot('sel-admin-check', { at: 'data-cap="2"', hl: [[24, 284, 342, 186, '2:3']] }), [
      'Tap **Checks** on their page.',
      'Tap **Add and check their card**.',
      'Enter the card, and follow the four steps to the end. They can’t be a selector until this is done.',
    ]),
  rscene('Make them a selector', 'Step 4', 'Make them a selector', dana,
    shot('sel-admin-add', { y: 1000, hl: [[24, 1182, 342, 52, '0:2']], tap: [[195, 1206, '0+2']] }), [
      'Go back to the round’s **Selectors**. Tap **Add a selector**, then their name, with guest beside it.',
      'If their name isn’t there, their check isn’t finished yet.',
    ]),
  tscene('Start it on the tablet', 'Step 5', 'Start it on the tablet', dana, 'sel-guest-start',
    [[640, 390, [14, 744, 832, 360]], [640, 390, [60, 900, 400, 66]], [640, 390, [430, 1026, 370, 66]], [640, 390, [14, 744, 832, 360]]], [
      'On the club’s tablet, sign in to HQ and open the same round. On **Selectors**, tap **Start selector mode on this tablet**.',
      'Choose when it logs out by itself: after 2, 4, 8 or 12 hours.',
      'Tap **Start and sign me out**. You’re signed out of this tablet. Your phone stays signed in.',
      'If the round has more than one guest, you choose who it is for here too.',
    ]),
  { name: 'Keep them in the app',
    html: hdr('Step 6', 'Keep the tablet in HQ', dana) + plines([
      ['HQ can’t stop someone opening another app. The tablet can', '0'],
      ['iPad: Settings, Accessibility, Guided Access. Then press the top button three times', '1'],
      ['Android: Settings, Security, App pinning. Then pin HQ from your recent apps', '2'],
      ['Do it after selector mode has started, just before you hand it over', '3'],
    ], 420),
    captions: [
      'HQ can’t stop someone opening another app, but the tablet can.',
      'On an iPad, turn on **Guided Access** in Settings, under Accessibility. Then, in HQ, press the top button three times to start it.',
      'On an Android tablet, turn on **App pinning** in Settings, under Security. Then open your recent apps, tap the HQ icon, and pin it. Some tablets name it differently.',
      'Do this after selector mode has started, just before you hand the tablet over.',
    ] },
  tscene('Hand it over', 'Step 7', 'Hand it over', chip('Robin', 'Guest selector', '#F1C40F'), 'sel-guest-pin',
    [[0, 0, [44, 20, 772, 426]], [0, 0, [44, 78, 772, 198], 'sel-guest-home'], [500, 0, [44, 832, 772, 138], 'sel-guest-sign']], [
      'Hand them the tablet. They choose a PIN of four numbers, and type it twice. Don’t ask them for it.',
      'They tap **Open the round**, and write what they see like any other selector.',
      'They sign each summary with their PIN. The tablet also asks for it after ten minutes without use.',
    ]),
  tscene('When they finish', 'Step 8', 'When they finish', chip('Robin', 'Guest selector', '#F1C40F'), 'sel-guest-home',
    [[0, 0, [44, 330, 772, 58]], [0, 0, [44, 330, 772, 58]], [0, 0, [44, 78, 772, 198]]], [
      'They tap **Log out**, then **Yes, log out**, and give the tablet back. What they saved is kept.',
      'That is the only way out. It leads to sign-in, never back to you.',
      'If they forget their PIN, they log out, and you start it again.',
    ]),
  rscene('Check from your phone', 'Any time', 'Check from your phone', dana,
    shot('sel-admin-used', { y: 1250, hl: [[24, 1640, 342, 124, '0:1'], [40, 1770, 310, 56, '1:2']] }), [
      '**Club tablets used** shows who had each tablet, who started it, and how many summaries were signed on it.',
      'If a tablet is left behind, tap **End it from here**. It logs out the next time it’s used.',
    ]),
  end(['Add the guest, and <b>record their check</b>', 'On the tablet: <b>Start selector mode</b>', 'They choose the PIN, and <b>Log out</b> to finish'], ''),
];
