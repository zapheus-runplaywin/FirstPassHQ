SERIES.label = 'For everyone'; SERIES.total = 5;
const inboxRow = (who, to, txt, o = {}) => `<div class="card" ${o.at || ''} style="padding:14px 20px;${o.style || ''}"><div class="row"><b>${o.dot ? '<span class="y">●</span> ' : ''}${who}</b><span class="mini">${o.when || '4:10 pm'}</span></div><div class="k" style="font-size:20px">${to}</div><div style="font-size:22px">${txt}</div></div>`;
const SCENES = [
  title(2, 'Your<br>Inbox', 'Find, tidy and<br>quieten messages',
    'How to find a message, archive it, pin or mute a group, and block someone in a chat group.'),
  {
    name: 'The Inbox',
    html: hdr('Messages', 'One Inbox', role('jordan')) + flag('If your club uses Messages', 0) + body(phone(
      scr(`<div class="app-h1">Messages</div>
        <div class="seg" data-hl="0+0.5:1"><div class="on">Inbox 2</div><div>Archived</div></div>
        <div class="inp" style="min-height:0;padding:12px 20px;font-size:22px;color:#A3A3A3" data-hl="2:3">Search messages</div>
        <div style="margin:10px 0 6px" data-hl="3:4"><span class="pill on" style="font-size:20px;padding:8px 16px">All</span><span class="pill" style="font-size:20px;padding:8px 16px">Messages</span><span class="pill" style="font-size:20px;padding:8px 16px">Groups</span></div>
        <div class="row" style="margin-bottom:8px"><span class="y" style="font-weight:700;font-size:22px" data-hl="4:5">2 unread</span><span class="mini" data-hl="5:6">Mark all read</span></div>
        <div data-hl="1:2" style="border-radius:20px">${inboxRow('Casey Coach', 'To 17 & Under · Broadcast', 'Training moves to Court 3 this week.', { dot: 1 })}</div>
        ${inboxRow('17 & Under · Team', 'Chat group', 'Alex: Bibs are in the blue bag.', { dot: 1, when: '2:30 pm' })}
        ${inboxRow('Sam Manager', 'To 17 & Under · Broadcast', 'Uniform orders close Friday.', { when: 'Yesterday' })}`), 'Messages'), 400),
    captions: [
      '**Messages** has one **Inbox** for everything: messages you got, your chat groups, and anything you sent.',
      'An unread message has a dot, and its sender in bold. Opening it marks it as read, and the sender can see that you’ve read it.',
      '**Search messages** finds a message by who sent it, or any words in it. Nothing you type there is sent anywhere.',
      '**All**, **Messages** and **Groups** show everything, only messages, or only your chat groups.',
      'The unread count is a filter. Tap it to see only what’s unread, and again to see everything.',
      '**Mark all read** clears every dot at once. Senders still see those messages as not read, because you didn’t open them.',
    ],
  },
  {
    name: 'Swipe left',
    html: hdr('Messages', 'Swipe left', role('jordan')) + body(phone(
      scr(`<div class="app-h1">Messages</div><div class="seg"><div class="on">Inbox 2</div><div>Archived</div></div>
        <div style="position:relative;margin-bottom:16px" data-hl="0+0.5:2"><div style="position:absolute;right:0;top:0;bottom:0;display:flex;border-radius:20px;overflow:hidden"><span style="background:#3F3F46;display:grid;place-items:center;width:130px;font-weight:700;font-size:22px" data-hl="2:3">More</span><span style="background:#F1C40F;color:#000;display:grid;place-items:center;width:130px;font-weight:700;font-size:22px" data-hl="1:2">Archive</span></div>
          <div style="margin-right:270px">${inboxRow('17 & Under · Team', 'Chat group', 'Alex: Bibs are in…', { style: 'margin-bottom:0' })}</div></div>
        <div class="card" data-cap="2" style="padding:8px 24px"><div class="reg">Mark as unread</div><div class="reg">Open group</div><div class="reg" data-hl="3:4">Pin to the top</div><div class="reg" style="border:0" data-hl="4:5">Mute notifications</div></div>`), 'Messages'), 400),
    captions: [
      'Swipe a message or a group to the left, to show **More** and **Archive**.',
      '**Archive** moves it to **Archived**, and **Undo** shows for a moment. It only moves your own copy. Messages can’t be deleted.',
      '**More** has **Mark as unread**, to come back to it later. The sender still sees that you’ve read it.',
      'For a group, **Pin to the top** keeps it first in your Inbox. You can pin up to three groups.',
      '**Mute notifications** stops a busy group’s notifications. It stays in your Inbox with its count.',
      'In **Archived**, swipe left and tap **Move to inbox** to bring something back.',
    ],
  },
  {
    name: 'Questions and reporting',
    html: hdr('Messages', 'In a message', role('jordan')) + body(phone(
      scr(`${back('Messages')}<div class="card"><div class="row"><b>Casey Coach</b><span class="mini">4:10 pm</span></div><div class="k" style="font-size:20px">To 17 & Under</div><div style="margin-top:8px">Extra session Friday?</div>
        <div data-hl="0+0.5:2" style="border-radius:16px;margin-top:10px"><span class="pill on" data-tap="1+0.8">Yes</span><span class="pill">No</span><span class="pill">Not sure</span></div></div>
        <div class="btn2" data-hl="2:3">Mark as unread</div>
        <div class="btn2" data-hl="3:4" style="border-color:#F1C40F">🛡 Report this message</div>`), 'Messages'), 400),
    captions: [
      'Some messages ask a question. Your Inbox says **Question: tap to answer**.',
      'Open it and tap one answer. You answer once, and there’s nothing to type.',
      'Messages go one way: nobody replies to them. Conversations happen only in chat groups.',
      '**Report this message** raises a concern about it, and the concern keeps a copy.',
    ],
  },
  {
    name: 'In a chat group',
    html: hdr('Chat groups', 'Reactions and blocking') + flag('If your club uses chat groups', 0) + body(stack(
      point('👍', 'React to a post', 'press and hold it, if your club has reactions on. One reaction per post', '#F1C40F', 0) +
      point('🚫', 'Block someone', 'open one of their posts, tap Block, then Block again', '#F28B82', 1) +
      point('🛡', 'The club follows up', 'admins and safeguarding officers are told, to check you’re OK', '#2274A5', 2) +
      point('👪', 'Under 18s', 'can block anyone. An adult can’t block a child', '#4ADE80', 3)), 380),
    captions: [
      'In a chat group, press and hold a post to react to it, if your club has switched reactions on. You have one reaction per post, and there are no written replies.',
      'If you don’t want to see someone’s posts, open one of their posts and tap **Block**, then **Block** again. Their posts disappear from all your groups.',
      'The club’s admins and safeguarding officers are told, so someone can check you’re OK. They see who blocked whom, never the posts.',
      'A member under 18 can block anyone. An adult can’t block a member under 18. If a child’s posts worry you, ask the group’s coach to hide the post.',
    ],
  },
  end(['One <b>Inbox</b> for messages and groups', 'Swipe left to archive, pin or mute', '<b>Report this message</b> raises a concern'], 'Notifications and your details'),
];
