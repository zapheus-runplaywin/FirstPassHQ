SERIES.label = 'For managers'; SERIES.total = 10;
const SCENES = [
  title(5, 'Messages and<br>chat groups', 'Tell the whole team,<br>and see who’s read it',
    'How to message your team, see who has read it, ask a quick question, and use your chat groups.'),
  {
    name: 'Send a message',
    html: hdr('Messages', 'Send to your team', role('sam')) + body(phone(
      scr(`${mtop()}${mchips(['Groups', 'Messages', 'Sent'])}${mhead('Today')}
        ${mrow('Dana Admin', 'To Everyone in the club: Presentation night tickets are on sale', { tag: 'Broadcast', when: '9:05 am' })}
        ${mrow('17 & Under coaches and managers', 'Sam: Bibs are in the kit bag', { icon: '👥', when: '8:40 am' })}
        <div class="btn" style="position:absolute;right:30px;bottom:30px;padding:20px 30px" data-tap="1+0.6">＋ New message</div>`) +
      scr(`<div class="app-h1" style="font-size:40px">New message</div><div class="lbl">Send to</div><span class="pill on">17 & Under · Team</span>
        <div class="lbl">Message</div><div class="inp" style="min-height:200px"><span data-type="2+0.3">Uniforms are in. Collect yours at training on Thursday.</span></div>
        <div class="btn" data-tap="3+0.4">Send</div>`, 'data-cap="1+1.2"'), 'Messages'), 400),
    captions: [
      'Messages reach everyone in your team in one go.',
      'Open **Messages** and tap **New message**, at the bottom right. Choose the team. If you manage just one, it’s already chosen.',
      'Write your message.',
      'Tap **Send**. Parents of athletes under 18 always get a copy.',
    ],
  },
  {
    name: 'Who has read it',
    html: hdr('Messages', 'Who has read it?', role('sam')) + body(phone(
      scr(`${mtop()}${mchips(['Groups', 'Messages', 'Sent'], 'Sent')}${mhead('Today')}
        ${mrow('To 17 & Under', 'Uniforms are in. Collect yours at training on Thursday.', { tag: 'Sent', icon: '➤', at: 'data-hl="0+0.5:1" data-tap="1"', under: '<div class="bar"><i style="width:64%"></i></div><div class="mini" style="font-size:19px;margin-top:4px">Read by 14 of 22</div>' })}`) +
      scr(`${back('Messages')}${mopen('Sam Rivera', '17 & Under', 'Mon 7 Dec, 4:10 pm', ['▣'])}
        <div style="font-size:25px;line-height:1.35;margin-bottom:18px">Uniforms are in. Collect yours at training on Thursday.</div>
        <div style="font-size:22px;line-height:1.35"><b>Read by 14 of 22</b><div class="bar" style="margin:8px 0 12px"><i style="width:64%"></i></div><div data-hl="1+0.6:2" style="border-radius:12px"><b>Not read yet</b>: Tom Ward, Logan Lee, Ben Ward, Ava Jones, Zoe Park, Lily Tran, Noah Kim, Grace Hill</div><div class="y" style="font-weight:700;margin-top:14px">Who has read it, and when ⌄</div></div>`, 'data-cap="1+0.6"'), 'Messages'), 400),
    captions: [
      'Your message sits in your Inbox marked **Sent**, with how many have read it. A bar fills as they do.',
      'Open it to see exactly who has and hasn’t read it. **Not read yet** comes first: those are the people to follow up.',
      'Nobody else reads your messages, admins included.',
    ],
  },
  {
    name: 'Ask a question',
    html: hdr('Messages', 'Ask a quick question', role('sam')) + body(phone(
      scr(`<div class="app-h1" style="font-size:40px">New message</div>
        <div class="inp" style="min-height:90px">Can you help with the BBQ on Saturday?</div>
        <div class="lbl">Ask a question</div><span class="pill">No question</span><span class="pill">Yes / No</span><span class="pill on" data-hl="0+1:1">Yes / No / Not sure</span><span class="pill">Got it / Not sure</span><span class="pill">My own answers</span>
        <div class="lbl">Share the totals with everyone it goes to</div><span class="pill">No, just me</span><span class="pill on" data-hl="1:2">Yes, the totals</span>
        <div class="btn">Send</div>`) +
      scr(`${back('Messages')}<div class="app-h1" style="font-size:34px">BBQ on Saturday?</div>
        <div class="card" style="font-size:23px"><b>Question</b><div class="k" style="margin:4px 0 8px">12 answered</div><div class="row"><b>Not sure (2): follow up</b></div><div>Priya Shah</div><div>Jordan Lee (answered by Logan Lee)</div><div style="margin-top:8px"><b>Yes (9)</b></div><div>Mia Chen</div><div>Ella Brooks</div><div style="margin-top:8px"><b>No (1)</b></div><div>Tom Ward</div><div style="margin-top:8px"><b>Not answered yet (10)</b></div><div class="k">Ben Ward</div></div>
        <div class="btn2" data-hl="4:5">Close question</div>`, 'data-cap="2+0.6"'), 'Messages'), 400),
    captions: [
      'Need a quick answer, like who can help at the BBQ? Under **Ask a question**, pick a set of answers, or write your own.',
      'Choose **Yes, the totals** if the team should see how many picked each answer. They never see names.',
      'Everyone taps one answer, once. Parents can answer for their child.',
      'You see each answer with the names under it. **Not sure** comes first, marked **follow up**.',
      'Tap **Close question** when you have what you need. There’s no written reply: a real question back comes to you at training.',
    ],
  },
  {
    name: 'Chat groups',
    html: hdr('Chat groups', 'You’re put in automatically', role('sam')) + flag('If your club has turned on Chat groups', 0) + body(stack(
      point('1', 'Coaches and managers', 'of each squad and team you manage', '#F75C03', 1) +
      point('2', 'All managers', 'everyone managing a current squad or team', 'var(--app-accent)', 2) +
      point('3', 'Whole team', 'athletes, staff and parents, if an admin turns it on', '#2274A5', 3) +
      point('🛡', 'Under 18s', 'post only while a coach is in the group; parents see every post', '#4ADE80', 4)), 380),
    captions: [
      'Chat groups sit in your **Messages** Inbox, beside your messages. Type in the box at the bottom, and tap the arrow to post.',
      'You’re put in your team’s **coaches and managers** group automatically.',
      'And **All managers**, with everyone managing a squad or team at the club.',
      'An admin can also turn on a **Whole team** group: athletes, staff, and the parents of under 18s.',
      'Members under 18 post only while a coach is in the group, and their parents see every post. There are no direct messages.',
    ],
  },
  end(['<b>New message</b> reaches the whole team and their parents', '<b>Ask a question</b> for a quick answer', 'You’re in your team’s chat groups automatically'], 'Surveys and polls'),
];
