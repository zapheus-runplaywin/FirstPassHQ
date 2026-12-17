SERIES.label = 'For athletes';
const SCENES = [
  title(11, 'Season KPIs', 'Your goals<br>for the season',
    'How to track the season KPIs your coach sets you, and confirm your reviews.'),
  {
    name: 'Track progress',
    html: hdr('Season KPIs', 'Track your progress', role('jordan')) + flag('If your club has turned on Season KPIs', 0) + body(phone(
      scr(`${back('Me')}<div class="app-h1" style="font-size:38px">Season KPIs</div><div class="sec">Yours · 17 & Under</div>
        <div class="card"><b>Shooting accuracy at training</b><div class="k">Target 80% · started 65%</div>
          <div class="row" style="gap:10px;margin-top:10px"><div class="inp" style="flex:1" data-hl="1:2"><span data-type="1+0.4">72</span> %</div><div class="btn" style="margin:0;padding:18px 26px" data-tap="1+1.8">Save</div></div></div>
        <div class="card"><b>Attend every gym session</b><div class="btn2" style="padding:14px" data-hl="2:3">Mark as done</div></div>`), 'Me'), 430),
    captions: [
      'Your coaches may set you KPIs for the season. Open **Season KPIs** in **Me**: tap your name on **Today**.',
      'As the season goes, type where you’re up to and tap **Save**.',
      'For a done-or-not-done KPI, tap **Mark as done**.',
    ],
  },
  {
    name: 'Reviews',
    html: hdr('Season KPIs', 'Your reviews', role('jordan') + role('casey')) + body(phone(
      scr(`<div class="card"><b>Mid-season review</b><div class="k" style="margin:8px 0">Casey: Great progress on shooting. Keep at the gym work.</div>
        <div class="btn" data-tap="0+1.6">Confirm this review was done</div>
        <div class="lbl">Your own view (optional)</div><div class="inp"><span data-type="1+0.4">I’m happy with it. Working on my left side.</span></div></div>`), 'Me'), 400),
    captions: [
      'At each review date, read what your coach wrote and tap **Confirm this review was done**.',
      'Add **Your own view** if you want to. Your coaches record the result at the end of the season.',
      'Your coaches and admins see your KPIs, and your parents if you’re under 18. Teammates can’t.',
    ],
  },
  end(['<b>Season KPIs</b> in Me', 'Save your progress as you go', 'Confirm each review'], 'Medical and emergency details'),
];
