SERIES.label = 'For the Head Physio'; SERIES.total = 3;
PEOPLE.harper = { n: 'Harper', r: 'Head Physio', c: '#F1C40F' };
const field = (l, v, at = '') => `<div class="lbl">${l}</div><div class="inp" ${at}>${v}</div>`;
const SCENES = [
  title(1, 'Being<br>Head Physio', 'The same as a physio,<br>for every athlete',
    'How the Head Physio differs from the club’s other physios.'),
  {
    name: 'Same jobs',
    html: hdr('Your role', 'The same jobs', role('harper')) + body(stack(
      point('✓', 'Everything a physio does', 'confirm injuries, updates, Clear to play, concussion', '#4ADE80', 0) +
      point('★', 'For every athlete', 'in a squad or team or not, placed or not', 'var(--app-accent)', 1) +
      point('✓', 'A current check', 'your role pauses if it lapses, like any physio', '#2274A5', 2)), 380),
    captions: [
      'As **Head Physio** you do the same jobs as any physio. The **For physios** videos all apply to you.',
      'The difference is who you look after: **every athlete in the club**, whether or not you’re placed in their squad or team.',
      'You still need a current Working With Children Check. Your role pauses if it lapses, as for any physio.',
    ],
  },
  {
    name: 'Who looks after whom',
    html: hdr('Your role', 'Who looks after whom', role('harper') + role('finley')) + body(stack(
      point('★', 'Head Physio', 'every athlete', 'var(--app-accent)', 0) +
      point('1', 'Squad or team physio', 'the athletes in their squads and teams', '#4ADE80', 1) +
      point('0', 'A physio placed nowhere', 'nobody, until placed or made Head Physio', '#F28B82', 2)), 380),
    captions: [
      'Other physios, like Finley, look after only the athletes in the squads and teams they’re placed in.',
      'You and they can both look after the same athlete. Either of you can confirm their injury or sign off their clearance.',
      'A physio placed nowhere looks after nobody. A club with one physio should make them **Head Physio**.',
    ],
  },
  {
    name: 'Today',
    html: hdr('Every day', 'Start on Today', role('harper')) + body(phone(
      scr(`<div class="mini">Mon Dec 7</div><div class="me-row" style="margin-top:20px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Harper</div><div class="app-sub" data-hl="0+0.5:1">Head Physio</div></div><span class="me-chev">›</span></div>
        <div class="row" style="justify-content:flex-start;gap:12px;margin:18px 0 10px"><b style="font-size:26px">Needs you</b><span class="pill on" style="margin:0;padding:4px 16px">3</span></div>
        <div data-hl="1:2" style="border-radius:20px">${todo('Confirm Mia Chen’s injury', 'Right wrist · 17 & Under Squad')}
        ${todo('Review Ella Brooks’s clearance', 'Left knee · Open Women')}
        ${todo('Review Priya Shah’s clearance', 'Right hamstring · 20 & Under Squad')}</div>`), 'Today'), 400),
    captions: [
      'Your **Today** says **Head Physio**. So does the Members list. On a squad or team roster you show as **Physio**.',
      '**Needs you** brings in injuries to confirm and clearances to review from every squad and team, not just one.',
    ],
  },
  {
    name: 'How it is given',
    html: hdr('Set by an admin', 'Physio title', role('harper') + role('admin')) + body(phone(
      scr(`${back('Members')}<div class="app-h1" style="font-size:38px">Harper</div><div class="app-sub">Physio</div>
        <div class="lbl" data-hl="0+0.5:1">Physio title</div>
        <div class="seg"><div>Physio</div><div class="on" data-tap="0+1.2">Head Physio</div></div>
        <div class="mini" style="margin:12px 0" data-hl="1:2">Looks after every athlete, whether or not they are in a squad or team.</div>`), 'Club', undefined, 'Club'), 400),
    captions: [
      'An admin makes you Head Physio on your member page, under **Physio title**. Only a physio can hold it.',
      'They save the page and it applies straight away. An admin can switch you back to **Physio** at any time.',
    ],
  },
  end(['The same jobs as any physio', 'For every athlete in the club', 'An admin sets it under <b>Physio title</b>'], 'The clearance backstop'),
];
