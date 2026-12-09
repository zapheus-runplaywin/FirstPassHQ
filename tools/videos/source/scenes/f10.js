SERIES.label = 'For physios'; SERIES.total = 10;
const ptiles = (at = {}) => `<div class="row" style="gap:12px;align-items:stretch">
  <div class="card tile" ${at.i || ''}><b>Injuries</b><div class="big">2</div><div class="k">current injuries</div><div class="warn">ⓘ 1 waiting for you</div></div>
  <div class="card tile" ${at.c || ''}><b>Check-ins</b><div class="big">10/12</div><div class="k">athletes checked in today</div></div></div>`;
const ptop = (at = {}) => `<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid #333;background:#000">🛡 Raise a concern</span></div>${ptiles(at)}`;
const field = (l, v, at = '') => `<div class="lbl">${l}</div><div class="inp" ${at}>${v}</div>`;
const SCENES = [
  title(10, 'Messages and<br>chat groups', 'What reaches you,<br>and your groups',
    'Which messages reach you as a physio, and your chat groups with the coaches.'),
  {
    name: 'Messages',
    html: hdr('Messages', 'What reaches you', role('finley')) + body(phone(
      scr(`${mtop()}${mchips(['Groups', 'Messages'])}${mhead('Today')}
        ${mrow('Casey Reid', 'To 17 & Under Squad: Rehab gym times', { tag: 'Broadcast', at: 'data-hl="0+0.5:1"' })}
        ${mrow('Dana Admin', 'To Physios: Physio rooms booked', { tag: 'Broadcast', when: '2:15 pm', at: 'data-hl="1:2"' })}
        ${mrow('Dana Admin', 'To Everyone in the club: Presentation night', { tag: 'Broadcast', when: '9:05 am' })}
        ${mrow('17 & Under coaches and physios', 'Casey: Is Priya OK to jog?', { icon: '👥', when: '8:40 am', at: 'data-hl="2:3"' })}`), 'Messages'), 400),
    captions: [
      'Messages to the squads and teams you’re placed in come to you, labelled with the group, such as “To 17 & Under Squad”.',
      'So do messages to all physios, “To Physios”, and to everyone in the club.',
      'If the club uses chat groups, they sit in the same Inbox.',
    ],
  },
  {
    name: 'Chat groups',
    html: hdr('Chat groups', 'Coaches and physios', role('finley') + role('casey')) + flag('If your club has turned on Chat groups', 0) + body(phone(
      scr(`${gtop('17 & Under coaches and physios', '4 people')}
        ${gpost('Casey Reid', 'Is Priya OK to jog on Thursday?', '5:38 pm')}
        ${gmine('Yes, jog only. No sprinting until Friday’s review.', '5:40 pm · Read by 2 of 3')}
        ${gbox('<span data-type="2+0.5">I’ll be at training at 6</span>', 'data-hl="2:3"')}`), 'Messages'), 400),
    captions: [
      'You’re put in the **coaches and physios** group of each squad and team you look after. The Head Physio is in every one.',
      'Use it to talk through an athlete’s return with the coaches.',
      'Type in **Write a message** and tap the arrow to post. Keep medical details in the injury record, where they’re protected.',
      'An admin can also turn on **Whole squad** or **Whole team** groups, with athletes, staff and parents.',
    ],
  },
  end(['Messages to your squads, to physios and to the club', 'A <b>coaches and physios</b> group for each squad and team', 'Keep medical details in the injury record'], ''),
];
