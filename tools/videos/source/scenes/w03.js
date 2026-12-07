SERIES.label = 'For WWC Registration Officers'; SERIES.total = 5;
PEOPLE.taylor = { n: 'Taylor', r: 'WWC Registration Officer', c: '#F472B6' };
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
// Taylor is a coach: the Team hub, and the report opens from Today.
const club = (s, on = 'Today') => phone(s, on, undefined, 'Team');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(3, 'Checking and<br>registering a card', 'Four short steps',
    'How you check a member’s card and register them with the Screening Unit.'),
  {
    name: 'Where to start',
    html: hdr('Card work', 'Start from the report', role('taylor')) + body(club(
      scr(`${back('Working With Children Checks')}<div class="sec" style="margin-top:0">Needs attention</div>
        <div data-hl="0+0.5:1" style="border-radius:20px">${clubRow('Alex Kim', 'Coach · 17 & Under · expires 12 Jan 2027')}</div>
        ${clubRow('Sam Ortiz', 'Manager · last validated Nov 2025')}
        <div class="mini" style="margin-top:14px" data-hl="1:2">Opens their card steps, such as Record their renewed card.</div>`)), 400),
    captions: [
      'Start from the **Working With Children Checks** report. Tap a person in **Needs attention** or any list.',
      'Their card steps open, such as **Add and check their card** or **Record their renewed card**. Admins can also start from the **Sort out Working With Children Checks** to-do.',
    ],
  },
  {
    name: 'Steps 1 and 2',
    html: hdr('Checks', 'The card, then check it', role('taylor')) + body(club(
      scr(`<div class="mini">Step 1 of 4</div><div class="app-h1" style="font-size:36px">The card</div>
        <div class="lbl">Card number</div><div class="inp"><span data-type="0+0.4">1234567</span></div>
        <div class="lbl">Expires</div><div class="inp"><span data-type="0+1">14/03/2029</span></div>`) +
      scr(`<div class="mini">Step 2 of 4</div><div class="app-h1" style="font-size:36px">Check it</div>
        <span class="pill on" data-hl="2:3">Checked online</span><span class="pill">Card sighted</span><span class="pill">Screening Unit letter</span>
        <div class="lbl">Name on the card</div><div class="inp"><span data-type="3+0.4">Alexandra Kim</span></div>`, 'data-cap="2"')), 400),
    captions: [
      'Step one: enter the **Card number** and **Expires** date as printed. Cards last three years, so a later expiry is refused.',
      'Ask for the card, or a photo of it. A card already on record is filled in for you.',
      'Step two: check the name, number and expiry match, and that it hasn’t been cancelled. Choose **Checked online**, **Card sighted** or **Screening Unit letter**.',
      'Enter the **Name on the card** as the card or website shows it, even if HQ has a different name.',
    ],
  },
  {
    name: 'Step 3',
    html: hdr('Checks', 'Register with the Screening Unit', role('taylor')) + body(club(
      scr(`<div class="mini">Step 3 of 4</div><div class="app-h1" style="font-size:34px">Register them with the Screening Unit</div>
        <div class="mini" style="margin:10px 0" data-hl="0+0.5:1">Use Register card holders on its website, signed in as the club or its association.</div>
        <span class="pill on" data-hl="1:2">Registered</span><span class="pill" data-hl="2:3">Not yet</span>`)), 400),
    captions: [
      'Step three: register them with the Screening Unit as doing child-related work with your club. Use **Register card holders** on its website, signed in as the club or its association.',
      'Then the Unit tells you if their card stops counting. A renewed card is registered again.',
      'Choose **Registered**, or **Not yet** to come back to it. They then stay under **Needs attention** in the report.',
    ],
  },
  {
    name: 'Step 4',
    html: hdr('Checks', 'Confirm and record', role('taylor')) + body(club(
      scr(`<div class="mini">Step 4 of 4</div><div class="app-h1" style="font-size:36px">Confirm</div>
        <div data-hl="0+0.5:1" style="border-radius:20px">${chk('Card 1234567, expires 14 Mar 2029', '')}${chk('Alexandra Kim', 'name on the card')}${chk('Checked online', '')}${chk('Registered with the Screening Unit', '')}</div>
        <div class="btn" data-tap="1+0.6">Record check</div>`)), 400),
    captions: [
      'Step four: the screen reads it all back. Nothing is saved until you tap **Record check**.',
      'It saves the card and your check together, with your name and the date. A role paused for the check comes back at once.',
      'Check again when someone joins, renews, and at least once a year. You can’t check your own card: another officer or an admin does.',
    ],
  },
  end(['Tap a person in the report', 'Card, check, register, confirm', 'Check every card at least once a year'], 'Screening Unit notices and stand-downs'),
];
