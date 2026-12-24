SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const childRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const SCENES = [
  title(9, 'Who has viewed,<br>and What’s changed', 'See who opened your child’s<br>records, and what’s new',
    'How to see who at the club opened your child’s records, and what has changed around them.'),
  {
    name: 'Who has viewed',
    html: hdr('Your child’s records', 'Who has viewed them', role('logan')) + body(fam(
      scr(`${back('Jordan Lee')}<div class="app-h1" style="font-size:36px">Who has viewed their records</div>
        <div class="reg"><span>Casey<div class="mini">Coach · Check-ins</div></span><span class="k">Today 7:12 PM</span></div>
        <div class="reg"><span>Finley<div class="mini">Physio · Injury: left ankle</div></span><span class="k">Sat 5 Dec</span></div>
        <div class="reg" data-hl="1:2"><span>Sam<div class="mini">Manager · Medical and emergency details</div></span><span class="k">Thu 3 Dec</span></div>`)), 400),
    captions: [
      'At the end of your child’s page, **Who has viewed their records** lists everyone at the club who opened them.',
      'Their name, role, what they opened and when: injuries, check-ins, game goals, medical details and more.',
      'If anything worries you, raise a concern.',
    ],
  },
  {
    name: 'What’s changed',
    html: hdr('Your child', 'What’s changed', role('logan')) + body(fam(
      scr(`${back('Jordan Lee')}<div class="app-h1" style="font-size:36px">What’s changed</div>
        <div style="font-weight:700;margin:10px 0" data-hl="1:2">• 2 new since you last looked</div>
        <div class="card" style="background:var(--app-line)"><b>• Alex Kim was added as a coach of 17 & Under Team.</b><div class="k">Thu 3 Dec</div></div>
        <div class="card" style="background:var(--app-line)"><b>• Sam logged an injury for Jordan.</b><div class="k">Tue 1 Dec</div></div>
        <div class="sec">Earlier</div><div class="card">Logan Lee gave consent for daily check-ins.<div class="k">Tue 17 Nov</div></div>`)), 400),
    captions: [
      '**What’s changed** shows new adults in your child’s squads and teams, guardians linked, consents, shared documents, and injuries staff logged.',
      'Anything new since you last looked sits at the top. The number on your child’s card goes once you’ve opened it.',
    ],
  },
  end(['<b>Who has viewed their records</b> lists every opening', '<b>What’s changed</b> shows new adults and more', 'Both stop at 18'], 'Game goals, plans and KPIs'),
];
