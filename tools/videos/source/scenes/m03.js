SERIES.label = 'For managers'; SERIES.total = 10;
const SCENES = [
  title(3, 'Taking<br>attendance', 'Who came to training,<br>in under a minute',
    'How to take attendance for your team, a whole squad, or the whole club.'),
  {
    name: 'Start from the session',
    html: hdr('Attendance', 'Start where you are', role('sam')) + body(phone(
      scr(`<div class="mini">Thu 10 Dec</div><div class="me-row" style="margin-top:20px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Sam</div><div class="app-sub">Manager · Manager, 17 & Under</div></div><span class="me-chev">›</span></div>
        <div class="card"><div class="sec" style="margin-top:0">Next up</div><b>Training</b> · Now · 6:00 pm<div class="k">17 & Under · Main courts</div>
          <div class="btn" style="padding:14px;font-size:23px" data-hl="1:2" data-tap="2+0.4">Take attendance</div></div>`, '') +
      scr(`<div class="app-h1" style="font-size:40px">Take attendance</div>
        <div class="card row" data-hl="2+0.6:3"><span><b>Training</b><div class="k" style="font-size:21px">17 & Under, today 6:00 pm</div></span><b class="y">Change</b></div>
        <div class="row" style="margin-top:16px"><b style="font-size:30px">0 of 5 present</b><span class="mini">4 to mark</span></div>
        ${ath('Ella Brooks', '', '')}${ath('Jordan Lee', 'Injured, back Sat 19 Dec 2026', '')}${ath('Priya Shah', 'Away: Planned holidays', 'a')}
        ${foot('<div class="btn2">Mark rest present</div><div class="btn">Save</div>')}`, 'data-cap="2+1"'), 'Today'), 400),
    captions: [
      'Attendance is quickest straight from the session.',
      'On the day, tap **Take attendance** under **Next up** on Today, or on the session’s page in the calendar.',
      'The team and the session are filled in for you. **Change** is there if they’re not right.',
      'You can also start from the **Attendance** tile in the **Team** tab, and choose the group and session yourself.',
    ],
  },
  {
    name: 'Mark the register',
    html: hdr('Attendance', 'Mark the register', role('sam')) + body(phone(
      scr(`<div class="mini" data-hl="1:2" style="border-radius:14px">1 athlete reported away is marked Absent for you. Tap the tick for anyone who came after all.</div>
        <div class="row" style="margin-top:12px"><b style="font-size:30px">1 of 5 present</b><span class="mini">3 to mark</span></div>
        ${ath('Ella Brooks', '', 'p', 'data-hl="0+0.5:1"')}
        ${ath('Jordan Lee', 'Injured, back Sat 19 Dec 2026', '', 'data-hl="2:3"')}
        ${ath('Priya Shah', 'Away: Planned holidays', 'a', 'data-hl="1:2"')}
        ${ath('Mia Chen', '', '')}
        ${ath('Tom Ward', 'No app', '', 'data-hl="3:4"')}
        ${foot('<div class="btn2" data-tap="4+0.4" data-hl="4:5">Mark rest present</div><div class="btn">Save</div>')}`) +
      scr(`<div class="row" style="margin-top:0"><b style="font-size:30px">4 of 5 present</b></div>
        ${ath('Ella Brooks', '', 'p')}${ath('Jordan Lee', 'Injured, back Sat 19 Dec 2026', 'p')}${ath('Priya Shah', 'Away: Planned holidays', 'a')}${ath('Mia Chen', '', 'p')}${ath('Tom Ward', 'No app', 'p')}
        ${foot('<div class="btn" data-tap="5+0.6">Save</div>')}`, 'data-cap="4+1"'), 'Team'), 400),
    captions: [
      'Tap the **tick** for each athlete who’s here, and the **cross** for anyone who isn’t.',
      'Anyone who reported they’d be away shows **Away** with the reason, and starts marked **Absent**. Tap the tick if they came after all.',
      'Injured athletes show **Injured** and when they’re back. They’re still expected to come and support, so mark them like anyone else.',
      'A child who doesn’t use the app shows **No app**. Mark them too: their parent sees it.',
      '**Mark rest present** is always at the bottom, to finish quickly. It leaves the absent ones as they are.',
      'Then tap **Save**, beside it. Everyone must be marked to save.',
    ],
  },
  {
    name: 'Good to know',
    html: hdr('Attendance', 'Good to know') + body(stack(
      point('⚠', 'Taken twice?', 'a warning shows if someone took it within 3 hours', 'var(--app-accent)', 0) +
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
  end(['Tap <b>Take attendance</b> under Next up', 'Reported absences are marked for you', '<b>Mark rest present</b>, then <b>Save</b>'], 'Absences and past sessions'),
];
