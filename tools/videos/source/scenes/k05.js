SERIES.label = 'For Complaints Managers'; SERIES.total = 7;
const SCENES = [
  title(5, 'Reading messages<br>for a concern', 'Asking, reading,<br>and who knows',
    'How to ask to read one member’s messages when a concern needs it.'),
  {
    name: 'Nobody reads others’ messages',
    html: hdr('Messages', 'Private by default') + body(stack(
      point('🔒', 'Nobody reads them', 'messages they didn’t send or get, admins included', '#94A3B8', 0) +
      point('🛡', 'Unless a concern needs it', 'you ask, and an admin answers', '#F472B6', 1) +
      point('24h', 'For 24 hours', 'read only, and only by you', '#F1C40F', 2)), 400),
    captions: [
      'Nobody reads messages they didn’t send or get. Admins included.',
      'When a concern needs it, you can ask to read one member’s messages, and an admin answers.',
      'If approved, you can read them for 24 hours, read only.',
    ],
  },
  {
    name: 'Ask',
    html: hdr('Messages', 'Ask to read messages', role('robin')) + body(cso(
      scr(`${back('Concern')}<div class="sec">Messages</div>
        <div class="btn2" data-hl="0+0.4:1" data-tap="0+1.4">Ask to read messages</div>`) +
      scr(`<div class="lbl">Whose messages</div>
        <span class="pill on" data-hl="1:2">Who the concern is about: Sam Alder</span><span class="pill">Who raised the concern: Logan</span><span class="pill">Someone else involved</span>
        <div class="lbl">From</div><div class="inp">‹ Sun, Nov 8, 2026 ›</div>
        <div class="lbl">To</div><div class="inp" data-hl="2:3">‹ Mon, Dec 7, 2026 ›</div>
        <div class="lbl">Why you need to read them</div><div class="inp" style="min-height:96px"><span data-type="3+0.4">Check what Sam sent the under 16s after 9 pm, and to whom.</span></div>
        <div class="btn" data-tap="4">Send to an admin</div>`, 'data-cap="1"')), 400),
    captions: [
      'Open an open concern and tap **Ask to read messages**.',
      'Choose whose: someone the concern is about, who raised it, or **Someone else involved**.',
      'Choose the dates: up to 90 days at a time, starting with the last 30.',
      'Say why you need to read them, without the concern’s details.',
      'Tap **Send to an admin**. You can’t ask about yourself, or on a closed concern.',
    ],
  },
  {
    name: 'Read',
    html: hdr('Messages', 'Read, for 24 hours', role('robin')) + body(cso(
      scr(`<div style="font-size:24px"><b>Messages · 21 hours 59 minutes left</b></div><div class="k" style="font-size:21px;margin-bottom:12px">Read only. Every list and every message you open is recorded with this request.</div>
        <div class="card" data-hl="1:2"><div class="row"><b>Sent by Sam Alder</b><span class="mini">Thu, Nov 19</span></div><div class="k" style="font-size:21px">To Under 16s</div><div style="font-size:23px">Come to training early on your own on Thursday so we can talk.</div></div>
        <div class="card"><div class="row"><b>Sent by Sam Alder</b><span class="mini">Thu, Nov 12</span></div><div class="k" style="font-size:21px">To Under 16s</div><div class="y" style="font-size:21px">Tap to read</div></div>
        <div class="card" data-hl="2:3"><b>Who read what</b><div class="k" style="font-size:20px">Mon, Dec 7, 9:31 AM · Robin listed the messages</div></div>`)), 400),
    captions: [
      'Once an admin approves, Today shows **Read the messages you were approved to read**. Open the request and tap **Show the messages**.',
      'Every message they sent or got between the dates is listed. Tap one to read it. Nothing can be changed, forwarded or answered.',
      'Every list and message you open is recorded under **Who read what**. After 24 hours it closes. Ask again if you need more.',
      'Nobody is told: not the member, not their parents, not the committee. Requests and their logs are never removed.',
    ],
  },
  {
    name: 'Answering for an admin',
    html: hdr('Messages', 'When no admin is free', role('robin')) + body(stack(
      point('A', 'An admin answers', 'not the one who asked, or anyone involved', '#94A3B8', 0) +
      point('⚖', 'Or you, if none is free', 'when you’re not involved yourself', '#FCA5A5', 1) +
      point('✎', 'Write your reasons', 'at least 10 characters, kept for good', '#F1C40F', 2)), 400),
    captions: [
      'An admin answers each request, but never one they made, one for their own messages, or one on a concern about them.',
      'If no admin is free to answer, another Child Safety Officer or Complaints Manager who isn’t involved answers instead. That can be you.',
      'Write your justification to approve, or your reasons to refuse, then tap **Approve for 24 hours** or **Refuse**. What you write is kept with the request for good.',
    ],
  },
  end(['Ask from an open concern', 'An admin approves for 24 hours', 'Every message opened is recorded'], 'Following up a block'),
];
