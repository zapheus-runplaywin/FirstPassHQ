SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const childRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const SCENES = [
  title(4, 'Absences and<br>attendance', 'Tell the coaches early,<br>and see their sessions',
    'How to tell your child’s coaches they’ll be away, and see their attendance.'),
  {
    name: 'One session',
    html: hdr('Absences', 'Can’t make one session?', role('logan')) + body(fam(
      scr(`<div class="mini">Mon 7 Dec</div><div class="me-row" style="margin-top:20px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Logan</div></div><span class="me-chev">›</span></div>
        <div class="card" data-hl="0+0.8:1" data-tap="0+2"><div class="sec" style="margin-top:0">Next up</div><b>Training</b> · Thu 6:00 pm<div class="k">17 & Under · Main courts</div></div>`) +
      scr(`${back('Calendar')}<div class="app-h1" style="font-size:40px">Training</div><div class="app-sub">Thu 10 Dec · 6:00 to 7:30 pm<br>17 & Under</div>
        <div class="card row" data-hl="0+2:1+2.5" data-tap="1+2"><b>Jordan can’t make it</b><span>›</span></div>`, 'data-cap="1"') +
      scr(`<div class="app-h1" style="font-size:38px">Report an absence</div><div class="mini">Tell Jordan’s coaches and managers they’ll be away, or were away. Jordan and their other parents or guardians see it too.</div>
        <div class="lbl">First day away</div>${dfield('Thu 10 Dec 2026')}<div class="lbl">Last day away</div>${dfield('Thu 10 Dec 2026')}
        <div class="lbl">Reason</div><span class="pill">Planned holidays</span><span class="pill on" data-hl="2:3">Personal illness</span><span class="pill">Planned event</span><span class="pill">Other</span>
        <div class="lbl">Details (optional)</div><div class="inp"><span data-type="2+1">Has a cold</span></div>
        <div class="btn" data-tap="3+0.4">Report absence</div>`, 'data-cap="2"'), 'Today'), 400),
    captions: [
      'Tell the coaches early, so they can plan.',
      'For one session, open the session, from Today or the calendar, and tap **Jordan can’t make it**.',
      'The day is filled in. Pick a reason, such as **Personal illness**, and add details if you like.',
      'Send it. Your child and their other parents see what you reported, and so do the coaches and managers.',
    ],
  },
  {
    name: 'Attendance',
    html: hdr('Attendance', 'Their sessions', role('logan')) + body(fam(
      scr(`${back('Jordan Lee')}<div class="app-h1" style="font-size:40px">Attendance</div><div class="btn" data-hl="2:3">Report an absence</div>
        <div class="seg"><div class="on">4 weeks</div><div>3 months</div><div>12 months</div></div>
        <div class="reg"><span>Training · Thu 3 Dec</span><span class="g">Present</span></div>
        <div class="reg" data-hl="1:2"><span>Training · Tue 1 Dec</span><span class="r">Absent, reported</span></div>
        <div class="reg"><span>Round 5 v Rockets · Sun 29 Nov</span><span class="g">Present</span></div>
        <div class="sec">Reported absences</div><div class="reg"><span>Thu 17 to Sun 20 Dec · Planned holidays</span><span class="app-back" style="margin:0" data-hl="3:4">Withdraw</span></div>`)), 400),
    captions: [
      '**Attendance** is first on your child’s page. It shows their sessions and whether they were **Present** or **Absent**.',
      'An absence that matches one you reported shows **Absent, reported**. You only ever see your own child’s marks.',
      'For several days, such as a holiday, tap **Report an absence** and choose the first and last day.',
      'Plans change? Tap **Withdraw** next to it.',
    ],
  },
  end(['Open a session and tap <b>Jordan can’t make it</b>', '<b>Report an absence</b> for longer', 'Attendance is first on their page'], 'Messages'),
];
