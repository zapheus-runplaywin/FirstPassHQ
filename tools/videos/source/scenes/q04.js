SERIES.label = 'For the committee'; SERIES.total = 10;
PEOPLE.morgan = { n: 'Morgan', r: 'Committee · Secretary', c: '#FFFFFF' };
const com = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const SCENES = [
  title(4, 'Check-in<br>averages', 'How the club’s<br>athletes are going',
    'What the committee sees of athletes’ daily check-ins, and what stays private.'),
  {
    name: 'Club overview',
    html: hdr('Check-ins', 'Averages, not answers', role('morgan')) + flag('If your club uses Daily check-ins', 0) + body(com(
      scr(`${back('Club')}<div class="app-h1" style="font-size:36px">Check-ins</div>
        <div class="seg"><div class="on" data-on="0-9" data-off="3">Day by day</div><div data-on="3">Trends</div></div>
        <div class="card" data-hl="0+0.6:1"><div class="row"><b>17 & Under Squad</b><span class="y" style="font-size:21px">ⓘ 2 flagged</span></div><div class="k" style="font-size:21px">Squad · 10 of 12 checked in</div><div style="font-size:22px">Sleep 3.8 · Body 3.1 · Stress 3.4 · Mood 3.9</div></div>
        <div class="card" data-hl="1:2"><b>Open Squad</b><div class="k" style="font-size:21px">Squad · 2 of 9 checked in</div><div class="mini">Scores show once 3 have checked in</div></div>`)), 400),
    captions: [
      'Open **Check-ins** under **People** in the **Club** tab. Each squad shows its average scores out of 5, then each team once the squad phase is complete.',
      'Scores show only once at least 3 athletes in a group have checked in, so they can’t point to one person.',
      'You see how many checked in and how many are flagged, never who, and never anyone’s answers.',
      '**Trends** graphs the averages for one group or the whole club over time.',
    ],
  },
  {
    name: 'Private',
    html: hdr('Check-ins', 'Who sees answers') + body(stack(
      point('🔒', 'Each athlete’s answers', 'only them, their parents and their coaches', '#94A3B8', 0) +
      point('U18', 'Under 18s count', 'only once a parent has given consent', '#F472B6', 1)), 400),
    captions: [
      'Each athlete’s own answers are only for them, their parents and their coaches.',
      'An athlete under 18 counts only once a parent or guardian has given consent for check-ins.',
    ],
  },
  end(['Squad and team averages only', 'At least 3 check-ins to show', '<b>Trends</b> shows how it’s moving'], 'Accepting clearances'),
];
