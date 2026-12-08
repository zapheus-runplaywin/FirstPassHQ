SERIES.label = 'For Child Safety Officers'; SERIES.total = 10;
const SCENES = [
  title(5, 'Wellbeing<br>flags', 'Low check-in scores,<br>for every under 18',
    'Which wellbeing flags come to you, what you see, and what to do.'),
  {
    name: 'Whose flags',
    html: hdr('Wellbeing flags', 'Whose flags come to you', role('jo')) + flag('If your club uses Daily check-ins', 0) + body(stack(
      point('2', 'A score of 2 or less', 'on any daily check-in question', '#E5484D', 0) +
      point('U18', 'Every under 18', 'always comes to you, selected or not', '#F472B6', 1) +
      point('18+', 'Adults', 'only if the club chooses it', '#2274A5', 2) +
      point('👪', 'Never your own child', 'their flags go to someone else', '#94A3B8', 3)), 400),
    captions: [
      'A score of 2 or less on any daily check-in question flags the athlete to their coaches.',
      'Every under 18’s flags also come to you, including athletes who weren’t selected and no coach sees.',
      'Adults’ flags come to you if the club picks you in Club options, or if nobody else it picked can act for them.',
      'A parent never gets their own child’s flags. If you’re a child’s parent, their flags go to another Child Safety Officer, or to the Complaints Manager.',
    ],
  },
  {
    name: 'The page',
    html: hdr('Wellbeing flags', 'The last 14 days', role('jo')) + body(cso(
      scr(`<div class="app-h1" style="font-size:38px">Concerns</div>${lights()}
        <div class="btn2" data-hl="0+0.5:1" data-tap="1">Wellbeing flags (1 to look at)</div>`) +
      scr(`${back('Concerns')}<div class="app-h1" style="font-size:38px">Wellbeing flags</div>
        <div class="card" style="border-left:6px solid #F28B82" data-hl="2:3"><b>Jordan Lee</b><div class="y" style="font-size:22px">ⓘ Flagged on 3 days in the last 7</div>
          <div class="k" style="font-size:21px">Sat, Dec 5 · lowest score 2<br>Fri, Dec 4 · lowest score 1<br>Wed, Dec 2 · lowest score 2</div></div>
        <div class="card"><b>Mia Chen</b><div class="k" style="font-size:21px">Flagged on 1 day in the last 7<br>Tue, Dec 1 · lowest score 2</div></div>
        <div class="btn2" data-hl="4:5">Raise a concern</div>`, 'data-cap="1"')), 400),
    captions: [
      'Open **Concerns**, then **Wellbeing flags**.',
      'It lists the last 14 days, one card per athlete: the day and the lowest score. Never their answers or their note.',
      'Anyone flagged on 3 days in 7 is listed first. Today’s Safeguarding panel asks you to look at them until the run of low scores stops.',
      'A child shows only once a parent has given consent for check-ins. Each time you open the page, it’s recorded in that child’s record views.',
      'If you’re worried, talk to the athlete or their parent, or **Raise a concern** from the same page.',
    ],
  },
  end(['Every under 18’s flags come to you', 'The day and lowest score only', '3 days in 7 comes first'], 'Training load patterns'),
];
