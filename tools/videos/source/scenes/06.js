const score = (l, v, w) => `<div class="row" style="justify-content:flex-start;gap:14px;font-size:21px;margin-top:4px"><span class="mini" style="width:90px">${l}</span>${[1, 2, 3, 4, 5].map((n) => `<i style="width:22px;height:9px;border-radius:5px;${n <= v ? 'background:#fff' : 'border:2px solid var(--app-edge)'}"></i>`).join('')}<span style="${v <= 2 ? 'font-weight:700' : 'color:var(--app-muted)'}">${w}</span></div>`;
const spark = (pts, col = 'var(--app-accent)') => `<svg viewBox="0 0 300 100" style="width:100%;height:110px"><line x1="0" y1="${100 - 2 * 20}" x2="300" y2="${100 - 2 * 20}" stroke="#F28B82" stroke-width="2" stroke-dasharray="6 6"/><polyline fill="none" stroke="${col}" stroke-width="4" points="${pts.map((v, i) => `${i * 300 / (pts.length - 1)},${100 - v * 20}`).join(' ')}"/></svg>`;
const SCENES = [
  title(6, 'Athletes’<br>check-ins', 'How your athletes<br>are feeling today',
    'How to read your athletes’ daily check-ins, and spot who needs a chat.'),
  {
    name: 'Who to check in with',
    html: hdr('Check-ins', 'Who needs a chat?', role('casey')) + flag('If your club has turned on Daily check-ins', 0) + body(phone(
      scr(`${teamTop({ c: 'data-hl="1:2" data-tap="2"' })}`) +
      scr(`<div class="app-h1" style="font-size:40px">Check-ins</div><div class="seg"><div class="on">Day by day</div><div>Trends</div></div>
        <b style="display:block;font-size:30px;margin:12px 0">ⓘ Talk to 1 athlete</b>
        <div class="card" data-hl="2+0.5:3"><b>Mia Chen</b><div style="font-size:22px;font-weight:700">ⓘ Slept poorly, stressed</div><div style="font-size:22px">“Exams this week, not sleeping much”</div>${score('Sleep', 2, 'Poorly')}${score('Body', 4, 'Fine')}${score('Stress', 2, 'Stressed')}${score('Mood', 3, 'OK')}</div>
        <div data-hl="3:4" style="border-radius:20px"><b style="display:block;font-size:28px;margin:12px 0">Feeling good</b><div class="card"><b>Ella Brooks</b><div class="k">Slept well, body fine, relaxed, great mood</div></div>
        <b style="display:block;font-size:28px;margin:12px 0">Not checked in</b><div class="card">Tom Ward · Priya Shah</div></div>`, 'data-cap="2+0.4"'), 'Team'), 430),
    captions: [
      'Athletes do a quick daily check-in: sleep, soreness, stress and mood.',
      'The **Check-ins** tile shows how many checked in today, and how many are flagged. Today says **Check in with N athletes**.',
      '**Day by day** puts the athletes to talk to first, with what was low, in the words they picked, and any note they added.',
      'Then those feeling good, then who hasn’t checked in.',
      'Under 18s show only once a parent has given consent for check-ins.',
    ],
  },
  {
    name: 'One athlete',
    html: hdr('Check-ins', 'One athlete’s last 4 weeks', role('casey')) + body(phone(
      scr(`${back('Check-ins')}<div class="app-h1" style="font-size:40px">Mia Chen</div><div class="app-sub">Last 4 weeks</div>
        <div class="card" style="padding:8px 20px" data-hl="0+0.8:1"><div class="reg" style="display:block"><b>Mon 7 Dec</b><div style="font-weight:700;font-size:21px">ⓘ Slept poorly, stressed</div><div class="k">Slept poorly, body fine, stressed, OK mood</div></div><div class="reg" style="border:0;display:block"><b>Sun 6 Dec</b><div class="k">Slept OK, a little sore, normal stress, good mood</div></div></div>
        <div class="card" data-hl="1:2"><b>Training sessions</b><div class="reg"><span>Gym · 45 min</span><span class="k">Effort 6</span></div><div class="reg"><span>Run · 30 min</span><span class="k">Effort 7</span></div><div class="mini" style="margin-top:8px">This week’s load: 480 · about the same as before</div></div>`), 'Team'), 400),
    captions: [
      'Tap any athlete, even one who hasn’t checked in, to see their last four weeks, in the words they picked.',
      'It includes the training sessions they logged, with minutes and effort, and how this week’s load compares.',
      'Only the athlete’s coaches and parents see their sessions. There’s no team total.',
    ],
  },
  {
    name: 'Trends',
    html: hdr('Check-ins', 'The team’s trends', role('casey')) + body(phone(
      scr(`<div class="app-h1" style="font-size:40px">Check-ins</div><div class="seg"><div>Day by day</div><div class="on">Trends</div></div>
        <div class="seg"><div class="on">2 weeks</div><div>4 weeks</div><div>3 months</div></div>
        ${[['Sleep', [3.6, 3.8, 3.5, 3.4, 3.7, 3.9, 3.6]], ['Body', [3.2, 3.0, 3.1, 3.4, 3.6, 3.3, 3.5]], ['Mood', [4.0, 4.1, 3.9, 4.2, 4.0, 4.1, 4.3]]].map(([l, p]) => `<div class="card" style="padding:12px 20px"><b>${l}</b>${spark(p, '#60A5FA')}</div>`).join('')}`), 'Team'), 400),
    captions: [
      '**Trends** graphs the team’s average sleep, soreness, stress and mood, over 2 weeks, 4 weeks or 3 months.',
      'Each answer counts from 1 to 5, and 5 is best. The red line is 2: an answer at or below it flags an athlete.',
      'A day shows only once at least 3 athletes have checked in, so no one athlete’s answers can be picked out.',
    ],
  },
  end(['The <b>Check-ins</b> tile shows who’s flagged', '<b>Day by day</b> puts who needs a chat first', '<b>Trends</b> shows how the team is tracking'], 'Training load'),
];
