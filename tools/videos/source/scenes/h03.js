SERIES.label = 'For the Head Physio'; SERIES.total = 3;
PEOPLE.harper = { n: 'Harper', r: 'Head Physio', c: '#F1C40F' };
const field = (l, v, at = '') => `<div class="lbl">${l}</div><div class="inp" ${at}>${v}</div>`;
const SCENES = [
  title(3, 'Every athlete,<br>every group', 'Flags, medical details<br>and chat groups',
    'What else reaches you because you look after every athlete.'),
  {
    name: 'Wellbeing flags',
    html: hdr('Wellbeing flags', 'Every adult athlete', role('harper') + role('ella')) + flag('If your club uses daily check-ins', 0) + body(phone(
      scr(`${back('Injuries')}<div class="app-h1" style="font-size:38px">Wellbeing flags</div>
        <div class="card" data-hl="0+0.5:1"><div class="row"><b>Ella Brooks</b><span class="chip">Score 2</span></div><div class="k">Open Women · Sun Dec 6</div></div>
        <div class="card"><div class="row"><b>Noah Patel</b><span class="chip">Score 1</span></div><div class="k">20 & Under Squad · Sat Dec 5</div></div>
        <div class="mini" style="margin-top:12px" data-hl="1:2">The day and the lowest score only. Never the answers or notes.</div>`), 'Team'), 400),
    captions: [
      'Unless the club chooses otherwise, adult athletes’ wellbeing flags go to their physios. As Head Physio, that’s every adult athlete.',
      'You see the day and the lowest score, never their answers. Under 18s’ flags go to the Child Safety Officer, and to you too only if the club includes them.',
    ],
  },
  {
    name: 'Medical details',
    html: hdr('Medical and emergency', 'Every athlete’s details', role('harper')) + body(phone(
      scr(`${back('Team')}<div class="app-h1" style="font-size:36px">Medical and emergency details</div>
        <div data-hl="0+0.5:1" style="border-radius:20px">${crow('<b>Ella Brooks</b><div class="k" style="font-size:21px">Open Women · contacts added</div>')}
        ${crow('<b>Jordan Lee</b><div class="k" style="font-size:21px">17 & Under Squad · contacts added</div>')}</div>
        <div data-hl="1:2" style="border-radius:20px">${crow('<b>Mia Chen</b><div class="k" style="font-size:21px">Waiting for a parent’s health consent</div>', '', '')}</div>`), 'Team'), 400),
    captions: [
      'You can open every athlete’s medical and emergency details, even after a squad’s coaches lose theirs at selections.',
      'An under 18 opens only once a parent has given health consent. Each time you open someone’s details it’s recorded.',
    ],
  },
  {
    name: 'Chat groups',
    html: hdr('Chat groups', 'Every coaches and physios group', role('harper') + role('casey')) + flag('If your club has turned on Chat groups', 0) + body(phone(
      scr(`<div class="app-h1">Messages</div><div class="seg"><div class="on">Inbox</div><div>Archived</div></div>
        <div data-hl="0+0.5:1" style="border-radius:20px"><div class="card"><b>17 & Under coaches and physios</b><div class="k">Casey: Is Jordan OK to jog?</div></div>
        <div class="card"><b>Open Women coaches and physios</b><div class="k">Alex: Ella’s knee looks good</div></div></div>
        <div class="card" data-hl="1:2"><b>Medical team</b><div class="k">Admins · Head Physio, Child Safety Officer</div></div>`), 'Messages'), 400),
    captions: [
      'You’re in the **coaches and physios** group of every squad and team. With a Head Physio, every squad and team has one.',
      'When an admin makes a group, they can add **Head Physio** as a club post. Whoever holds it is brought in, and it follows any change.',
    ],
  },
  end(['Wellbeing flags for every adult athlete', 'Every athlete’s medical details', 'Every <b>coaches and physios</b> group'], ''),
];
