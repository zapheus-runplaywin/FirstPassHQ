SERIES.label = 'For physios'; SERIES.total = 10;
const ptiles = (at = {}) => `<div class="row" style="gap:12px;align-items:stretch">
  <div class="card tile" ${at.i || ''}><b>Injuries</b><div class="big">2</div><div class="k">current injuries</div><div class="warn">ⓘ 1 waiting for you</div></div>
  <div class="card tile" ${at.c || ''}><b>Check-ins</b><div class="big">10/12</div><div class="k">athletes checked in today</div></div></div>`;
const ptop = (at = {}) => `<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg)">🛡 Raise a concern</span></div>${ptiles(at)}`;
const field = (l, v, at = '') => `<div class="lbl">${l}</div><div class="inp" ${at}>${v}</div>`;
const SCENES = [
  title(7, 'Wellbeing<br>flags', 'Low check-in scores<br>from your athletes',
    'What a wellbeing flag is, which ones come to you, and what to do.'),
  {
    name: 'Wellbeing flags',
    html: hdr('Wellbeing flags', 'Low scores', role('finley')) + flag('If your club uses Daily check-ins', 0) + body(phone(
      scr(`<div class="app-h1" style="font-size:40px">Injuries</div>${crow('<b>Wellbeing flags</b><div class="k" style="font-size:21px">2 athletes in 14 days</div>', 'data-hl="1:2" data-tap="2"')}
        <div class="sec">Injured athletes</div><div class="card"><b>Priya Shah</b><div class="k">Right hamstring</div></div>`) +
      scr(`${back('Injuries')}<div class="app-h1" style="font-size:38px">Wellbeing flags</div><div class="mini">The last 14 days</div>
        <div class="card" style="border-left:6px solid #F28B82" data-hl="3:4"><div class="row"><b>Ella Brooks</b><span class="chip">3 days in 7</span></div><div class="k">Sat 5 Dec · lowest 2 · Fri 4 Dec · lowest 1 · Wed 2 Dec · lowest 2</div></div>
        <div class="card"><b>Priya Shah</b><div class="k">Tue 1 Dec · lowest 2</div></div>
        <div class="btn2" data-hl="4:5">Raise a concern</div>`, 'data-cap="2"'), 'Team'), 400),
    captions: [
      'A score of 2 or less on any daily check-in question flags the athlete.',
      'Unless the club chooses otherwise, adult athletes’ flags come to the physios who look after them. Open **Wellbeing flags** at the top of **Injuries**.',
      'It lists the last 14 days: the day and the lowest score. Never the answers or the athlete’s note.',
      'Anyone flagged on 3 days in 7 comes first, and Today asks you to look at them.',
      'Worried? Talk to the athlete, or **Raise a concern** from the same page.',
    ],
  },
  {
    name: 'Under 18s',
    html: hdr('Wellbeing flags', 'Under 18s') + body(stack(
      point('🛡', 'The Child Safety Officer', 'always gets under 18s’ flags', 'var(--app-accent)', 0) +
      point('☑', 'Under 18s: also include physios', 'if the club turns it on, you get them too', '#2274A5', 1) +
      point('👁', 'Recorded', 'each opening is in the child’s record views', '#4ADE80', 2)), 400),
    captions: [
      'Under 18s’ flags always go to the Child Safety Officer.',
      'If the club turns on **Under 18s: also include physios**, they come to you too, once a parent has consented to check-ins.',
      'Each time you open the page, it’s recorded in that child’s record views.',
    ],
  },
  end(['<b>Wellbeing flags</b> at the top of Injuries', 'The day and lowest score only', '3 days in 7 comes first'], 'Check-in averages'),
];
