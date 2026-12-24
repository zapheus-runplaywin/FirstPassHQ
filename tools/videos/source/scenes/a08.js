SERIES.label = 'For athletes';
const SCENES = [
  title(8, 'Surveys<br>and polls', 'Have your say',
    'How to answer a survey or poll from your club, coach or captain.'),
  {
    name: 'Answer a survey',
    html: hdr('Surveys', 'Answer a survey', role('jordan')) + body(phone(
      scr(`<div class="sec" style="margin-top:0">Needs you</div>${todo('Answer: End of season survey', 'Closes Fri 18 Dec', 'data-hl="0+0.5:1" data-tap="1"')}`) +
      scr(`<div class="app-h1" style="font-size:36px">End of season survey</div>
        <div class="card" data-hl="2:3" style="font-size:22px"><b>Anonymous</b>: nobody can see who gave which answers.</div>
        <div class="lbl">How much did you enjoy the season?</div><div class="row" style="gap:6px">${[1, 2, 3, 4, 5].map((n) => `<span style="flex:1;text-align:center;border-radius:12px;padding:12px 0;font-weight:700;${n === 4 ? 'background:var(--app-accent);color:#000' : 'background:var(--app-line)'}">${n}</span>`).join('')}</div>
        <div class="lbl">What should we do more of? (optional)</div><div class="inp" style="min-height:90px"><span data-type="3+0.5">More match play at training</span></div>
        <div class="btn" data-tap="4+0.4">Send answers</div>`, 'data-cap="1+0.4"'), 'Today'), 400),
    captions: [
      'A survey you need to answer shows in your to-do list until you answer it, or it closes.',
      'Tap it to open it.',
      'The top says how your answers are kept: **Anonymous**, **Named**, or **Name optional**, where you choose.',
      'Answer each question. Ones marked optional can be skipped.',
      'Tap **Send answers**. You can’t change them once they’re sent.',
    ],
  },
  {
    name: 'Who sees answers',
    html: hdr('Surveys', 'Who sees your answers') + body(stack(
      point('🏛', 'From the committee or club', 'the sender, committee and admins', '#2274A5', 0) +
      point('📋', 'From your coach', 'the coach, and admins for longer surveys', '#F75C03', 1) +
      point('⭐', 'A poll from your captain', 'the captain and your coaches and managers', 'var(--app-accent)', 2) +
      point('👥', 'Never other members', 'they may see totals, never names', '#4ADE80', 3)), 380),
    captions: [
      'Each survey says who sees the answers. For a club survey: the sender, the committee and admins.',
      'For a coach’s survey: the coach, and admins for anything longer than a quick poll.',
      'For a captain’s poll: the captain and your team’s coaches and managers.',
      'Never other members. Your team may see the totals, but never names.',
    ],
  },
  end(['Surveys show in your to-do list', 'Check how your answers are kept', 'Answers can’t be changed once sent'], 'Game goals'),
];
