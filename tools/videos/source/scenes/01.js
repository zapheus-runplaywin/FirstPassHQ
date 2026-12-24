const SCENES = [
  title(1, 'Your team<br>after selections', 'What changes once your<br>final team is named',
    'Once selections are over and your final team is named, here’s how HQ helps you run it.'),
  {
    name: 'From squad to team',
    html: hdr('Selections are over', 'From squad to team', role('casey')) + body(stack(`
      <div class="big-card" data-cap="0"><div style="font-weight:800">17 & Under Squad</div><div class="who">Everyone trialling: 24 athletes</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:16px">${Array.from({ length: 24 }, (_, i) => `<span class="av" style="background:${i < 12 ? '#2274A5' : '#475569'};color:#fff;width:52px;height:52px"></span>`).join('')}</div></div>
      <div style="text-align:center;font-size:60px;color:var(--app-accent)" data-cap="1">↓</div>
      <div class="big-card" data-cap="1" style="border:4px solid var(--app-accent)"><div style="font-weight:800">17 & Under Team</div><div class="who">Your named team: 12 athletes</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:16px">${Array.from({ length: 12 }, () => `<span class="av" style="background:#2274A5;width:52px;height:52px"></span>`).join('')}</div></div>
      <div style="text-align:center;font-size:32px;color:#CBD5E1" data-cap="2">Squad check-ins and medical details drop away</div>`, 30), 400),
    captions: [
      'During selections, Casey looks after everyone in the 17 & Under squad.',
      'When an admin marks the **squad phase complete**, Casey looks after only the athletes in the named team.',
      'The squad drops out of check-ins and medical details. Everything now centres on the team.',
    ],
  },
  {
    name: 'Today',
    html: hdr('Every day', 'Start on Today', role('casey')) + body(phone(
      scr(`<div class="mini">Mon 7 Dec</div><div class="me-row" style="margin-top:20px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Casey</div><div class="app-sub">Coach · Head Coach, 17 & Under</div></div><span class="me-chev">›</span></div>
        <div class="card" data-hl="1:2"><div class="sec" style="margin-top:0">Next up</div><b>Training</b> · Today 6:00 pm<div class="k">Main courts</div>
          <div class="btn" style="padding:14px;font-size:23px">Take attendance</div></div>
        <div class="row" style="justify-content:flex-start;gap:12px;margin:18px 0 10px"><b style="font-size:26px">Needs you</b><span class="pill on" style="margin:0;padding:4px 16px">4</span></div>
        <div data-hl="2:4" style="border-radius:20px">
        ${todo('Check in with 1 athlete', 'They scored low on today’s check-in')}
        ${todo('Review Jordan Lee’s clearance', 'Left ankle · waiting for your sign-off')}
        ${todo('Review 2 new or changed absences')}
        ${todo('Set team goals for Round 6 v Comets')}</div>`), 'Today')),
    captions: [
      'The app opens on **Today**. It answers two questions: what’s next, and what needs you.',
      '**Next up** is your next session. On the day, **Take attendance** sits right under it.',
      '**Needs you** is your to-do list: athletes to check in with, clearances, absences, goals.',
      'Tap any item to go straight to the job. It disappears once it’s done.',
    ],
  },
  {
    name: 'The Team tab',
    html: hdr('Your team', 'The Team tab', role('casey')) + body(phone(
      scr(`${teamTop({ c: 'data-hl="1:1+2.2"', a: 'data-hl="1+2.2:1+4.4"', i: 'data-hl="1+4.4:2"' })}
        <div class="card row" style="margin-top:16px"><span><b>Surveys</b><div class="k" style="font-size:22px">Send a survey and see results</div></span><span>›</span></div>
        <div class="sec">My squads and teams</div><span class="pill on">17 & Under · Team</span><div class="mini">Team · Head Coach</div>`) +
      scr(`<div class="sec" style="margin-top:4px">My squads and teams</div><span class="pill on">17 & Under · Team</span><div class="mini" style="margin-bottom:12px">Team · Head Coach</div>
        <div data-hl="3:4" style="border-radius:20px">${crow('<b>Team goals</b><div class="k" style="font-size:21px">Round 6 v Comets · Sun 13 Dec</div>')}${crow('Medical and emergency details')}${crow('Choose captains')}</div>
        <div class="row"><div class="sec">People</div><div class="mini">12 athletes, 3 staff</div></div>
        <div data-hl="4:5" style="border-radius:20px"><b style="font-size:24px">Needs a look</b>
        <div class="reg"><span>Jordan Lee<div style="font-size:21px;font-weight:700">ⓘ Clearance to review</div></span><span>›</span></div>
        <div class="reg"><span>Priya Shah <span class="mini">Captain</span><div style="font-size:21px;font-weight:700">ⓘ Injured</div></span><span>›</span></div></div>
        <b style="font-size:24px;display:block;margin-top:14px">Final team</b><div class="reg"><span>Mia Chen <span class="mini">Vice captain</span></span><span>›</span></div>`, 'data-cap="3"')) + ''),
    captions: [
      'The **Team** tab answers: how are my athletes going?',
      'Three tiles lead with today’s numbers: **check-ins**, **attendance** over four weeks, and current **injuries**. Each opens its screen.',
      'Under them are your other tools, such as **Surveys**.',
      'Then your team. Its rows open **Team goals**, **Medical and emergency details** and **Choose captains** in one tap.',
      'Then its people. Anyone with an injury comes first, under **Needs a look**, and tapping them opens it.',
    ],
  },
  {
    name: 'The videos in this series',
    html: hdr('This series', 'One short video<br>for each job') + body(`<div style="padding:0 60px;display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:28px;font-weight:600">
      ${['Team events', 'Taking attendance', 'Absences and records', 'Session plans', 'Check-ins', 'Training load', 'Messages', 'Chat groups', 'Surveys and polls', 'Choosing captains', 'Game goals', 'Awards and live stats', 'Injuries', 'Medical details', 'Season KPIs']
        .map((t, i) => `<div class="big-card" style="font-size:28px;padding:18px 24px" data-cap="${i < 8 ? 1 : 2}"><span style="color:#F75C03;font-weight:800">${i + 2}</span> ${t}</div>`).join('')}</div>`, 380),
    captions: [
      'Each of the other videos shows one job, step by step.',
      'Week to week: events, attendance, absences, session plans, check-ins, training load, messages and chat groups.',
      'Then surveys, captains, game day, injuries, medical details and season KPIs.',
      'Some features are switched on by your club. If you can’t see one, ask a club admin.',
    ],
  },
  end(['You look after your named team once the squad phase is complete', '<b>Today</b> shows what’s next and what needs you', 'The <b>Team</b> tab shows how your athletes are going'], 'Adding team events'),
];
