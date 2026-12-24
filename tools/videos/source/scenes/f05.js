SERIES.label = 'For physios'; SERIES.total = 10;
const ptiles = (at = {}) => `<div class="row" style="gap:12px;align-items:stretch">
  <div class="card tile" ${at.i || ''}><b>Injuries</b><div class="big">2</div><div class="k">current injuries</div><div class="warn">ⓘ 1 waiting for you</div></div>
  <div class="card tile" ${at.c || ''}><b>Check-ins</b><div class="big">10/12</div><div class="k">athletes checked in today</div></div></div>`;
const ptop = (at = {}) => `<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg)">🛡 Raise a concern</span></div>${ptiles(at)}`;
const field = (l, v, at = '') => `<div class="lbl">${l}</div><div class="inp" ${at}>${v}</div>`;
const SCENES = [
  title(5, 'Clear<br>to play', 'Clear an athlete,<br>or endorse their request',
    'How to clear an athlete to play, and how to review a clearance they asked for.'),
  {
    name: 'Clear to play',
    html: hdr('Clearance', 'Clear them yourself', role('finley') + role('priya')) + body(phone(
      scr(`${back('Injuries')}<div class="app-h1" style="font-size:38px">Right hamstring</div><div class="app-sub">Priya Shah</div>
        <div class="btn">Add physio update</div><div class="btn2" data-hl="0+0.6:1" data-tap="1">Clear to play</div>`) +
      scr(`<div class="app-h1" style="font-size:38px">Clear to play</div>
        ${field('Your assessment', '<span data-type="1+0.4">Full strength and pain-free at training.</span>', 'style="min-height:110px"')}
        <div class="mini" style="margin:10px 0" data-hl="2:3">Clears them to play straight away, without the athlete asking. Attach your report or letter: HQ then checks it and accepts it for the record, or leaves it with the committee if a check fails.</div>
        <div class="card"><b>My report (optional)</b><div class="btn2" style="margin-top:10px">Attach a file</div></div>
        <div class="btn" data-tap="3+0.4">Clear to play</div>`, 'data-cap="1"'), 'Team'), 400),
    captions: [
      'Assessed an athlete at training and they’re ready? Open their injury and tap **Clear to play**.',
      'Write **Your assessment**. It’s required. Attach **My report** if you have one.',
      'It clears them straight away, without the athlete asking, so coaches and registers show them as cleared.',
      'Tap **Clear to play**. Then it’s accepted for the record.',
    ],
  },
  {
    name: 'For the record',
    html: hdr('Clearance', 'Accepted for the record', role('finley')) + body(stack(
      point('✓', 'Your own athlete', 'you look after them as their physio', '#4ADE80', 0) +
      point('📎', 'Proof attached', 'your report, or their letter', '#4ADE80', 1) +
      point('U18', 'Under 18s', 'your current check, the letter, a parent’s consent', '#F472B6', 2) +
      point('⚠', 'Not a concussion', 'the committee always accepts those', 'var(--app-accent)', 3)), 400),
    captions: [
      'HQ checks your clearance straight away: that you look after the athlete as their physio,',
      'and that proof is attached, so attach **My report**.',
      'For an under 18, you need a current Working With Children Check on file, the proof must be the letter and never a photo of the injury, and a parent must have given consent.',
      'If every check passes, HQ accepts it for the record. If one fails, or it was a concussion, a committee member other than you accepts it.',
    ],
  },
  {
    name: 'When they ask',
    html: hdr('Clearance', 'When they ask for it', role('finley') + role('jordan')) + body(phone(
      scr(`<div class="sec" style="margin-top:0">Waiting for your sign-off</div>
        <div class="card" data-hl="0+0.5:1"><div class="row"><b>Jordan Lee</b><span class="chip">Clearance to review</span></div><div class="k">Left ankle</div></div>
        <div class="card row" data-hl="1:2"><span>📄 physio-letter.pdf</span><span class="app-back" style="margin:0">View</span></div>
        <div class="btn" data-hl="2:3">Clear to play</div><div class="btn2" data-hl="3:4">Send back</div>`), 'Team'), 400),
    captions: [
      'When an athlete or parent asks for clearance, it’s on your to-do list and under **Waiting for your sign-off**.',
      'Open it and check the proof: tap **View**. Opening a document is recorded.',
      'Tap **Clear to play** to endorse it. A physio’s sign-off clears them at once.',
      'Or **Send back**, saying what’s missing.',
      'Only a physio endorses a suspected concussion. If the club turns on **Only physios endorse clearances**, every clearance waits for you.',
    ],
  },
  end(['<b>Clear to play</b> after you’ve assessed them', 'Or review their request: <b>Clear to play</b> or <b>Send back</b>', 'Attach your report: HQ checks it for the record'], 'Concussion'),
];
