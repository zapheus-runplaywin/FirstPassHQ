SERIES.label = 'For athletes';
const SCENES = [
  title(4, 'Logging<br>training', 'Minutes and effort,<br>for every session',
    'How to log your training sessions, and what your weekly load tells you.'),
  {
    name: 'Log a session',
    html: hdr('Training sessions', 'Log a session', role('jordan')) + flag('If your club has turned on Daily check-ins', 0) + body(phone(
      scr(`${back('Daily check-in')}<div class="app-h1" style="font-size:36px">Log a session</div>
        <div class="lbl">Day</div><span class="pill on">Today</span><span class="pill">Yesterday</span>
        <div class="lbl">What</div><span class="pill">Training</span><span class="pill">Game</span><span class="pill on" data-hl="1:2">Gym</span><span class="pill">Other</span>
        <div class="lbl">Minutes</div><div class="inp" data-hl="2:2+2">60</div>
        <div class="lbl">How hard did it feel?</div><div class="row" style="gap:4px" data-hl="2+2:3">${Array.from({ length: 10 }, (_, i) => `<span style="flex:1;text-align:center;border-radius:10px;padding:10px 0;font-weight:700;${i === 5 ? 'background:var(--app-accent);color:#000' : 'background:var(--app-line)'}">${i + 1}</span>`).join('')}</div>
        <div class="mini" style="margin-top:6px">1 very easy · 10 maximal</div>
        <div class="btn" data-tap="3+0.4">Save session</div>`), 'Me'), 430),
    captions: [
      'Under your check-in, **Training sessions** keeps a log of every training, game or gym session.',
      'Tap **Log a session**, pick the day, and what it was: Training, Game, Gym or Other.',
      'Add the minutes, and **How hard did it feel?** from 1, very easy, to 10, maximal.',
      'Tap **Save session**. Rate it about 30 minutes after it ends.',
    ],
  },
  {
    name: 'Your load',
    html: hdr('Training sessions', 'Your week', role('jordan')) + body(phone(
      scr(`<div class="card" data-hl="0+1:1"><b>Last 7 days</b><div class="row" style="margin-top:10px"><span>4 sessions</span><span>270 min</span><span>Load 1,560</span></div>
        <div class="mini" style="margin-top:8px">Average effort 5.8 · Up 40% on the 3 weeks before</div></div>
        <div class="reg"><span>Gym · 60 min</span><span class="k">Effort 6</span></div>
        <div class="reg"><span>Training · 90 min</span><span class="k">Effort 7</span></div>
        <div class="reg"><span>Other · School netball · 60 min</span><span class="k">Effort 5</span></div>
        <div class="card" style="margin-top:16px;border-left:6px solid var(--app-amber);font-size:22px" data-cap="2">Your training this week is well up on the last few weeks. Your coach may check in about how you’re going.</div>`), 'Me'), 400),
    captions: [
      'Minutes times effort is the session’s **load**: an hour at 6 is 360. The card shows your week, and how it compares.',
      'Log school and other sport too, under **Other**, so your week adds up.',
      'If your week jumps, a card says so, and your coach may check in. It’s not a warning, just a chance to talk.',
      'Only your coaches and your parents see your sessions. Never teammates.',
    ],
  },
  end(['<b>Log a session</b>: minutes and effort', 'Log all your sport, not just club training', 'A big week means a chat, not a warning'], 'Absences and your attendance'),
];
