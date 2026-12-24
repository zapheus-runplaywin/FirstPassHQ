SERIES.label = 'For physios'; SERIES.total = 10;
const ptiles = (at = {}) => `<div class="row" style="gap:12px;align-items:stretch">
  <div class="card tile" ${at.i || ''}><b>Injuries</b><div class="big">2</div><div class="k">current injuries</div><div class="warn">ⓘ 1 waiting for you</div></div>
  <div class="card tile" ${at.c || ''}><b>Check-ins</b><div class="big">10/12</div><div class="k">athletes checked in today</div></div></div>`;
const ptop = (at = {}) => `<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg)">🛡 Raise a concern</span></div>${ptiles(at)}`;
const field = (l, v, at = '') => `<div class="lbl">${l}</div><div class="inp" ${at}>${v}</div>`;
const SCENES = [
  title(2, 'Confirming<br>a new injury', 'Your own first look,<br>on the record',
    'How to confirm a new injury from your own assessment, and set when they’re expected back.'),
  {
    name: 'New injury',
    html: hdr('Injuries', 'A new injury', role('finley') + role('mia')) + flag('If your club has turned on Injuries', 0) + body(phone(
      scr(`<div class="app-h1" style="font-size:40px">Injuries</div><div class="sec">Injured athletes</div>
        <div class="card" data-hl="1:2" data-tap="2"><div class="row"><b>Mia Chen</b><span class="chip">New injury to confirm</span></div><div class="k">Right wrist · logged by Sam at training</div></div>
        <div class="card"><b>Priya Shah</b><div class="k">Right hamstring · No sprinting</div></div>`) +
      scr(`${back('Injuries')}<div class="app-h1" style="font-size:38px">Right wrist</div><div class="app-sub">Mia Chen</div>
        <div class="reg"><span>Seen a physio</span><span class="k">Not yet</span></div><div class="reg"><span>Physio</span><span class="k">Waiting for a physio to confirm it</span></div>
        <div class="btn" data-tap="2+1">Confirm injury</div>`, 'data-cap="2"'), 'Team'), 400),
    captions: [
      'When an athlete or parent reports an injury, or a coach or manager logs one, for an athlete you look after, you’re asked to confirm it.',
      'It’s on your to-do list, and marked **New injury to confirm** in the injuries list. Your phone is told, without the details.',
      'Open it, and tap **Confirm injury**.',
    ],
  },
  {
    name: 'Confirm it',
    html: hdr('Injuries', 'Confirm the injury', role('finley')) + body(phone(
      scr(`<div class="app-h1" style="font-size:40px">Confirm the injury</div>
        <div class="lbl">Your assessment (optional)</div><div class="inp" style="min-height:130px"><span data-type="0+0.5">Seen at training: mild sprain, no swelling. Ice after sessions.</span></div>
        <div class="lbl">Expected back</div><div class="inp" style="text-align:center">Mon, Dec 21, 2026</div>
        <span class="pill">In 1 week</span><span class="pill on" data-hl="1:2">2 weeks</span><span class="pill">4 weeks</span><span class="pill">6 weeks</span>
        <div class="btn" data-tap="2+0.5">Confirm</div>`), 'Team'), 400),
    captions: [
      'Add your assessment if you like, such as what you saw at training. You don’t need to have seen a report.',
      'Choose **Expected back**: 1, 2, 4 or 6 weeks, or a day.',
      'Tap **Confirm**. It shows who confirmed it and when, and your assessment goes in its history, read by everyone who sees the injury, coaches included.',
      'One confirmation is enough: the to-do goes for the athlete’s other physios. An under 18’s shows once a parent has given consent.',
    ],
  },
  end(['New injuries are on your to-do list', '<b>Confirm injury</b>, with your assessment', 'Choose <b>Expected back</b>'], 'Adding a physio update'),
];
