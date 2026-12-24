SERIES.label = 'For Child Safety Officers'; SERIES.total = 10;
const SCENES = [
  title(6, 'Training load<br>patterns', 'When a child may be<br>doing too much',
    'Which training load patterns come to you, and what to do about them.'),
  {
    name: 'The patterns',
    html: hdr('Training load', 'Three patterns', role('jo')) + flag('If your club uses Training load flags', 0) + body(stack(
      point('1', 'More hours than their age', 'hours of sport a week, 2 weeks running', '#F28C28', 0) +
      point('2', 'Load and low check-ins', 'a load flag with 2 or more low check-ins this week', '#E5484D', 1) +
      point('3', 'Not talked about', 'a load flag a week ago no coach has marked as talked about', 'var(--app-accent)', 2)), 400),
    captions: [
      'When the club uses Training load flags, HQ watches under 18s’ logged training for three patterns. First: more hours of sport a week than their age, 2 weeks running.',
      'Second: a load flag alongside 2 or more low check-ins this week.',
      'Third: a load flag a week ago that no coach has marked as talked about.',
    ],
  },
  {
    name: 'The page',
    html: hdr('Training load', 'Training load patterns', role('jo')) + body(cso(
      scr(`${back('Concerns')}<div class="app-h1" style="font-size:36px">Training load patterns</div>
        <div class="card" data-hl="0+0.5:1"><b>Jordan Lee</b><div style="font-size:22px">More hours of sport than their age, 2 weeks running · since Mon, Nov 23</div>
          <div style="font-size:22px;margin-top:8px">A load flag alongside 2 or more low check-ins this week · since Mon, Nov 30</div></div>
        <div class="card"><b>Mia Chen</b><div style="font-size:22px">A load flag a week ago that no coach has marked as talked about</div></div>
        <div class="btn2" data-hl="3:4">Raise a concern</div>`)), 400),
    captions: [
      'Open **Concerns**, then **Training load patterns**. It lists each child with a pattern, and when it started.',
      'You never see their sessions, their numbers or their coaches’ notes.',
      'A child shows once a parent has given consent for check-ins. Each time you open the page, it’s recorded in that child’s record views, and Today asks you to look while any are listed.',
      'Most patterns are simply a busy few weeks. If you’re worried, talk to their coach or parent, or **Raise a concern**.',
    ],
  },
  end(['Three patterns, for under 18s only', 'The pattern, never the sessions', 'Talk to the coach or parent first'], 'Reading messages for a concern'),
];
