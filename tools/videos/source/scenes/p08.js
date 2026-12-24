SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const childRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const SCENES = [
  title(8, 'Medical and<br>emergency details', 'So the team can help<br>when it matters',
    'How to keep your child’s medical and emergency details up to date, and who sees them.'),
  {
    name: 'Add them',
    html: hdr('Medical details', 'Keep them up to date', role('logan') + role('jordan')) + body(fam(
      scr(`${back('Jordan Lee')}<div class="app-h1" style="font-size:36px">Medical and emergency details</div>
        <div class="card" data-hl="1:2"><b>Emergency contacts</b><div class="reg"><span>Logan Lee · Parent</span><span class="k">0491 570 156</span></div><div class="reg"><span>Sue Lee · Aunt</span><span class="k">0491 570 110</span></div></div>
        <div class="card" data-hl="2:3"><b>Allergies</b><div class="k">Peanuts</div></div><div class="card" data-hl="2:3"><b>Medications</b><div class="k">EpiPen</div><b>Action plan</b><div class="k">EpiPen in kit bag front pocket. Call 000.</div></div>
        <div class="btn2" data-hl="0+0.8:1">Change details</div>`)), 400),
    captions: [
      'Once you’re verified, open your child’s page and tap **Medical and emergency**, then **Change details**.',
      'Add up to three emergency contacts.',
      'Add any allergies, conditions, medications and an action plan, such as what to do in an asthma attack. Then **Save**.',
    ],
  },
  {
    name: 'Who sees them',
    html: hdr('Medical details', 'Who can open them') + body(stack(
      point('✓', 'Coaches, managers and physios', 'once you’ve given consent for injuries and health', '#4ADE80', 0) +
      point('✕', 'Not admins or the committee', '', '#F28B82', 1) +
      point('👁', 'Who has opened them', 'every opening, with their name', 'var(--app-accent)', 2) +
      point('📅', 'Check once a year', 'tap Still correct, or change and save', '#2274A5', 3)), 380),
    captions: [
      'Their coaches, managers and physios can open them, once you’ve given consent for injuries and health information.',
      'Admins and the committee can’t.',
      '**Who has opened them** lists each time someone did.',
      'Once a year, your to-do list asks you to check them. Open them and tap **Still correct**, or change and save them.',
    ],
  },
  end(['<b>Change details</b> to add contacts and allergies', 'Only coaches, managers and physios open them', 'Check them once a year'], 'Who has viewed, and What’s changed'),
];
