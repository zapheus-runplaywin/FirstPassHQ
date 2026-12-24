SERIES.label = 'For physios'; SERIES.total = 10;
const ptiles = (at = {}) => `<div class="row" style="gap:12px;align-items:stretch">
  <div class="card tile" ${at.i || ''}><b>Injuries</b><div class="big">2</div><div class="k">current injuries</div><div class="warn">ⓘ 1 waiting for you</div></div>
  <div class="card tile" ${at.c || ''}><b>Check-ins</b><div class="big">10/12</div><div class="k">athletes checked in today</div></div></div>`;
const ptop = (at = {}) => `<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg)">🛡 Raise a concern</span></div>${ptiles(at)}`;
const field = (l, v, at = '') => `<div class="lbl">${l}</div><div class="inp" ${at}>${v}</div>`;
const SCENES = [
  title(4, 'Logging<br>an injury', 'When it happens,<br>at training or a game',
    'How to log an injury for an athlete you look after, at training or a game.'),
  {
    name: 'Log an injury',
    html: hdr('Injuries', 'Hurt at training?', role('finley')) + body(phone(
      scr(`${ptop({ i: 'data-hl="0+0.6:1" data-tap="1"' })}`) +
      scr(`${back('Injuries')}<div class="app-h1" style="font-size:40px">Log an injury</div>
        ${field('Athlete', 'Ella Brooks', 'data-hl="2:2+1.5"')}
        ${field('Where is the injury?', '<span data-type="2+1">Left ankle</span>')}
        ${field('What happened?', '<span data-type="2+2">Rolled it landing. Iced and taped.</span>', 'style="min-height:100px"')}
        <div class="lbl">When did it happen?</div><span class="pill on">Today</span><span class="pill">Yesterday</span>`, 'data-cap="1"') + scr(`<div class="lbl" style="margin-top:0">Restrictions (optional)</div><div class="inp" style="color:var(--app-muted)">For example, no jumping or tumbling</div><div class="lbl">Expected back</div><div class="inp"></div><div class="card row" style="margin-top:16px" data-hl="3:4"><span style="font-size:22px">Possible concussion: a knock to the head, face or neck, or any sign of concussion</span><span class="tg"></span></div><div class="btn" data-tap="4+0.4">Log injury</div>`, 'data-cap="3"'), 'Team'), 400),
    captions: [
      'When an athlete you look after is hurt at training or a game, log it there and then.',
      'In the **Team** tab, tap **Injuries**, then **Log an injury**.',
      'Choose the athlete. Only athletes you look after are listed. Say where it is and what happened, including first aid.',
      'For a knock to the head, face or neck, or any sign of concussion, switch on **Possible concussion**.',
      'Tap **Log injury**.',
    ],
  },
  {
    name: 'What happens',
    html: hdr('Injuries', 'What happens next', role('finley') + role('ella')) + body(stack(
      point('✓', 'Confirmed by you', 'as you log it: nothing more to confirm', '#4ADE80', 0) +
      point('🔔', 'Told straight away', 'the athlete and their parents', 'var(--app-accent)', 1) +
      point('📋', 'On their record', 'they ask for clearance when ready', '#2274A5', 2)), 400),
    captions: [
      'An injury you log is confirmed by you as you log it.',
      'The athlete and their parents or guardians are told straight away.',
      'It goes on their injury record, where you add updates and they ask for clearance.',
    ],
  },
  end(['<b>Injuries</b>, then <b>Log an injury</b>', 'Switch on <b>Possible concussion</b> if in doubt', 'You confirm it as you log it'], 'Clear to play'),
];
