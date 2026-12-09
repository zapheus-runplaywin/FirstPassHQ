const SCENES = [
  title(8, 'Messages', 'Tell the whole team,<br>and see who’s read it',
    'How to send a message to your team, see who has read it, and ask a quick question.'),
  {
    name: 'Send a message',
    html: hdr('Messages', 'Send to your team', role('casey')) + body(phone(
      scr(`<div class="app-h1">Messages</div><div class="seg"><div class="on">Inbox</div><div>Archived</div></div><span class="pill on">All</span><span class="pill">Messages</span><span class="pill">Groups</span><span class="pill">Sent</span>
        <div class="card"><b>Club news</b><div class="k">Presentation night tickets are on sale</div></div>
        <div class="card"><b>17 & Under coaches and managers</b><div class="k">Sam: Bibs are in the kit bag</div></div>
        <div class="btn" style="position:absolute;right:30px;bottom:30px;padding:20px 30px" data-tap="1+0.6">＋ New message</div>`) +
      scr(`<div class="app-h1" style="font-size:40px">New message</div><div class="lbl">Send to</div><span class="pill on">17 & Under · Team</span>
        <div class="lbl">Message</div><div class="inp" style="min-height:200px"><span data-type="2+0.3">Training moves to Court 2 on Thursday. Bring water and a jumper.</span></div>
        <div class="btn" data-tap="3+0.4">Send</div>`, 'data-cap="1+1.2"'), 'Messages'), 400),
    captions: [
      'Messages reach everyone in your team in one go.',
      'Open **Messages** and tap **New message**, at the bottom right. Choose the team. If you coach just one, it’s already chosen.',
      'Write your message.',
      'Tap **Send**. Parents of athletes under 18 always get a copy.',
    ],
  },
  {
    name: 'Who has read it',
    html: hdr('Messages', 'Who has read it?', role('casey')) + body(phone(
      scr(`<div class="app-h1">Messages</div><div class="seg"><div class="on">Inbox</div><div>Archived</div></div><span class="pill">All</span><span class="pill">Messages</span><span class="pill">Groups</span><span class="pill on">Sent</span>
        <div class="card" data-hl="0+0.5:1" data-tap="1"><b>Training moves to Court 2</b><div class="k">17 & Under · Sent</div><div class="row mini" style="margin-top:6px"><span>Read by 14 of 22</span></div><div class="bar"><i style="width:64%"></i></div></div>`) +
      scr(`${back('Messages')}<div class="app-h1" style="font-size:36px">Training moves to Court 2</div>
        <div class="card" style="font-size:23px"><b>Read by 14 of 22</b><div class="bar" style="margin:8px 0 12px"><i style="width:64%"></i></div><div class="row" data-hl="1+0.6:2"><b class="sec r" style="margin:6px 0">Not read yet</b><span class="k">8 people</span></div><div>Tom Ward</div><div>Logan Lee</div><div>Ben Ward</div><div class="row" style="margin-top:12px"><b>Read</b><span class="k">14 people ⌄</span></div></div>`, 'data-cap="1+0.6"'), 'Messages'), 400),
    captions: [
      'Your message sits in your Inbox marked **Sent**, with how many have read it. A bar fills as they do, with a green tick once everyone has.',
      'Open it to see exactly who has and hasn’t read it. **Not read yet** comes first: those are the people to follow up.',
      'Nobody else reads your messages, admins included.',
    ],
  },
  {
    name: 'Ask a question',
    html: hdr('Messages', 'Ask a quick question', role('casey')) + body(phone(
      scr(`<div class="app-h1" style="font-size:40px">New message</div>
        <div class="inp" style="min-height:90px">Who can make an extra session on Saturday at 9?</div>
        <div class="lbl">Ask a question</div><span class="pill">No question</span><span class="pill">Yes / No</span><span class="pill on" data-hl="0+1:1">Yes / No / Not sure</span><span class="pill">Got it / Not sure</span><span class="pill">My own answers</span>
        <div class="lbl">Share the totals with everyone it goes to</div><span class="pill">No, just me</span><span class="pill on" data-hl="1:2">Yes, the totals</span>
        <div class="btn">Send</div>`) +
      scr(`${back('Messages')}<div class="app-h1" style="font-size:34px">Extra session on Saturday?</div>
        <div class="card" style="font-size:23px"><b>Question</b><div class="k" style="margin:4px 0 8px">12 answered</div><div class="row"><b>Not sure (2): follow up</b></div><div>Priya Shah</div><div>Jordan Lee (answered by Logan Lee)</div><div style="margin-top:8px"><b>Yes (9)</b></div><div>Mia Chen</div><div>Ella Brooks</div><div style="margin-top:8px"><b>No (1)</b></div><div>Tom Ward</div><div style="margin-top:8px"><b>Not answered yet (10)</b></div><div class="k">Ben Ward</div></div>
        <div class="btn2" data-hl="4:5">Close question</div>`, 'data-cap="2+0.6"'), 'Messages'), 400),
    captions: [
      'Need a quick answer? Under **Ask a question**, pick a set of answers, or write your own.',
      'Choose **Yes, the totals** if the team should see how many picked each answer. They never see names.',
      'Everyone taps one answer, once. Parents can answer for their child.',
      'You see each answer with the names under it. **Not sure** comes first, marked **follow up**.',
      'Tap **Close question** when you have what you need. There’s no written reply: a real question back comes to you at training.',
    ],
  },
  end(['<b>New message</b> reaches the whole team and their parents', 'See who has and hasn’t read it', '<b>Ask a question</b> for a quick answer'], 'Chat groups'),
];
