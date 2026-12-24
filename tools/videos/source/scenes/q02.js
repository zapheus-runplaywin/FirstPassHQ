SERIES.label = 'For the committee'; SERIES.total = 10;
PEOPLE.morgan = { n: 'Morgan', r: 'Committee · Secretary', c: '#FFFFFF' };
const com = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const SCENES = [
  title(2, 'Messages<br>to the club', 'Telling everyone<br>at once',
    'How a committee member sends a message to the whole club.'),
  {
    name: 'Write it',
    html: hdr('Messages', 'A message to the club', role('morgan')) + body(com(
      scr(`<div class="app-h1" style="font-size:38px">Messages</div><div class="btn" data-hl="0+0.5:1" data-tap="0+1.5">New message</div>`) +
      scr(`${back('Messages')}<div class="app-h1" style="font-size:36px">New message</div><div class="mini" data-hl="1:2">This goes to everyone in the club.</div>
        <div class="lbl">Message</div><div class="inp" style="min-height:200px"><span data-type="2+0.4">The AGM is on Tuesday 15 December at 7 pm in the clubrooms. Everyone is welcome.</span></div>
        <div class="lbl">Ask a question</div><span class="pill on">No question</span><span class="pill" data-hl="3:4">Yes / No</span><span class="pill">Got it / Not sure</span>
        <div class="btn" data-tap="4">Send</div>`, 'data-cap="1"'), 'Messages'), 400),
    captions: [
      'Open **Messages** and tap **New message**.',
      'It goes to everyone in the club, except guests, temporary helpers and, unless the club chooses, physios.',
      'Write it, up to 4,000 characters.',
      'You can ask one question with set answers, such as Yes or No.',
      'Tap **Send**. Parents and guardians of under 18s get a copy.',
    ],
  },
  {
    name: 'After sending',
    html: hdr('Messages', 'Who has read it') + body(stack(
      point('✓', 'Marked Sent', 'in your Inbox, with who has read it', '#4ADE80', 0) +
      point('A', 'One role only?', 'only admins message a single role, such as all coaches', '#94A3B8', 1) +
      point('👥', 'Coach or captain too?', 'choose A squad or team to message it instead', '#2274A5', 2)), 400),
    captions: [
      'It shows in your Inbox marked **Sent**, with who has read it.',
      'Only admins can message a single role, such as all coaches.',
      'If you also coach, manage or captain a squad or team, you can choose **A squad or team** to message it instead.',
    ],
  },
  end(['<b>New message</b> goes to the whole club', 'Parents get a copy for under 18s', 'See who has read it under Sent'], 'Surveys for the club'),
];
