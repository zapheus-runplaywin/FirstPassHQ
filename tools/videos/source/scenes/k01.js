SERIES.label = 'For Complaints Managers'; SERIES.total = 7;
const SCENES = [
  title(1, 'Your role as<br>Complaints Manager', 'The Safeguarding panel<br>and its traffic lights',
    'What HQ gives you as the club’s Complaints Manager, and where your work shows up.'),
  {
    name: 'Your post',
    html: hdr('Your role', 'Complaints Manager', role('robin')) + body(stack(
      point('🛡', 'Named by an admin', 'Club, Safety and conduct, Safeguarding', 'var(--app-accent)', 0) +
      point('✓', 'A current check', 'you need a Working With Children Check', '#4ADE80', 1) +
      point('☎', 'Members can find you', 'on every Raise a concern screen', '#2274A5', 2) +
      point('⚖', 'You lead complaints', 'concerns that don’t involve a child’s safety', '#FCA5A5', 3)), 380),
    captions: [
      'An admin names you as **Complaints Manager** under **Club**, **Safety and conduct**, **Safeguarding**. Nobody can hold this post and Child Safety Officer too.',
      'You need a current Working With Children Check. If it lapses, you stop seeing concerns until it’s recorded again.',
      'Every member sees your name on **Raise a concern**, with the club’s other contacts.',
      'You lead every concern that doesn’t involve a child’s safety. The Child Safety Officer leads those that do.',
    ],
  },
  {
    name: 'Safeguarding panel',
    html: hdr('Every day', 'Start on Today', role('robin')) + body(cso(
      scr(`${robinTop()}${sgPanel(
        sgRow('Look at 1 new concern', 'Refer child abuse and serious crimes to Police straight away', 'Urgent', '#E5484D', 'data-hl="2:3"') +
        sgRow('C-0009 has had nothing recorded for a while', 'You lead this concern', 'Important', 'var(--app-accent)'),
        { h: 'data-hl="1+1:2"' })}
        <div class="sec" data-cap="3">Next up</div><div class="mini" data-cap="3">Training · Tue 5:30 PM</div>`), 'Today'), 400),
    captions: [
      'Your post shows as a title under your roles on **Today**.',
      'The **Safeguarding** panel sits at the very top of Today, before the calendar. Tap its heading to open the concerns register.',
      'Your safeguarding work is listed in it, most pressing first. A new concern is marked **Urgent** until someone records something.',
      'While any of it is waiting, Today never says you’re set for the day.',
    ],
  },
  {
    name: 'Traffic lights',
    html: hdr('At a glance', 'Three traffic lights', role('robin')) + body(stack(
      point('1', 'Red: New', 'nobody has recorded anything yet', '#E5484D', 0) +
      point('2', 'Orange: In progress', 'a note, referral or status change is recorded', '#F28C28', 1) +
      point('1', 'Green: Closed, 4 weeks', 'concerns closed in the last 4 weeks', '#30A46C', 2) +
      point('#', 'Counts only', 'never what a concern says or who it’s about', '#94A3B8', 3)), 380),
    captions: [
      'Red, **New**, counts concerns nobody has recorded anything about yet.',
      'Orange, **In progress**, counts open concerns someone has acted on. One moves from red to orange the moment anyone records a step.',
      'Green counts concerns closed in the last 4 weeks.',
      'The lights show counts only, never what a concern says or who it’s about.',
    ],
  },
  {
    name: 'What you see',
    html: hdr('Your tools', 'Under Concerns', role('robin')) + body(cso(
      scr(`<div class="app-h1" style="font-size:38px">Concerns</div>${lights()}
        <div class="btn2" data-hl="1:2">Message access</div>
        <div class="btn2">Export the register as a PDF</div>
        <div class="btn2" data-hl="2:3">Blocks in chat groups</div>
        <div class="sec">Open</div>${ccard('C-0009', 'Mon, Nov 30', 'A parent shouted at the umpire after the 17s game…', 'Received · from Sam')}`)), 400),
    captions: [
      '**Concerns** holds the register: open concerns first, newest at the top.',
      '**Message access** holds your requests to read a member’s messages for a concern.',
      'And **Blocks in chat groups**, where your club uses chat groups. Each has its own video in this set.',
      'The Child Safety Officers and admins see concerns too. Nobody ever sees a concern about themselves, you included.',
    ],
  },
  end(['The <b>Safeguarding</b> panel tops Today', 'Red new, orange in progress, green closed', 'Nobody sees a concern about themselves'], 'Opening a concern'),
];
