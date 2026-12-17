SERIES.label = 'For managers'; SERIES.total = 10;
const SCENES = [
  title(9, 'Your<br>season KPIs', 'What you’re working on<br>this season',
    'How to track the season KPIs the committee sets you, and confirm your reviews.'),
  {
    name: 'Your KPIs',
    html: hdr('Season KPIs', 'Yours, set by the committee', role('sam') + role('morgan')) + flag('If your club has turned on Season KPIs', 0) + body(phone(
      scr(`<div class="app-h1" style="font-size:40px">Season KPIs</div><div class="sec">Yours · 17 & Under</div>
        <div class="card" data-hl="1:2"><b>Kit returned by the last game</b><div class="k">Target 100% · now 75%</div><div class="bar"><i style="width:75%"></i></div><div class="mini" style="margin-top:6px">Updated by Sam, Mon 7 Dec</div></div>
        <div class="card" data-hl="2:3"><b>Run the end-of-season dinner</b><div class="k">Done or not done</div><div class="btn2" style="margin-top:10px">Mark as done</div></div>`), 'Me'), 400),
    captions: [
      'The committee or an admin can set you KPIs for the season: what you’re working to achieve as manager.',
      'Open **Season KPIs** in **Me**: tap your name on **Today**. Yours are under your team. A bar shows how close each is to its target.',
      'As the season goes, type where you’re up to and tap **Save**. For a done-or-not-done KPI, tap **Mark as done**.',
    ],
  },
  {
    name: 'Reviews',
    html: hdr('Season KPIs', 'Reviews and results', role('sam')) + body(stack(
      point('1', 'Read the review', 'at each review date the club sets', '#2274A5', 0) +
      point('2', 'Confirm it was done', 'Confirm this review was done', '#F1C40F', 1) +
      point('3', 'Add your own view', 'if you want to', '#F75C03', 2) +
      point('4', 'Season result', 'the committee records it at the end', '#4ADE80', 3)), 400),
    captions: [
      'At each review date, the committee writes a review. It’s on your to-do list.',
      'Read it, talk it through, and tap **Confirm this review was done**.',
      'Add **Your own view** if you want to.',
      'At the end of the season, the committee records each KPI’s result. You can’t record your own.',
    ],
  },
  end(['<b>Season KPIs</b> in Me', 'Record your progress as you go', 'Confirm each review'], 'Awards and live stats'),
];
