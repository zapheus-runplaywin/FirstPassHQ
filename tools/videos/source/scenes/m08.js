SERIES.label = 'For managers'; SERIES.total = 10;
const SCENES = [
  title(8, 'Medical and<br>emergency details', 'Contacts, allergies and<br>action plans, when it matters',
    'How to find an athlete’s emergency contacts and medical details at training or a game.'),
  {
    name: 'Find the details',
    html: hdr('Medical details', 'Open your team’s list', role('sam')) + body(phone(
      scr(`<div class="sec" style="margin-top:4px">My squads and teams</div><b>17 & Under</b><div class="mini">Team · Manager</div>
        ${crow('<b>Medical and emergency details</b>', 'data-hl="0+0.6:1" data-tap="1"')}`) +
      scr(`${back('Team')}<div class="app-h1" style="font-size:36px">Medical and emergency details</div><div class="app-sub">17 & Under</div>
        <div class="reg"><span>Ella Brooks<div class="mini g">Emergency contacts added</div></span><span>›</span></div>
        <div class="reg" data-tap="3"><span>Jordan Lee<div class="mini g">Emergency contacts added</div></span><span>›</span></div>
        <div class="reg" data-hl="2:3"><span>Tom Ward<div class="mini y">Waiting for a parent’s health consent</div></span></div>
        <div class="reg"><span>Mia Chen<div class="mini r">No emergency contacts yet</div></span><span>›</span></div>`, 'data-cap="1"') +
      scr(`${back('Medical and emergency details')}<div class="app-h1" style="font-size:36px">Jordan Lee</div>
        <div class="card"><b>Emergency contacts</b><div class="reg"><span>Logan Lee · Parent</span><span class="app-back" style="margin:0" data-hl="4:5">0491 570 156</span></div></div>
        <div class="card"><b>Allergies</b><div class="k">Peanuts</div></div><div class="card"><b>Action plan</b><div class="k">EpiPen in kit bag front pocket</div></div>`, 'data-cap="3+0.5"'), 'Team'), 400),
    captions: [
      'Coaches, managers and physios can open their athletes’ emergency contacts, allergies, conditions, medications and action plans.',
      'In the **Team** tab, choose your team and tap **Medical and emergency details**.',
      'The list shows who has added emergency contacts. Opening the list shows nobody’s details. An under 18 opens only once a parent has given consent.',
      'Tap an athlete to open their details.',
      'Tap a contact’s phone number to call them.',
    ],
  },
  {
    name: 'Privacy',
    html: hdr('Medical details', 'Kept private') + body(stack(
      point('✎', 'Athletes and parents keep them', 'you can read them, not change them', '#2274A5', 0) +
      point('👁', 'Every opening is recorded', 'with your name, for the athlete or their parents', 'var(--app-accent)', 1) +
      point('↺', 'Squad phase complete?', 'the squad’s list closes; your team’s stays', '#4ADE80', 2)), 400),
    captions: [
      'Each athlete keeps their own details, or a parent does for an under 18. You can’t change them.',
      'Each time you open an athlete’s details it’s recorded with your name, and they or their parents can see that you did.',
      'Once the squad phase is complete, the squad’s list closes and you see only your team’s athletes.',
    ],
  },
  end(['<b>Medical and emergency details</b> is under your team', 'Tap a number to call', 'Open only when you need to: it’s recorded'], 'Your season KPIs'),
];
