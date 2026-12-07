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
      scr(`<div class="app-h1">Messages</div><div class="seg"><div class="on">Inbox</div><div>Archived</div></div>
        <div class="card" data-hl="0+0.5:1"><b>Rehab gym times</b><div class="k">Casey · To 17 & Under Squad</div></div>
        <div class="card" data-hl="1:2"><b>Physio rooms booked</b><div class="k">Admins · To Physios</div></div>
        <div class="card"><b>Presentation night</b><div class="k">Admins · To Everyone in the club</div></div>
        <div class="card" data-hl="2:3"><b>17 & Under coaches and physios</b><div class="k">Casey: Is Priya OK to jog?</div></div>`), 'Messages'), 400),
    captions: [
      'Messages to the squads and teams you’re placed in come to you, labelled with the group, such as “To 17 & Under Squad”.',
      'So do messages to all physios, “To Physios”, and to everyone in the club.',
      'If the club uses chat groups, they sit in the same Inbox.',
    ],
  },
  {
    name: 'Chat groups',
    html: hdr('Chat groups', 'Coaches and physios', role('finley') + role('casey')) + flag('If your club has turned on Chat groups', 0) + body(phone(
      scr(`${back('Messages')}<div class="app-h1" style="font-size:34px">17 & Under coaches and physios</div>
        <div class="bubble"><div class="nm">Casey</div>Is Priya OK to jog on Thursday?</div>
        <div class="bubble me">Yes, jog only. No sprinting until Friday’s review.</div>
        <div class="row" style="position:absolute;left:30px;right:30px;bottom:20px;gap:12px"><div class="inp" style="flex:1"><span data-type="2+0.5">I’ll be at training at 6</span></div><div class="btn" style="margin:0;padding:18px 26px">Post</div></div>`), 'Messages'), 400),
    captions: [
      'You’re put in the **coaches and physios** group of each squad and team you look after. The Head Physio is in every one.',
      'Use it to talk through an athlete’s return with the coaches.',
      'Type in **Write a message** and tap **Post**. Keep medical details in the injury record, where they’re protected.',
      'An admin can also turn on **Whole squad** or **Whole team** groups, with athletes, staff and parents.',
    ],
  },
  end(['Messages to your squads, to physios and to the club', 'A <b>coaches and physios</b> group for each squad and team', 'Keep medical details in the injury record'], ''),
];
