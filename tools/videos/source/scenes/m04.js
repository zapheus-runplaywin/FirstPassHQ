SERIES.label = 'For managers'; SERIES.total = 10;
const SCENES = [
  title(4, 'Absences and<br>past sessions', 'Know who’s away,<br>and fix a register',
    'How to keep on top of absences, and check or correct past sessions.'),
  {
    name: 'New or changed absences',
    html: hdr('Attendance', 'New or changed absences', role('sam')) + body(phone(
      scr(`<div class="sec" style="margin-top:0">Needs you</div>${todo('Review 2 new or changed absences', '', 'data-hl="0+0.5:1" data-tap="1"')}`) +
      scr(`<div class="app-h1" style="font-size:40px">Attendance</div><div class="btn">Take attendance</div>
        <div class="sec">New or changed absences</div>
        <div class="card" data-hl="2:3"><div class="row"><b>Priya Shah</b><span class="chip ok">New</span></div><div class="k">Thu 17 Dec to Sun 20 Dec · Planned holidays</div><div class="mini">Family trip · told by Priya, Mon 7 Dec</div></div>
        <div class="card"><div class="row"><b>Mia Chen</b><span class="chip">Withdrawn</span></div><div class="k">Tue 15 Dec · Personal illness</div><div class="mini">Withdrawn by her parent, Mon 7 Dec</div></div>
        <div class="btn2" data-hl="3:4" data-tap="3+1">Mark as reviewed</div>`, 'data-cap="1+0.6"'), 'Team'), 400),
    captions: [
      'Athletes and parents report absences in advance, so you can plan.',
      'When one comes in or is withdrawn, Today says **Review N new or changed absences**. Tap it.',
      'Each shows **New** or **Withdrawn**, with the days, the reason, any details, and who told the club.',
      'Once you’ve read them, tap **Mark as reviewed**. Just opening the screen doesn’t clear them.',
    ],
  },
  {
    name: 'Away in the next 4 weeks',
    html: hdr('Attendance', 'Plan ahead', role('sam')) + body(phone(
      scr(`<div class="sec" style="margin-top:0">Away in the next 4 weeks</div>
        <div class="card"><b>Priya Shah</b><div class="k">Thu 17 to Sun 20 Dec · Planned holidays</div></div>
        <div class="card"><b>Ella Brooks</b><div class="k">Sun 13 Dec · Planned holidays</div></div>
        <div class="card"><b>Tom Ward</b><div class="k">Tue 29 Dec to Sun 3 Jan · Planned holidays</div></div>`), 'Team'), 400),
    captions: [
      '**Away in the next 4 weeks** lists every absence reported for your team, with the reason and details.',
      'Use it when you plan transport, uniforms and game day.',
    ],
  },
  {
    name: 'Past sessions',
    html: hdr('Attendance', 'Past sessions', role('sam')) + body(phone(
      scr(`<div class="sec" style="margin-top:0">Sessions</div>
        <div class="card" data-hl="0+0.6:1" data-tap="1"><div class="row"><b>Training</b><span>11 of 12</span></div><div class="k">Thu 10 Dec · 17 & Under · Taken by Sam</div></div>
        <div class="card"><div class="row"><b>Round 5 v Rockets</b><span>12 of 12</span></div><div class="k">Sun 6 Dec · 17 & Under · Taken by Casey</div></div>
        <div class="card"><div class="row"><b>Club working bee</b><span>18 there</span></div><div class="k">Sat 5 Dec · Whole club</div></div>`) +
      scr(`${back('Attendance')}<div class="app-h1" style="font-size:38px">Training · 17 & Under</div><div class="app-sub">Thu 10 Dec · Taken by Sam</div>
        <div class="reg"><span>Ella Brooks</span><span class="g">Present</span></div>
        <div class="reg"><span>Priya Shah<div class="away">Away · Planned holidays</div></span><span class="r">Absent</span></div>
        <div class="reg"><span>Jordan Lee<div class="away">Injured, back Sat 20 Dec</div></span><span class="g">Present</span></div>
        <div class="btn2" data-hl="2:3">Change attendance</div>`, 'data-cap="1"'), 'Team'), 400),
    captions: [
      'Past sessions are listed under the absence cards: your team’s, whole-club ones, and any you took yourself.',
      'Open one to see who was there, who took it, and each absence’s reason.',
      'Got one wrong? Tap **Change attendance** to correct it.',
      'Attendance percentages for each athlete stay with the coaches.',
    ],
  },
  end(['Review new or changed absences, then <b>Mark as reviewed</b>', '<b>Away in the next 4 weeks</b> helps you plan', 'Open a past session to check or correct it'], 'Messages and chat groups'),
];
