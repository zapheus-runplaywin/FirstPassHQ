SERIES.label = 'For athletes';
const SCENES = [
  title(5, 'Absences and<br>your attendance', 'Tell your coach early,<br>see where you stand',
    'How to tell your coaches you’ll be away, and see your own attendance.'),
  {
    name: 'Can’t make it',
    html: hdr('Absences', 'Can’t make it?', role('jordan')) + flag('If your club has turned on Attendance', 0) + body(phone(
      scr(`<div class="mini">Mon 7 Dec</div><div class="card" style="margin-top:20px" data-hl="0+0.8:1" data-tap="1"><div class="sec" style="margin-top:0">Next up</div><b>Training</b> · Thu 6:00 pm<div class="k">17 & Under · Main courts</div></div>`, '') +
      scr(`${back('Calendar')}<div class="app-h1" style="font-size:40px">Training</div><div class="app-sub">Thu 10 Dec · 6:00 to 7:30 pm<br>17 & Under</div>
        <div class="card row" data-hl="1:2" data-tap="2"><span><b>Can’t make it</b><div class="k" style="font-size:21px">Tell your coaches you’ll be away</div></span><span>›</span></div>`, 'data-cap="1+0.5"') +
      scr(`<div class="app-h1" style="font-size:36px">Report an absence</div>
        <div class="row" style="gap:12px"><div style="flex:1"><div class="lbl">First day away</div>${dfield('Thu 10 Dec')}</div><div style="flex:1"><div class="lbl">Last day away</div>${dfield('Thu 10 Dec')}</div></div>
        <div class="lbl">Reason</div><span class="pill">Planned holidays</span><span class="pill">Personal illness</span><span class="pill">Caring duties</span><span class="pill on" data-hl="2+0.4:3">School or uni exam</span>
        <div class="lbl">Details (optional)</div><div class="inp"><span data-type="2+1.5">Maths exam Friday morning</span></div>
        <div class="btn" data-tap="3+0.4">Report absence</div>`, 'data-cap="2"'), 'Today'), 430),
    captions: [
      'Tell your coaches early, so they can plan.',
      'The quickest way: open the session, from Today or the calendar, and tap **Can’t make it**.',
      'The day is chosen for you. Pick a reason from your club’s list, and add details if you like.',
      'Tap **Report absence**. Your coaches and managers see it when they take attendance.',
    ],
  },
  {
    name: 'Longer absences',
    html: hdr('Absences', 'Away for longer?', role('jordan')) + body(stack(
      point('📆', 'Report an absence', 'in My attendance: up to 3 months at a time', '#2274A5', 0) +
      point('↩', 'Withdraw', 'if your plans change', '#4ADE80', 1) +
      point('🩹', 'Injured?', 'that’s not an absence: report it under Injuries', '#F28B82', 2) +
      point('🔒', 'Leave medical details out', 'of the absence’s details', '#CBD5E1', 3)), 380),
    captions: [
      'Away for longer, like a holiday? Tap **Report an absence** in **My attendance**. Up to 12 months ahead, 3 months at a time.',
      'Plans changed? Tap **Withdraw** on the absence.',
      'An injury isn’t an absence. Report it under **Injuries**, and still come along to support the team.',
      'Keep medical details out of the details box.',
    ],
  },
  {
    name: 'My attendance',
    html: hdr('Attendance', 'Where you stand', role('jordan')) + body(phone(
      scr(`<div class="app-h1" style="font-size:38px">My attendance</div><div class="card" data-hl="0+0.5:1"><b style="font-size:30px">At 11 of 12 sessions in 4 weeks</b></div>
        <div class="seg"><div class="on">4 weeks</div><div>3 months</div><div>12 months</div></div>
        <div class="reg"><span>Training · Thu 3 Dec</span><span class="g">Present</span></div>
        <div class="reg"><span>Round 5 v Rockets · Sun 6 Dec</span><span class="g">Present</span></div>
        <div class="reg"><span>Training · Tue 1 Dec</span><span class="r">Absent</span></div>
        <div class="btn2">Report an absence</div>`), 'Team'), 400),
    captions: [
      '**My attendance**, in the **Team** tab, shows every session your coaches marked, and whether you were there.',
      'You see only your own marks. If you’re under 18, your parents see them too.',
    ],
  },
  end(['Open a session and tap <b>Can’t make it</b>', '<b>Report an absence</b> for longer', '<b>My attendance</b> shows where you stand'], 'The calendar'),
];
