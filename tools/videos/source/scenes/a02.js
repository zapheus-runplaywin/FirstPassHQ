SERIES.label = 'For athletes';
const SCENES = [
  title(2, 'Today and<br>your tabs', 'Where everything lives',
    'A quick tour of HQ for athletes: Today, and what’s in each tab.'),
  {
    name: 'Today',
    html: hdr('Today', 'What’s next, what needs you', role('jordan')) + body(phone(
      scr(`<div class="mini">Mon Dec 7</div><div class="me-row" style="margin-top:20px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Jordan</div><div class="app-sub">Athlete · 17 & Under</div></div><span class="me-chev">›</span></div>
        <div class="card" data-hl="1:2"><div class="sec" style="margin-top:0">Next up</div><b>Training</b> · Tonight 6:00 PM<div class="k">17 & Under · Main courts</div>
          <div class="btn2" style="padding:12px;font-size:22px">Can’t make it</div></div>
        <div class="row" style="justify-content:flex-start;gap:12px;margin:18px 0 10px"><b style="font-size:26px">Needs you</b><span class="pill on" style="margin:0;padding:4px 16px">3</span></div>
        <div data-hl="2:3" style="border-radius:20px">${todo('Do your daily check-in')}${todo('Set your goals for Round 6 v Comets', 'Due Sun 13 Dec')}${todo('Answer: End of season survey')}</div>`), 'Today'), 400),
    captions: [
      'HQ opens on **Today**. It answers two questions: what’s next, and what needs you.',
      '**Next up** is your next session. If you can’t go, tap **Can’t make it** right there.',
      '**Needs you** is your to-do list. Tap an item to go straight to it. It disappears once it’s done.',
      'Anything due soon turns amber, and anything overdue turns red and moves to the top.',
    ],
  },
  {
    name: 'The tabs',
    html: hdr('Your tabs', 'Four tabs, and Me') + body(stack(
      point('📅', 'Calendar', 'your team’s events, club events and games', '#2274A5', 0) +
      point('✉', 'Messages', 'from coaches and the club, and chat groups', '#F75C03', 1) +
      point('👥', 'Team', 'your attendance, injuries, squad and team, game goals', '#F1C40F', 2) +
      point('👤', 'Me', 'tap your name on Today: check-in, your details, your picture, Help', '#4ADE80', 3)), 380),
    captions: [
      '**Calendar** shows your team’s training and games, and club events.',
      '**Messages** has messages from your coaches and the club, and your team’s chat groups.',
      '**Team** has your attendance and injuries, your squad and team, your game goals, and session plans your coaches share.',
      'Tap your name for **Me**: your daily check-in, your details, your picture, and **Help** with the full guide.',
    ],
  },
  {
    name: 'Raise a concern',
    html: hdr('Always there', 'Raise a concern', role('jordan')) + body(phone(
      scr(`<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid #F1C40F;background:#000" data-hl="0+0.5:2">🛡 Raise a concern</span></div>
        <div class="sec">My squads and teams</div><span class="pill on">17 & Under · Team</span><div class="mini">Team · Athlete</div>`), 'Team'), 400),
    captions: [
      '**Raise a concern** is at the top of every tab.',
      'Use it for anything that worries you. There’s a video on it later in this series.',
    ],
  },
  end(['<b>Today</b> shows what’s next and what needs you', 'Tap a to-do to go straight to it', 'The full guide is under <b>Help</b> in Me'], 'Daily check-in'),
];
