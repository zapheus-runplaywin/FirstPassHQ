const score = (l, v) => `<span style="display:inline-block;margin:4px 8px 0 0;font-size:20px;padding:4px 12px;border-radius:999px;background:${v <= 2 ? '#7F1D1D' : '#14532D'}">${l} ${v}</span>`;
const spark = (pts, col = '#F1C40F') => `<svg viewBox="0 0 300 100" style="width:100%;height:110px"><line x1="0" y1="${100 - 2 * 20}" x2="300" y2="${100 - 2 * 20}" stroke="#F28B82" stroke-width="2" stroke-dasharray="6 6"/><polyline fill="none" stroke="${col}" stroke-width="4" points="${pts.map((v, i) => `${i * 300 / (pts.length - 1)},${100 - v * 20}`).join(' ')}"/></svg>`;
const SCENES = [
  title(6, 'Athletes’<br>check-ins', 'How your athletes<br>are feeling today',
    'How to read your athletes’ daily check-ins, and spot who needs a chat.'),
  {
    name: 'Who to check in with',
    html: hdr('Check-ins', 'Who needs a chat?', role('casey')) + flag('If your club has turned on Daily check-ins', 0) + body(phone(
      scr(`${teamTop({ c: 'data-hl="1:2" data-tap="2"' })}`) +
      scr(`<div class="app-h1" style="font-size:40px">Check-ins</div><div class="seg"><div class="on">Day by day</div><div>Trends</div></div>
        <div class="sec">Check in with</div>
        <div class="card" data-hl="2+0.5:3"><b>Mia Chen</b><div>${score('Sleep', 2)}${score('Soreness', 4)}${score('Stress', 2)}${score('Mood', 3)}</div><div class="mini" style="margin-top:8px">“Exams this week, not sleeping much”</div></div>
        <div class="sec">Feeling good</div><div class="card"><b>Ella Brooks</b><div>${score('Sleep', 4)}${score('Soreness', 4)}${score('Stress', 5)}${score('Mood', 5)}</div></div>
        <div class="sec" data-hl="3:4">Not checked in</div><div class="card">Tom Ward · Priya Shah</div>`, 'data-cap="2+0.4"'), 'Team'), 430),
    captions: [
      'Athletes do a quick daily check-in: sleep, soreness, stress and mood.',
      'The **Check-ins** tile shows how many checked in today, and how many are flagged. Today says **Check in with N athletes**.',
      '**Day by day** puts the athletes to check in with first, with what scored low and any note they added.',
      'Then those feeling good, then who hasn’t checked in.',
      'Under 18s show only once a parent has given consent for check-ins.',
    ],
  },
  {
    name: 'One athlete',
    html: hdr('Check-ins', 'One athlete’s last 4 weeks', role('casey')) + body(phone(
      scr(`${back('Check-ins')}<div class="app-h1" style="font-size:40px">Mia Chen</div><div class="app-sub">Last 4 weeks</div>
        <div class="card"><b>Sleep</b>${spark([4, 4, 3, 4, 3, 3, 2, 2])}</div>
        <div class="card" data-hl="1:2"><b>Training sessions</b><div class="reg"><span>Gym · 45 min</span><span class="k">Effort 6</span></div><div class="reg"><span>Run · 30 min</span><span class="k">Effort 7</span></div><div class="mini" style="margin-top:8px">This week’s load: 480 · about the same as before</div></div>`), 'Team'), 400),
    captions: [
      'Tap any athlete, even one who hasn’t checked in, to see their last four weeks.',
      'It includes the training sessions they logged, with minutes and effort, and how this week’s load compares.',
      'Only the athlete’s coaches and parents see their sessions. There’s no team total.',
    ],
  },
  {
    name: 'Trends',
    html: hdr('Check-ins', 'The team’s trends', role('casey')) + body(phone(
      scr(`<div class="app-h1" style="font-size:40px">Check-ins</div><div class="seg"><div>Day by day</div><div class="on">Trends</div></div>
        <div class="seg"><div class="on">2 weeks</div><div>4 weeks</div><div>3 months</div></div>
        ${[['Sleep', [3.6, 3.8, 3.5, 3.4, 3.7, 3.9, 3.6]], ['Soreness', [3.2, 3.0, 3.1, 3.4, 3.6, 3.3, 3.5]], ['Mood', [4.0, 4.1, 3.9, 4.2, 4.0, 4.1, 4.3]]].map(([l, p]) => `<div class="card" style="padding:12px 20px"><b>${l}</b>${spark(p, '#60A5FA')}</div>`).join('')}`), 'Team'), 400),
    captions: [
      '**Trends** graphs the team’s average sleep, soreness, stress and mood, over 2 weeks, 4 weeks or 3 months.',
      'The red line is 2, the score that flags an athlete.',
      'A day shows only once at least 3 athletes have checked in, so no one athlete’s answers can be picked out.',
    ],
  },
  end(['The <b>Check-ins</b> tile shows who’s flagged', '<b>Day by day</b> puts who needs a chat first', '<b>Trends</b> shows how the team is tracking'], 'Training load'),
];
