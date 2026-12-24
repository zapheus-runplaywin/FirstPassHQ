SERIES.label = 'For Child Safety Officers'; SERIES.total = 10;
const SCENES = [
  title(1, 'Your role as<br>Child Safety Officer', 'The Safeguarding panel<br>and its traffic lights',
    'What HQ gives you as the club’s Child Safety Officer, and where your work shows up.'),
  {
    name: 'Your post',
    html: hdr('Your role', 'Child Safety Officer', role('jo')) + body(stack(
      point('🛡', 'Named by an admin', 'Club, Safety and conduct, Safeguarding', 'var(--app-accent)', 0) +
      point('✓', 'A current check', 'you need a Working With Children Check', '#4ADE80', 1) +
      point('☎', 'Members can find you', 'on every Raise a concern screen', '#2274A5', 2) +
      point('♥', 'The welfare contact', 'for athletes who want to talk to someone', '#F472B6', 3)), 380),
    captions: [
      'An admin names you as **Child Safety Officer** under **Club**, **Safety and conduct**, **Safeguarding**.',
      'You need a current Working With Children Check. If it lapses, you stop seeing concerns until it’s recorded again.',
      'Every member sees your name on **Raise a concern**, with the club’s other contacts.',
      'You’re also the club’s welfare contact. Athletes who want to talk are pointed to you.',
    ],
  },
  {
    name: 'Safeguarding panel',
    html: hdr('Every day', 'Start on Today', role('jo')) + body(cso(
      scr(`${joTop()}${sgPanel(
        sgRow('Look at 1 new concern', 'Refer child abuse and serious crimes to Police straight away', 'Urgent', '#E5484D', 'data-hl="2:3"') +
        sgRow('Look at 1 athlete flagged 3 times this week', 'Low check-in scores on 3 of the last 7 days', '', '#64748B'),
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
    html: hdr('At a glance', 'Three traffic lights', role('jo')) + body(stack(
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
    html: hdr('Your tools', 'Under Concerns', role('jo')) + body(cso(
      scr(`<div class="app-h1" style="font-size:38px">Concerns</div>${lights()}
        <div class="btn2" data-hl="0+0.5:1">Message access</div>
        <div class="btn2">Export the register as a PDF</div>
        <div class="btn2" data-hl="1:2">Wellbeing flags (1 to look at)</div>
        <div class="btn2" data-hl="1:2">Training load patterns</div>
        <div class="btn2" data-hl="2:3">Blocks in chat groups</div>
        <div class="sec">Open</div>${ccard('C-0007', 'Fri, Dec 4', 'Something at training on Thursday worried me…', 'Received · child’s safety · from Logan')}`)), 400),
    captions: [
      '**Concerns** holds the register: open concerns first, newest at the top.',
      'Below the buttons: **Wellbeing flags** and **Training load patterns**, where your club uses check-ins.',
      'And **Blocks in chat groups**, where your club uses chat groups. Each has its own video in this set.',
      'The Complaints Managers and admins see concerns too. Nobody ever sees a concern about themselves, you included.',
    ],
  },
  end(['The <b>Safeguarding</b> panel tops Today', 'Red new, orange in progress, green closed', 'Nobody sees a concern about themselves'], 'Opening a concern'),
];
