const SCENES = [
  title(14, 'Injuries', 'Your injured athletes,<br>and their clearances',
    'How to see your team’s injuries, log one at training, and sign off a clearance.'),
  {
    name: 'Your team’s injuries',
    html: hdr('Injuries', 'Who’s injured?', role('casey')) + body(phone(
      scr(`${teamTop({ i: 'data-hl="0+0.6:1" data-tap="1"' })}`) +
      scr(`<div class="app-h1" style="font-size:40px">Injuries</div><div class="app-sub">Your athletes’ current injuries</div>
        <div class="btn">Log an injury</div>
        <div class="sec">Waiting for your sign-off</div><div class="card" data-hl="3:4"><div class="row"><b>Jordan Lee</b><span class="chip">Clearance to review</span></div><div class="k">Left ankle</div></div>
        <div class="sec">Injured athletes</div><div class="card" data-hl="1+0.8:2"><b>Priya Shah</b><div class="k">Right knee · No jumping · back Sat 19 Dec</div></div>
        <div class="mini">Including cleared ›</div>`, 'data-cap="1"'), 'Team'), 400),
    captions: [
      'The **Injuries** tile shows your team’s current injuries, and any clearance waiting for you.',
      'Tap it for each injury’s restrictions and expected return date.',
      'Open one for its full history, including the physio’s updates and documents.',
      'Under 18s’ injuries show only once a parent has given consent for injuries.',
    ],
  },
  {
    name: 'Log an injury',
    html: hdr('Injuries', 'Hurt at training?', role('casey')) + body(phone(
      scr(`${back('Injuries')}<div class="app-h1" style="font-size:40px">Log an injury</div>
        <div class="lbl">Athlete</div><div class="inp">Mia Chen</div>
        <div class="lbl">Where is the injury?</div><div class="inp"><span data-type="1+0.4">Right wrist</span></div>
        <div class="lbl">What happened?</div><div class="inp" style="min-height:110px"><span data-type="1+1.4">Fell on it at training. Iced.</span></div>
        <div class="lbl">When did it happen?</div><span class="pill on">Today</span><span class="pill">Yesterday</span>`) + scr(`<div class="lbl" style="margin-top:0">Restrictions (optional)</div><div class="inp" style="color:var(--app-muted)">For example, no jumping or tumbling</div><div class="lbl">Expected back</div><div class="inp"></div><div class="card row" style="margin-top:16px" data-hl="2:3"><span style="font-size:22px">Possible concussion: a knock to the head, face or neck, or any sign of concussion</span><span class="tg"></span></div><div class="btn" data-tap="3+0.4">Log injury</div>`, 'data-cap="2"'), 'Team'), 400),
    captions: [
      'When an athlete is hurt at training or a game, log it there and then: **Injuries**, then **Log an injury**.',
      'Choose the athlete, say where it is and what happened, including any first aid.',
      'For a knock to the head, or any sign of concussion, switch on **Possible concussion**. If in doubt, sit them out.',
      'Tap **Log injury**. The athlete and their parents are told straight away.',
    ],
  },
  {
    name: 'Sign off a clearance',
    html: hdr('Injuries', 'Sign off a clearance', role('casey') + role('jordan')) + body(phone(
      scr(`<div class="row"><div class="app-h1" style="font-size:40px">Left ankle</div><span class="chip">Clearance asked for</span></div><div class="app-sub">Jordan Lee</div>
        <div class="card"><b>Getting cleared to play</b><div class="k" style="font-size:22px">1. Reported ✓ · 2. Asked for ✓ · <span class="y">3. Your turn</span> · 4. Committee</div></div>
        <div class="card row" data-hl="1:2"><span>📄 physio-letter.pdf</span><span class="app-back" style="margin:0">View</span></div>
        <div class="lbl">Note (optional)</div><div class="inp"><span data-type="2+0.4">Trained fully on Tuesday</span></div>
        <div class="btn" data-tap="2+2.2">Endorse clearance</div><div class="btn2" data-hl="3:4">Send back</div>`), 'Team'), 400),
    captions: [
      'When an athlete asks for clearance, it’s on your to-do list and under **Waiting for your sign-off**.',
      'Open it and check the proof: tap **View**. Opening a document is recorded.',
      '**Endorse clearance** passes it to the committee, with a note if you like.',
      'Or **Send back** with a note saying what’s missing.',
      'A physio can endorse too, and a physio’s sign-off clears the athlete at once. Only a physio signs off a suspected concussion.',
    ],
  },
  end(['The <b>Injuries</b> tile shows who’s hurt', '<b>Log an injury</b> at training', 'Check the proof, then <b>Endorse</b> or <b>Send back</b>'], 'Medical and emergency details'),
];
