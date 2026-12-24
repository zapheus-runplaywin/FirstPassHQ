SERIES.label = 'For physios'; SERIES.total = 10;
const ptiles = (at = {}) => `<div class="row" style="gap:12px;align-items:stretch">
  <div class="card tile" ${at.i || ''}><b>Injuries</b><div class="big">2</div><div class="k">current injuries</div><div class="warn">ⓘ 1 waiting for you</div></div>
  <div class="card tile" ${at.c || ''}><b>Check-ins</b><div class="big">10/12</div><div class="k">athletes checked in today</div></div></div>`;
const ptop = (at = {}) => `<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg)">🛡 Raise a concern</span></div>${ptiles(at)}`;
const field = (l, v, at = '') => `<div class="lbl">${l}</div><div class="inp" ${at}>${v}</div>`;
const SCENES = [
  title(1, 'Your role<br>as physio', 'Who you look after,<br>and where to start',
    'What HQ gives you as a club physio, and which athletes you look after.'),
  {
    name: 'Who you look after',
    html: hdr('Your role', 'Who you look after', role('finley')) + body(stack(
      point('★', 'Head Physio', 'every athlete in the club, in a squad or team or not', 'var(--app-accent)', 0) +
      point('1', 'A physio in squads or teams', 'the athletes in them, even after selections', '#4ADE80', 1) +
      point('0', 'In no squad or team', 'no athletes yet: ask an admin to place you', '#F28B82', 2) +
      point('✓', 'A current check', 'your physio role pauses if it lapses', '#2274A5', 3)), 380),
    captions: [
      'An admin can mark one physio as **Head Physio**. The Head Physio looks after every athlete.',
      'Other physios look after the athletes in the squads and teams they’re placed in. A squad’s physio keeps all its athletes after selections.',
      'A physio in no squad or team looks after nobody yet. A club with one physio should make them Head Physio.',
      'Like coaches, you need a current Working With Children Check. Your role pauses if it lapses, until an admin or the WWC Registration Officer accepts your renewed card.',
    ],
  },
  {
    name: 'Today',
    html: hdr('Every day', 'Start on Today', role('finley')) + body(phone(
      scr(`<div class="mini">Mon 7 Dec</div><div class="me-row" style="margin-top:20px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Finley</div><div class="app-sub">Physio</div></div><span class="me-chev">›</span></div>
        <div class="row" style="justify-content:flex-start;gap:12px;margin:18px 0 10px"><b style="font-size:26px">Needs you</b><span class="pill on" style="margin:0;padding:4px 16px">2</span></div>
        <div data-hl="1:2" style="border-radius:20px">${todo('Confirm Mia Chen’s injury', 'Right wrist · logged at training')}
        ${todo('Review Priya Shah’s clearance', 'Right hamstring · waiting for your sign-off')}</div>`), 'Today'), 400),
    captions: [
      'HQ opens on **Today**.',
      '**Needs you** lists your jobs: injuries to confirm, and clearances to review. Tap one to go straight to it.',
    ],
  },
  {
    name: 'Team tab',
    html: hdr('Your athletes', 'The Team tab', role('finley')) + body(phone(
      scr(`${ptop({ i: 'data-hl="0+0.5:1"', c: 'data-hl="1:2"' })}
        <div class="sec">My squads and teams</div><b>17 & Under Squad</b><div class="mini">Squad · Physio</div>
        <div data-hl="2:3" style="border-radius:20px">${crow('<b>Medical and emergency details</b><div class="k" style="font-size:21px">24 athletes</div>')}</div>
        <div class="sec">People</div><div data-hl="3:4" style="border-radius:20px"><b style="font-size:24px">Needs a look</b>
        <div class="reg"><span>Priya Shah<div style="font-size:21px;font-weight:700">ⓘ Clearance to review</div></span><span>›</span></div>
        <div class="reg"><span>Mia Chen<div style="font-size:21px;font-weight:700">ⓘ Injured</div></span><span>›</span></div></div>`), 'Team'), 400),
    captions: [
      'For a physio, the **Team** tab starts with **Injuries**: current injuries, and how many wait for you.',
      'Then **Check-ins**: squad and team averages, never one athlete’s answers.',
      'Then your squads and teams, with **Medical and emergency details**.',
      'And their people. Anyone with an injury comes first, under **Needs a look**. Tap them to open it.',
    ],
  },
  end(['The Head Physio looks after everyone', '<b>Today</b> lists injuries to confirm and clearances', '<b>Injuries</b> comes first in the Team tab'], 'Confirming a new injury'),
];
