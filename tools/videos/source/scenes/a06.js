SERIES.label = 'For athletes';
const week = (sel, dots = []) => `<div class="row" style="gap:6px;margin:6px 0 10px">${['M 7', 'T 8', 'W 9', 'T 10', 'F 11', 'S 12', 'S 13'].map((d, i) =>
  `<div style="flex:1;text-align:center;border-radius:14px;padding:10px 0;font-size:21px;${i === sel ? 'background:#F1C40F;color:#000;font-weight:700' : 'background:#1F1F1F'}">${d.replace(' ', '<br>')}<div style="height:10px">${dots.includes(i) ? '•' : ''}</div></div>`).join('')}</div>`;
const SCENES = [
  title(6, 'The<br>calendar', 'Training, games<br>and club events',
    'How to use the calendar to see what’s on.'),
  {
    name: 'List and month',
    html: hdr('Calendar', 'What’s on', role('jordan')) + body(phone(
      scr(`<div class="app-h1">Calendar</div><div class="seg"><div class="on">List</div><div>Month</div><div>Today</div></div>
        <span class="pill on" data-hl="2:3">All</span><span class="pill">Club</span><span class="pill">17 & Under</span>
        ${week(3, [3, 6])}
        <div class="card" style="border-left:8px solid #2274A5"><b>Training</b> · Thu 6:00 PM<div class="k">17 & Under · Main courts</div></div>
        <div class="card" style="border-left:8px solid #F75C03" data-hl="3:4"><b>17 & Under v Comets</b> · Sun 10:00 AM<div class="k">Court 3 · from PlayHQ</div></div>
        <div class="card" style="border-left:8px solid #F1C40F"><b>Club presentation night</b> · Sat 19 Dec<div class="k">Club</div></div>`), 'Calendar'), 400),
    captions: [
      'The **Calendar** tab shows your team’s events, your club’s calendars, and your team’s games.',
      '**List** shows a week at a time. **Month** shows a month grid. **Today** brings you back to today.',
      'The chips filter which calendars show: **All**, **Club**, or your team.',
      'Your games come from PlayHQ, with the venue and court.',
    ],
  },
  {
    name: 'A session’s page',
    html: hdr('Calendar', 'Tap an event', role('jordan')) + body(phone(
      scr(`${back('Calendar')}<div class="app-h1" style="font-size:40px">Training</div><div class="app-sub">Thu 10 Dec · 6:00 to 7:30 PM<br>17 & Under · Added by Casey</div>
        <div class="card row" data-hl="0+0.8:1"><span>📍 Main courts</span><span class="app-back" style="margin:0">Copy</span></div>
        <div class="card row" data-hl="1:2"><span><b>Can’t make it</b></span><span>›</span></div>
        <div class="card row" data-hl="2:3"><span><b>Session plan</b><div class="k" style="font-size:21px">Shared by Casey</div></span><span>›</span></div>`), 'Calendar'), 400),
    captions: [
      'Tap an event to see when and where. Tap the place to open it in maps.',
      '**Can’t make it** reports an absence for that session.',
      'If your coach shared a plan for it, **Session plan** opens it.',
      'A cancelled event stays, crossed out and marked **Cancelled**, so you know it’s off.',
    ],
  },
  end(['<b>List</b>, <b>Month</b> and <b>Today</b>', 'Your games come from PlayHQ', 'Tap an event for its place and what you can do'], 'Messages and chat groups'),
];
