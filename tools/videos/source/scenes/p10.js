SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const childRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const SCENES = [
  title(10, 'Game goals, plans<br>and KPIs', 'Follow what your child<br>is working on',
    'How to follow your child’s game goals, session plans and season KPIs.'),
  {
    name: 'Game goals',
    html: hdr('Game goals', 'Their goals and reflections', role('logan') + role('jordan')) + flag('If your club has turned on Game goals', 0) + body(fam(
      scr(`${back('Jordan Lee')}<div class="app-h1" style="font-size:38px">Game goals</div>
        <div class="card"><b>Round 5 v Rockets</b><div class="k">Sun 6 Dec</div><div class="reg"><span>Hold my position in defence</span></div><div class="mini">Jordan: “Held it most of the game.”</div><div class="mini">Casey: “Great reading of the play.”</div></div>`)), 400),
    captions: [
      'On your child’s page, **Game goals** shows the goals they and their coaches set for each game.',
      'And how your child thinks each went, with the coaches’ comments.',
      'You can read them, not set them: your child and the coaches do that.',
    ],
  },
  {
    name: 'Session plans',
    html: hdr('Session plans', 'What the coach has planned', role('logan')) + flag('If your club has turned on Session plans', 0) + body(fam(
      scr(`<div class="row"><div class="app-h1">Family</div></div>${childRow('Jordan Lee', 'Check-ins: yes · Injuries: yes')}
        <div class="card row" data-hl="0+0.5:1"><span><b>Session plans</b><div class="k" style="font-size:21px">1 new</div></span><span class="pill on" style="margin:0">1</span></div>`)), 400),
    captions: [
      'When a coach shares a session plan with your child’s team, you can read it under **Session plans** in the **Family** tab.',
      'You see the same plans your child does. Nobody can reply to them.',
    ],
  },
  {
    name: 'Season KPIs',
    html: hdr('Season KPIs', 'Their season goals', role('logan')) + flag('If your club has turned on Season KPIs', 0) + body(`<div class="big-card" style="margin:0 60px" data-cap="0">**Season KPIs** in the Family tab lists your child, with their KPIs, progress, results and reviews.</div>
      <div class="big-card" style="margin:30px 60px 0" data-cap="1">You read them. Only your child confirms their reviews.</div>`.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>'), 560),
    captions: [
      'If the club uses season KPIs, **Season KPIs** in the **Family** tab lists your child, with their progress, results and reviews.',
      'You can read them, not change them. Only your child confirms their reviews. Teammates never see them.',
    ],
  },
  end(['<b>Game goals</b> on your child’s page', '<b>Session plans</b> in the Family tab', '<b>Season KPIs</b>: read only'], 'A child who won’t use the app'),
];
