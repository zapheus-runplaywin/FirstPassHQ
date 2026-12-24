SERIES.label = 'For managers'; SERIES.total = 10;
const mtiles = (at = {}) => `<div class="row" style="gap:12px;align-items:stretch">
  <div class="card tile" ${at.a || ''}><b>Attendance</b><div class="big" style="font-size:40px">📋</div><div class="k">Take attendance and see past sessions</div></div>
  <div class="card tile" ${at.i || ''}><b>Injuries</b><div class="big" style="font-size:40px">⊕</div><div class="k">Log an injury at training or a game</div></div></div>`;
const SCENES = [
  title(1, 'Your role<br>as manager', 'Today, the Team tab,<br>and what you see',
    'What HQ gives you as a team manager, and where everything is.'),
  {
    name: 'Today',
    html: hdr('Every day', 'Start on Today', role('sam')) + body(phone(
      scr(`<div class="mini">Mon 7 Dec</div><div class="me-row" style="margin-top:20px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Sam</div><div class="app-sub" data-hl="0+1:1">Manager · Manager, 17 & Under</div></div><span class="me-chev">›</span></div>
        <div class="card" data-hl="1:2"><div class="sec" style="margin-top:0">Next up</div><b>Training</b> · Today 6:00 pm<div class="k">Main courts</div>
          <div class="btn" style="padding:14px;font-size:23px">Take attendance</div></div>
        <div class="row" style="justify-content:flex-start;gap:12px;margin:18px 0 10px"><b style="font-size:26px">Needs you</b><span class="pill on" style="margin:0;padding:4px 16px">2</span></div>
        <div data-hl="2:3" style="border-radius:20px">
        ${todo('Review 2 new or changed absences')}
        ${todo('Answer the club survey', 'Presentation night')}</div>`), 'Today')),
    captions: [
      'HQ opens on **Today**. Under your name it shows your role and team: **Manager, 17 & Under**.',
      '**Next up** is your team’s next session. On the day, **Take attendance** sits right under it.',
      '**Needs you** is your to-do list, such as absences to review. Tap an item to go straight to it.',
    ],
  },
  {
    name: 'The Team tab',
    html: hdr('Your team', 'The Team tab', role('sam')) + body(phone(
      scr(`<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg)">🛡 Raise a concern</span></div>${mtiles({ a: 'data-hl="0+0.5:0+2.5"', i: 'data-hl="0+2.5:1"' })}
        <div class="card row" style="margin-top:16px" data-hl="1:2"><span><b>Surveys</b><div class="k" style="font-size:22px">Send a survey and see results</div></span><span>›</span></div>
        <div class="sec">My squads and teams</div><b>17 & Under</b><div class="mini">Team · Manager</div>`) +
      scr(`<div class="sec" style="margin-top:4px">My squads and teams</div><b>17 & Under</b><div class="mini" style="margin-bottom:12px">Team · Manager</div>
        <div data-hl="2:3" style="border-radius:20px">${crow('<b>Medical and emergency details</b><div class="k" style="font-size:21px">12 athletes</div>')}</div>
        <div class="row"><div class="sec">People</div><div class="mini">12 athletes, 3 staff</div></div>
        <div data-hl="3:4" style="border-radius:20px"><b style="font-size:24px">Needs a look</b>
        <div class="reg"><span>Priya Shah <span class="mini">Captain</span><div style="font-size:21px;font-weight:700">ⓘ Injured</div></span><span>›</span></div>
        <b style="font-size:24px;display:block;margin-top:14px">Final team</b>
        <div class="reg"><span>Jordan Lee<div class="g" style="font-size:21px">✓ Cleared</div></span><span>›</span></div></div>
        <div class="reg"><span>Mia Chen <span class="mini">Vice captain</span></span><span>›</span></div>`, 'data-cap="2"'), 'Team'), 400),
    captions: [
      'The **Team** tab starts with two tiles: **Attendance**, and **Injuries** to log one at training or a game.',
      'Then **Surveys**, to ask your team something.',
      'Then your team, with its **Medical and emergency details**.',
      'And its people. Anyone **Injured**, so not training yet, comes first, under **Needs a look**. **Cleared** shows in green for 14 days after they’re cleared.',
    ],
  },
  {
    name: 'What managers see',
    html: hdr('Your role', 'Logistics, not coaching') + body(stack(
      point('✓', 'Yours', 'messages, surveys, events, attendance, absences, logging injuries', '#4ADE80', 0) +
      point('👁', 'Medical and emergency details', 'for your team, and every opening is recorded', 'var(--app-accent)', 1) +
      point('✕', 'Coaches only', 'check-ins, injury records, game goals, session plans, attendance figures', '#F28B82', 2) +
      point('↺', 'Squad phase complete?', 'you look after your named team', '#2274A5', 3)), 380),
    captions: [
      'Managers look after the logistics: messages, surveys, events, attendance, absences, and logging injuries.',
      'You can open your athletes’ medical and emergency details, for when it matters.',
      'Check-ins, injury records, game goals, session plans and attendance figures stay with the coaches.',
      'Once an admin marks the squad phase complete, it’s your named team you look after.',
    ],
  },
  {
    name: 'The videos in this series',
    html: hdr('This series', 'One short video<br>for each job') + body(`<div style="padding:0 60px;display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:28px;font-weight:600">
      ${['Team events', 'Taking attendance', 'Absences and sessions', 'Messages and chat groups', 'Surveys and polls', 'Logging an injury', 'Medical details', 'Your season KPIs', 'Awards and live stats']
        .map((t, i) => `<div class="big-card" style="font-size:28px;padding:18px 24px" data-cap="${i < 5 ? 1 : 2}"><span style="color:#F75C03;font-weight:800">${i + 2}</span> ${t}</div>`).join('')}</div>`, 380),
    captions: [
      'Each of the other videos shows one job, step by step.',
      'Week to week: events, attendance, absences, messages, and surveys.',
      'Then injuries, medical details, your season KPIs, and game day.',
      'Some features are switched on by your club. If you can’t see one, ask a club admin.',
    ],
  },
  end(['<b>Today</b> shows what’s next and what needs you', 'The <b>Team</b> tab has attendance, injuries and your people', 'Check-ins and injury records stay with coaches'], 'Adding team events'),
];
