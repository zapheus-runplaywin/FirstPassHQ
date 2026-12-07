SERIES.label = 'For athletes';
const SCENES = [
  title(7, 'Messages and<br>chat groups', 'Hear from your coaches,<br>talk with your team',
    'How to read messages, answer a question, and use your team’s chat groups.'),
  {
    name: 'Messages',
    html: hdr('Messages', 'Your inbox', role('jordan')) + body(phone(
      scr(`<div class="app-h1">Messages</div><div class="seg"><div class="on">Inbox</div><div>Archived</div></div>
        <div class="card" data-hl="0+0.8:1"><div class="row"><b>Casey Reid</b><span class="mini">Broadcast</span></div><div class="k">To 17 & Under · Training moves to Court 2 on Thursday</div></div>
        <div class="card" data-hl="1:2" data-tap="2"><div class="row"><b>Casey Reid</b><span class="mini">Broadcast</span></div><div class="k">Extra session on Saturday?</div><div style="font-weight:700;margin-top:6px">ⓘ Question: tap to answer</div></div>
        <div class="card"><b>17 & Under whole team</b><div class="k">Mia: See you all at 6</div></div>`) +
      scr(`${back('Messages')}<div class="app-h1" style="font-size:36px">Extra session on Saturday?</div><div class="app-sub">Casey Reid · To 17 & Under</div>
        <div class="card">Who can make an extra session on Saturday at 9?</div>
        <div class="btn2" data-tap="2+1.6">Yes</div><div class="btn2">No</div><div class="btn2">Not sure</div>`, 'data-cap="2+0.4"'), 'Messages'), 400),
    captions: [
      'Messages from your coaches and the club arrive in **Messages**. They’re broadcasts: they go one way, so there’s nothing to reply to.',
      'Some ask a question. The inbox says **Question: tap to answer**.',
      'Open it and tap one answer. You answer once, and there’s nothing to type.',
      'The sender and your coaches see what you picked. Other members never do.',
    ],
  },
  {
    name: 'Chat groups',
    html: hdr('Chat groups', 'Talk with your team', role('jordan')) + flag('If your club has turned on Chat groups', 0) + body(phone(
      scr(`${back('Messages')}<div class="app-h1" style="font-size:34px">17 & Under whole team</div>
        <div class="bubble"><div class="nm">Casey Reid</div>Great win on Sunday, everyone!</div>
        <div class="bubble"><div class="nm">Mia Chen</div>See you all at 6</div>
        <div class="bubble me">I’ll bring the bibs 👍</div>
        <div class="row" style="position:absolute;left:30px;right:30px;bottom:20px;gap:12px"><div class="inp" style="flex:1"><span data-type="1+0.5">Thanks Casey!</span></div><div class="btn" style="margin:0;padding:18px 26px">Post</div></div>`), 'Messages'), 430),
    captions: [
      'Your team’s chat groups are in your inbox too, beside your messages.',
      'Type in **Write a message** and tap **Post**. Everyone in the group sees it.',
      'Under 18? You can post only while one of your coaches is in the group, and your parents see every post.',
    ],
  },
  {
    name: 'Staying safe',
    html: hdr('Chat groups', 'Staying safe') + body(stack(
      point('🚫', 'Block someone', 'their posts disappear for you', '#F28B82', 0) +
      point('🛡', 'Report this message', 'raises a concern about a post', '#2274A5', 1) +
      point('👁', 'Coaches can hide a post', 'that isn’t OK', '#F1C40F', 2)), 380),
    captions: [
      'Don’t want to see someone’s posts? Open one and tap **Block**. Admins and the Child Safety Officer are told, so someone can check you’re OK.',
      'Worried about a post? Open it and tap **Report this message**.',
      'Your coaches can hide any post that isn’t OK. There are no direct messages in HQ.',
    ],
  },
  end(['Messages go one way: nothing to reply to', 'Tap to answer a question, once', 'Post in your team’s chat groups'], 'Surveys and polls'),
];
