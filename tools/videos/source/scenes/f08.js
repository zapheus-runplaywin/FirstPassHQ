SERIES.label = 'For physios'; SERIES.total = 10;
const ptiles = (at = {}) => `<div class="row" style="gap:12px;align-items:stretch">
  <div class="card tile" ${at.i || ''}><b>Injuries</b><div class="big">2</div><div class="k">current injuries</div><div class="warn">ⓘ 1 waiting for you</div></div>
  <div class="card tile" ${at.c || ''}><b>Check-ins</b><div class="big">10/12</div><div class="k">athletes checked in today</div></div></div>`;
const ptop = (at = {}) => `<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg)">🛡 Raise a concern</span></div>${ptiles(at)}`;
const field = (l, v, at = '') => `<div class="lbl">${l}</div><div class="inp" ${at}>${v}</div>`;
const SCENES = [
  title(8, 'Check-in<br>averages', 'How the club’s<br>squads are going',
    'How to read the check-in averages for every squad and team.'),
  {
    name: 'Averages',
    html: hdr('Check-ins', 'Averages, not answers', role('finley')) + flag('If your club uses Daily check-ins', 0) + body(phone(
      scr(`${ptop({ c: 'data-hl="0+0.5:1" data-tap="1"' })}`) +
      scr(`<div class="app-h1" style="font-size:40px">Check-ins</div>
        <div class="card" data-hl="1:2"><div class="row"><b>17 & Under Team</b><span>10 of 12</span></div><div class="k">Sleep 3.8 · Body 3.4 · Stress 3.6 · Mood 4.0</div><div class="mini">1 flagged</div></div>
        <div class="card"><div class="row"><b>Open A</b><span>9 of 11</span></div><div class="k">Sleep 3.5 · Body 3.1 · Stress 3.2 · Mood 3.9</div></div>
        <div class="card"><div class="row"><b>15 & Under Squad</b><span>2 of 20</span></div><div class="k mini" data-hl="3:4">Scores show once 3 have checked in</div></div>
        <div class="btn2" data-hl="2:3">Trends</div>`, 'data-cap="1"'), 'Team'), 400),
    captions: [
      'Physios see the same check-in averages as the committee, for every squad and team in the club.',
      'In the **Team** tab, tap **Check-ins**. Each group shows its average scores, how many checked in, and how many are flagged.',
      '**Trends** graphs the averages for one group or the whole club over time.',
      'Scores only show once at least 3 athletes have checked in, so they can’t point to one person.',
      'You never see an individual athlete’s answers. Those are for the athlete, their parents and their coaches.',
    ],
  },
  end(['<b>Check-ins</b> in the Team tab', 'Averages for every squad and team', 'Never one athlete’s answers'], 'Medical and emergency details'),
];
