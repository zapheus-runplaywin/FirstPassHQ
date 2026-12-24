SERIES.label = 'For Complaints Managers'; SERIES.total = 7;
const SCENES = [
  title(6, 'Following up<br>a block', 'When someone blocks<br>in a chat group',
    'What to do when a member blocks someone in a chat group.'),
  {
    name: 'You’re told',
    html: hdr('Chat groups', 'A block comes to you', role('robin')) + flag('If your club uses chat groups', 0) + body(cso(
      scr(`${robinTop()}${sgPanel(sgRow('Follow up a block in chat groups', 'Check in with the member who blocked', '', 'var(--app-amber)', 'data-hl="0+1:2"'))}`), 'Today'), 400),
    captions: [
      'A member can block someone in a chat group. A child can block anyone, but an adult can’t block a child.',
      'When they do, the admins, the Child Safety Officers and the Complaints Managers see **Follow up a block in chat groups** on Today, and a phone notification that names nobody.',
      'Nobody is told about a block they’re part of, whether they blocked or were blocked.',
    ],
  },
  {
    name: 'Follow it up',
    html: hdr('Chat groups', 'Blocks in chat groups', role('robin')) + body(cso(
      scr(`${back('Concerns')}<div class="app-h1" style="font-size:36px">Blocks in chat groups</div><div class="sec">To follow up</div>
        <div class="card" data-hl="0+0.5:1"><b>Mia Chen (under 18) blocked Sam Rivera</b><div class="k" style="font-size:21px">Tue, Dec 1, 2026 · 17 & Under coaches and captains<br>Still blocked · Waiting for a follow-up</div></div>
        <div class="lbl">What you did (optional)</div><div class="inp" style="min-height:96px"><span data-type="2+0.4">Called Mia and her mum. Mia didn’t like a joke. No worry for her safety.</span></div>
        <div class="btn" data-tap="3">Mark as followed up</div>`)), 400),
    captions: [
      'Open **Concerns**, then **Blocks in chat groups**. Waiting ones come first: who blocked whom, the day, the group, and whether they’ve since unblocked.',
      'It never shows the posts. If a concern needs them, ask through message access.',
      'Check in with the member who blocked, and for a child, their parent too. Then write what you did, if you like.',
      'Tap **Mark as followed up**. The to-do goes for everyone once one of you has followed it up, and who did it is kept.',
      'A block that’s a worry about a child becomes a concern: raise one.',
    ],
  },
  end(['Blocks come to you on Today', 'Check in with who blocked, and their parent', 'A worry about a child: raise a concern'], 'Sharing the post'),
];
