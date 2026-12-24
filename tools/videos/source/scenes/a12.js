SERIES.label = 'For athletes';
const SCENES = [
  title(12, 'Medical and<br>emergency details', 'So the team can help<br>when it matters',
    'How to keep your medical and emergency details up to date, and who can see them.'),
  {
    name: 'Your details',
    html: hdr('Medical details', 'Keep them up to date', role('ella')) + body(phone(
      scr(`${back('Your details')}<div class="app-h1" style="font-size:34px">Medical and emergency details</div>
        <div class="card" data-hl="1:2"><b>Emergency contacts</b><div class="reg"><span>Sue Brooks · Mum</span><span class="app-back" style="margin:0">0491 570 156</span></div></div>
        <div class="card"><b>Allergies</b><div class="k">None</div></div><div class="card" data-hl="2:3"><b>Conditions</b><div class="k">Asthma</div><b>Action plan</b><div class="k">Blue puffer in kit bag. Two puffs, then sit out.</div></div>
        <div class="btn2" data-tap="3">Change details</div>`), 'Me'), 400),
    captions: [
      '**Medical and emergency details** is under **Your details** in **Me**.',
      'Add up to three emergency contacts. Each needs a name and a phone number.',
      'Add any allergies, conditions, medications, and an action plan, such as what to do in an asthma attack.',
      'If you’re 18 or over, tap **Change details**, fill it in, and **Save**. Under 18? Your parents keep them, and you can read them.',
    ],
  },
  {
    name: 'Who sees them',
    html: hdr('Medical details', 'Who can open them') + body(stack(
      point('✓', 'Your coaches, managers and physios', 'under 18? once a parent gives consent', '#4ADE80', 0) +
      point('✕', 'Not admins or the committee', '', '#F28B82', 1) +
      point('👁', 'Who has opened them', 'shows you who looked, and when', '#2274A5', 2) +
      point('📅', 'Check them once a year', 'tap Still correct when asked', 'var(--app-accent)', 3)), 380),
    captions: [
      'Your team’s coaches, managers and physios can open them. Under 18? Only once a parent has given consent.',
      'Admins and the committee can’t.',
      'Each opening is recorded. **Who has opened them** shows you who, and when.',
      'Once a year your to-do list asks you to check them. Tap **Still correct**, or change what’s different.',
    ],
  },
  end(['Add up to three emergency contacts', 'Add an action plan for any condition', 'Check them once a year'], 'Club awards'),
];
