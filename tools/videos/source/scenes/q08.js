SERIES.label = 'For the committee'; SERIES.total = 10;
PEOPLE.morgan = { n: 'Morgan', r: 'Committee · Secretary', c: '#FFFFFF' };
const com = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const SCENES = [
  title(8, 'Season KPIs<br>for coaches', 'And for<br>managers',
    'How the committee sets and reviews coaches’ and managers’ season KPIs.'),
  {
    name: 'The list',
    html: hdr('Season KPIs', 'Coaches and managers', role('morgan')) + flag('If your club uses Season KPIs', 0) + body(com(
      scr(`${back('Club')}<div class="app-h1" style="font-size:34px">Season KPIs</div>
        <div class="app-h1" style="font-size:32px;margin-top:10px">17 & Under Squad</div>
        <div class="card" data-hl="0+0.6:1" data-tap="2"><b>Casey</b><div class="k" style="font-size:21px">Head Coach · 2 KPIs · 1 of 2 reviews written</div></div>
        <div class="card" data-hl="1:2"><b>Alex Kim</b><div class="k" style="font-size:21px">Assistant Coach · 1 KPI · 1 not yet confirmed</div></div>
        <div class="card"><b>Sam</b><div class="k" style="font-size:21px">Manager · 2 KPIs · 1 of 2 reviews written</div></div>`)), 400),
    captions: [
      'Open **Season KPIs** in the **Club** tab. Each squad and team lists its coaches and managers.',
      'That includes each assistant coach’s development plan, set by their head coach. You can add to, change or remove it.',
      'Tap someone to add a KPI or OKR, follow their progress, and write their reviews.',
    ],
  },
  {
    name: 'Reviews',
    html: hdr('Season KPIs', 'Reviews and results') + body(stack(
      point('✎', 'Write their review', 'a to-do comes for each person', 'var(--app-accent)', 0) +
      point('2', 'Two notes', 'yours and the head coach’s; they see both', '#2274A5', 1) +
      point('🚫', 'Never your own', 'and never athletes’ KPIs', '#94A3B8', 2)), 400),
    captions: [
      'A to-do such as **Write Alex’s KPI review** comes for each person whose KPIs you set. Record the results at season’s end.',
      'Your review note is separate from the head coach’s. The person sees both.',
      'You never set your own KPIs, and you don’t see athletes’ KPIs.',
    ],
  },
  end(['Set KPIs for every coach and manager', 'Review assistant coaches’ plans too', 'Write reviews from your to-do list'], 'Reports and registers'),
];
