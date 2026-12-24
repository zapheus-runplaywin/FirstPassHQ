SERIES.label = 'For guests'; SERIES.total = 1;
PEOPLE.quinn = { n: 'Quinn', r: 'Guest', c: '#5EEAD4' };
const tabBar = (names, on) => `<div class="tabs">${names.map((t) => `<div class="${t === on ? 'on' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[t]}</svg>${t}</div>`).join('')}</div>`;
const gphone = (screens, on) => `<div class="phone" style="left:220px; top:5px;"><div class="sb"><span>9:41</span><span>●●● ▮</span></div>${screens}${tabBar(['Today', 'Calendar'], on)}</div>`;
const SCENES = [
  title(1, 'HQ as<br>a guest', 'The club calendar,<br>and a few things of your own',
    'What a guest of the club sees in HQ, and what a guest can do.'),
  {
    name: 'What a guest sees',
    html: hdr('Today', 'What you see', role('quinn')) + body(gphone(
      scr(`<div class="row"><span class="mini">Mon Dec 7</span><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px" data-hl="3:4">🛡 Raise a concern</span></div>
        <div class="me-row" style="margin-top:8px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Quinn</div><div class="app-sub">Guest</div></div><span class="me-chev">›</span></div>
        <div class="card" data-hl="1:2"><div class="sec" style="margin-top:0">Next up</div><b>Sponsors’ night</b> · Fri 6:30 PM<div class="k">Club calendar · Clubrooms</div></div>
        <div class="row" style="justify-content:flex-start;gap:12px;margin:18px 0 10px" data-hl="2:3"><b style="font-size:26px">Needs you</b><span class="pill on" style="margin:0;padding:4px 16px">1</span></div>
        <div class="card row" style="justify-content:flex-start;gap:16px" data-hl="2:3"><span style="width:34px;height:34px;border-radius:50%;border:3px solid var(--app-muted);flex:none"></span><span><b>Send the banner artwork</b><div class="k" style="font-size:21px">Personal</div></span></div>
        <div class="y" style="font-weight:700;font-size:24px">+ Add a task</div>`), 'Today'), 400),
    captions: [
      'A guest is an adult the club has invited in, such as a partner or sponsor. You have two tabs, **Today** and **Calendar**, and **Me** opens from your name on Today.',
      '**Calendar** shows the club calendar, and any calendar an admin shares with guests. **Next up**, on Today, is the next event on them.',
      'Your to-do list holds only your own tasks. Tap **+ Add a task** to add one. Only you see them.',
      '**Raise a concern** is at the top of every tab, for anything that worries you about a child, or how someone at the club behaves.',
    ],
  },
  {
    name: 'What a guest doesn’t get',
    html: hdr('Guests', 'What you don’t get') + body(stack(
      point('✉', 'No messages', 'guests aren’t sent messages or chat group posts', '#F75C03', 0) +
      point('👥', 'No squads or teams', 'so no athletes, check-ins, injuries or attendance', '#2274A5', 1) +
      point('✓', 'No check needed', 'a Working With Children Check is optional for a guest', '#4ADE80', 2)), 380),
    captions: [
      'Guests don’t get messages, so there’s no Messages tab.',
      'You’re never in a squad or team, so you see no athletes, and nothing about them.',
      'Guests don’t need a Working With Children Check.',
    ],
  },
  {
    name: 'Me',
    html: hdr('Me', 'Your details', role('quinn')) + body(gphone(
      scr(`${back('Me')}<div class="app-h1" style="font-size:38px">Your details</div>
        <div class="lbl">Preferred name</div><div class="inp" data-hl="0+0.5:1">Quinn</div>
        <div class="card" style="padding:6px 22px;margin-top:16px" data-hl="1:2"><div class="reg" style="border:0"><span>To-do notifications</span><span class="tg on"></span></div></div>
        <div class="card row" data-hl="2:4"><span><b>Working With Children Check (optional)</b><div class="k" style="font-size:21px">Guests don’t need one</div></span><span>›</span></div>`), 'Me'), 400),
    captions: [
      'In **Me**, **Your details** holds your preferred name: what Today calls you.',
      'It also has the **To-do notifications** switch.',
      'And **Working With Children Check (optional)**. If you have a card, you can send it in from there.',
      'With a current check, the club can name a guest as a safeguarding officer, such as an independent Child Safety Officer from outside the club.',
      '**Me** also has **Help**, with the user guide and these videos, and **My account**, to switch club, sign out or delete your account.',
    ],
  },
  end(['Guests see the club calendar', 'No messages, squads or teams', '<b>Raise a concern</b> is on every tab'], ''),
];
