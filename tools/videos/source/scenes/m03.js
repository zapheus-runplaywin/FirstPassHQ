SERIES.label = 'For managers'; SERIES.total = 10;
const ath = (n, sub, st, at = '') => `<div class="reg" ${at}><span>${n}${sub ? `<div class="${sub.startsWith('Away') ? 'away' : 'mini'}">${sub}</div>` : ''}</span><span class="pm"><span class="${st === 'p' ? 'on' : ''}">Present</span><span class="off ${st === 'a' ? 'on' : ''}">Absent</span></span></div>`;
const SCENES = [
  title(3, 'Taking<br>attendance', 'Who came to training,<br>in under a minute',
    'How to take attendance for your team, a whole squad, or the whole club.'),
  {
    name: 'Start from the session',
    html: hdr('Attendance', 'Start where you are', role('sam')) + body(phone(
      scr(`<div class="mini">Thu Dec 10</div><div class="me-row" style="margin-top:20px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Sam</div><div class="app-sub">Manager · Manager, 17 & Under</div></div><span class="me-chev">›</span></div>
        <div class="card"><div class="sec" style="margin-top:0">Next up</div><b>Training</b> · Now · 6:00 PM<div class="k">17 & Under · Main courts</div>
          <div class="btn" style="padding:14px;font-size:23px" data-hl="1:2" data-tap="2+0.4">Take attendance</div></div>`, '') +
      scr(`<div class="app-h1" style="font-size:40px">Take attendance</div><div class="lbl">Squad or team</div><span class="pill on">17 & Under · Team</span>
        <div class="lbl">Session</div><div class="inp" data-hl="2+0.6:3">Training</div><div class="mini" style="margin-top:8px">Filled in from the calendar</div>`, 'data-cap="2+1"'), 'Today'), 400),
    captions: [
      'Attendance is quickest straight from the session.',
      'On the day, tap **Take attendance** under **Next up** on Today, or on the session’s page in the calendar.',
      'The team and the session’s name are filled in for you.',
      'You can also start from the **Attendance** tile in the **Team** tab, and choose the group and session yourself.',
    ],
  },
  {
    name: 'Mark the register',
    html: hdr('Attendance', 'Mark the register', role('sam')) + body(phone(
      scr(`<div class="app-h1" style="font-size:38px">Training · 17 & Under</div>
        <div class="card" style="font-size:22px;border-left:6px solid #F1C40F" data-hl="1:2">1 athlete reported they’re away. They’re marked Absent for you.</div>
        ${ath('Ella Brooks', '', 'p')}
        ${ath('Jordan Lee', 'Injured · back Sat 20 Dec', '', 'data-hl="2:3"')}
        ${ath('Priya Shah', 'Away · Planned holidays', 'a', 'data-hl="1:2"')}
        ${ath('Mia Chen', '', '')}
        ${ath('Tom Ward', 'No app', '', 'data-hl="3:4"')}
        <div class="btn2" data-tap="4+0.4" data-hl="4:5">Mark the rest present</div>`) +
      scr(`<div class="app-h1" style="font-size:38px">Training · 17 & Under</div>
        ${ath('Ella Brooks', '', 'p')}${ath('Jordan Lee', 'Injured · back Sat 20 Dec', 'p')}${ath('Priya Shah', 'Away · Planned holidays', 'a')}${ath('Mia Chen', '', 'p')}${ath('Tom Ward', 'No app', 'p')}
        <div class="btn" data-tap="5+0.6">Save attendance</div>`, 'data-cap="4+1"'), 'Team'), 400),
    captions: [
      'Mark each athlete **Present** or **Absent**.',
      'Anyone who reported they’d be away shows **Away** with the reason, and starts marked **Absent**.',
      'Injured athletes show **Injured** and when they’re back. They’re still expected to come and support, so mark them like anyone else.',
      'A child who doesn’t use the app shows **No app**. Mark them too: their parent sees it.',
      'Tap **Mark the rest present** to finish quickly. It leaves the absent ones as they are.',
      'Then tap **Save attendance**. Everyone must be marked to save.',
    ],
  },
  {
    name: 'Good to know',
    html: hdr('Attendance', 'Good to know') + body(stack(
      point('⚠', 'Taken twice?', 'a warning shows if someone took it within 3 hours', '#F1C40F', 0) +
      point('7', 'Up to 7 days later', 'from the session’s page in the calendar', '#2274A5', 1) +
      point('✎', 'Change attendance', 'open a past session to correct it', '#4ADE80', 2) +
      point('🏟', 'Whole squad or whole club', 'for combined sessions and club events', '#F75C03', 3)), 380),
    captions: [
      'If someone already took attendance for your team within 3 hours, you’ll see who, in case it’s a duplicate.',
      'Forgot on the night? You can take it from the session’s page for up to 7 days.',
      'Open a past session under **Sessions** and tap **Change attendance** to correct it.',
      'For a combined session, choose **Whole squad**. For a club event, **Whole club**. You can take these even before you have a team.',
    ],
  },
  end(['Tap <b>Take attendance</b> under Next up', 'Reported absences are marked for you', '<b>Mark the rest present</b>, then <b>Save attendance</b>'], 'Absences and past sessions'),
];
