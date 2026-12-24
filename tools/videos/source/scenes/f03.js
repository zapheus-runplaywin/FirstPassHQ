SERIES.label = 'For physios'; SERIES.total = 10;
const ptiles = (at = {}) => `<div class="row" style="gap:12px;align-items:stretch">
  <div class="card tile" ${at.i || ''}><b>Injuries</b><div class="big">2</div><div class="k">current injuries</div><div class="warn">ⓘ 1 waiting for you</div></div>
  <div class="card tile" ${at.c || ''}><b>Check-ins</b><div class="big">10/12</div><div class="k">athletes checked in today</div></div></div>`;
const ptop = (at = {}) => `<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg)">🛡 Raise a concern</span></div>${ptiles(at)}`;
const field = (l, v, at = '') => `<div class="lbl">${l}</div><div class="inp" ${at}>${v}</div>`;
const SCENES = [
  title(3, 'Adding a<br>physio update', 'Restrictions, return date<br>and your report',
    'How to add your update to an injury: your notes, restrictions, expected return and report.'),
  {
    name: 'Physio update',
    html: hdr('Injuries', 'Physio update', role('finley') + role('priya')) + body(phone(
      scr(`${back('Injuries')}<div class="app-h1" style="font-size:38px">Right hamstring</div><div class="app-sub">Priya Shah</div>
        <div class="btn" data-hl="0+0.6:1" data-tap="1">Add physio update</div><div class="btn2">Clear to play</div>`) +
      scr(`<div class="app-h1" style="font-size:38px">Physio update</div>
        ${field('Your update', '<span data-type="1+0.4">Strength 80%. Jog only, no sprinting. Review Friday.</span>', 'style="min-height:110px"')}
        ${field('Restrictions', 'No sprinting', 'data-hl="2:3"')}
        ${field('Expected back', 'Sat, Dec 19, 2026', 'data-hl="2:3"')}
        <div class="card" style="margin-top:14px" data-hl="3:4"><b>My report (optional)</b><div class="k" style="font-size:21px">A PDF or a photo of your report, not of the injury.</div><div class="btn2" style="margin-top:10px">Attach a file</div></div>
        <div class="btn" data-tap="4+0.4">Save update</div>`, 'data-cap="1"'), 'Team'), 400),
    captions: [
      'Open an injury of an athlete you look after, and tap **Add physio update**.',
      'Write **Your update**: your assessment, treatment and what to do next.',
      'Set **Restrictions**, such as no sprinting, and when they’re **Expected back**. Coaches see both.',
      'Attach **My report** if you have one: a PDF or a photo of your report, never of the injury.',
      'Tap **Save update**. It shows in the history as “Finley (physio)”.',
    ],
  },
  {
    name: 'Good to know',
    html: hdr('Injuries', 'Good to know') + body(stack(
      point('👪', 'Athletes and parents add updates too', 'but only they ask for clearance', '#2274A5', 0) +
      point('🧠', 'Possible concussion', 'you can mark it in an update', '#F28B82', 1) +
      point('👁', 'Documents are private', 'every opening is recorded', 'var(--app-accent)', 2)), 400),
    captions: [
      'The athlete and their parents can add updates too, but only they ask for clearance.',
      'You can mark **Possible concussion** in an update. The concussion video shows what follows.',
      'Opening a document is recorded, and shown to the athlete and their parents.',
    ],
  },
  end(['<b>Add physio update</b> on the injury', 'Set restrictions and expected back', 'Attach <b>My report</b>, never a photo of the injury'], 'Logging an injury'),
];
