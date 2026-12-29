const SCENES = [
  title(16, 'Season KPIs', 'Development plans for your<br>athletes and assistant coaches',
    'How to set season KPIs for your athletes and, as head coach, your assistant coaches.'),
  {
    name: 'Add a KPI',
    html: hdr('Season KPIs', 'Add a KPI or OKR', role('casey') + role('mia')) + flag('If your club has turned on Season KPIs', 0) + body(phone(
      scr(`<div class="app-h1" style="font-size:40px">Season KPIs</div><div class="sec">17 & Under</div>
        <div class="reg" data-hl="1:2" data-tap="1+1"><span>Mia Chen<div class="mini">Athlete · 1 KPI</div></span><span>›</span></div>
        <div class="reg"><span>Jordan Lee<div class="mini">Athlete</div></span><span>›</span></div>
        <div class="reg"><span>Alex Kim<div class="mini">Assistant Coach · 2 KPIs</div></span><span>›</span></div>
        <div class="sec">Yours</div><div class="reg"><span>Set by the committee</span><span>›</span></div>`) +
      scr(`<div class="app-h1" style="font-size:36px">Add a KPI or OKR</div>
        <span class="pill on" data-hl="2:2+2">KPI: one measure</span><span class="pill">OKR: objective and key results</span>
        <div class="lbl">KPI</div><div class="inp"><span data-type="2+1">Shooting accuracy at training</span></div>
        <div class="lbl">Measured as</div><span class="pill on" data-hl="3:4">A number</span><span class="pill">Done or not done</span>
        <div class="row" style="gap:12px"><div style="flex:1"><div class="lbl">Target</div><div class="inp">80</div></div><div style="flex:1"><div class="lbl">Unit (optional)</div><div class="inp">%</div></div></div><div class="lbl">Starting point (optional)</div><div class="inp">65</div>
        <div class="btn" data-tap="4+2.4">Add KPI</div>`, 'data-cap="1+1.6"'), 'Team'), 430),
    captions: [
      'Open **Season KPIs** in the **Team** tab. Under your team are its athletes and, for a head coach, its assistant coaches.',
      'Tap a person, then **Add a KPI or OKR**.',
      'Choose **KPI: one measure**, or **OKR** for an objective with up to 5 key results. Name it.',
      'Each measure is **A number**, with a target and an optional unit and starting point, or **Done or not done**.',
      'Add details if it needs explaining, then tap **Add KPI** or **Add OKR**. Up to 10 for each person.',
    ],
  },
  {
    name: 'Through the season',
    html: hdr('Season KPIs', 'Through the season', role('casey') + role('mia')) + body(stack(
      point('1', 'Record progress', 'you and the athlete both can', '#2274A5', 0) +
      point('2', 'Write your review', 'at each review date the club sets', 'var(--app-accent)', 1) +
      point('3', 'They confirm it', 'and can add their own view', '#F75C03', 2) +
      point('4', 'Season result', 'pick each KPI’s Result and save it', '#4ADE80', 3)), 400),
    captions: [
      'During the season, you and the athlete record progress.',
      'At each review date the club sets, write your review and tap **Save**. It’s on your to-do list from a week before.',
      'The athlete confirms it was done and can add their own view.',
      'At the end of the season, pick each KPI’s **Result** and tap **Save result**.',
    ],
  },
  {
    name: 'Assistant coaches',
    html: hdr('Head coaches', 'Your assistants’ plans', role('casey') + role('alex')) + body(`<div class="big-card" style="margin:0 60px" data-cap="0">A head coach sets the assistant coaches’ KPIs: their <b style="color:var(--app-accent)">coaching development plan</b> for the season.</div>
      <div class="big-card" style="margin:30px 60px 0" data-cap="1">What they’re working on, how they’re tracking, and your reviews with them.</div>
      <div class="big-card" style="margin:30px 60px 0" data-cap="2">The committee and admins see these plans too.</div>`, 560),
    captions: [
      'If you’re a head coach, you set your assistant coaches’ KPIs. They’re their coaching development plan for the season.',
      'What they’re working on as coaches, how they’re tracking, and your reviews with them.',
      'The committee and admins see these plans too. Your own KPIs are under **Yours**.',
    ],
  },
  end(['<b>Season KPIs</b> in the Team tab', 'Review at each review date', 'Head coaches set assistants’ development plans'], ''),
];
