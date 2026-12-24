SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const childRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const SCENES = [
  title(7, 'Check-ins and<br>training load', 'How your child<br>is going',
    'How to see your child’s daily check-ins and logged training, and what a training load card means.'),
  {
    name: 'Check-ins',
    html: hdr('Check-ins', 'The last four weeks', role('logan') + role('jordan')) + flag('If your club has turned on Daily check-ins', 0) + body(fam(
      scr(`${back('Jordan Lee')}<div class="app-h1" style="font-size:40px">Check-ins</div><div class="mini" style="margin-bottom:12px">The last four weeks, in the words they picked.</div>
        <div class="card"><b>Wed 2 Dec</b><div class="k">Slept well, body fine, normal stress, good mood</div></div>
        <div class="card" data-hl="1:2"><b>Tue 1 Dec</b><div style="font-size:22px;font-weight:700">ⓘ Sore</div><div class="k">Slept OK, sore, normal stress, OK mood</div><div style="font-size:23px">“Tight calves after Sunday’s game”</div></div>
        <div class="sec" data-hl="2:3">Training sessions</div><div class="card" data-hl="2:3"><b>This week: 3 sessions · load 1,080</b><div class="k">Training 90 min at 6 · Game 60 min at 7</div></div>`)), 400),
    captions: [
      'Your child answers four questions each day: sleep, body, stress and mood. On their page, tap **Check-ins**.',
      'You see the last four weeks, in the words they picked, with any note they write. Your child is told you can read their notes.',
      'Below are the sessions they log, with their weekly load: minutes times how hard it felt.',
    ],
  },
  {
    name: 'Training load',
    html: hdr('Training load', 'A coach checked in') + flag('If your club has turned on Training load flags', 0) + body(`<div class="big-card" style="margin:0 60px;font-size:30px" data-cap="1">“Casey checked in with Jordan about their training load. The club noticed they did more hours of sport in the week than their age in years.”<div class="k" style="margin-top:14px">Mon 7 Dec · <span class="y">Why the club looks at this</span></div></div>
      <div class="big-card" style="margin:30px 60px 0" data-cap="2">You don’t see the flags, the numbers or the coach’s note.</div>`, 520),
    captions: [
      'If your child’s training stands out, such as a big jump on the weeks before, their coach gets a prompt to check in with them.',
      'Once the coach has talked with them, you see a calm card saying so, with **Why the club looks at this**.',
      'It’s a conversation starter, not a diagnosis. Worried? Talk to their coach.',
    ],
  },
  end(['<b>Check-ins</b> on your child’s page', 'Their logged training and weekly load', 'A training load card means a coach checked in'], 'Medical and emergency details'),
];
