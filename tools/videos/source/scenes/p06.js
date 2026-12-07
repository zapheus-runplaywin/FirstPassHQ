SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const childRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const SCENES = [
  title(6, 'The<br>calendar', 'Your child’s training,<br>games and club events',
    'How to use the calendar to see what’s on for your child.'),
  {
    name: 'Calendar',
    html: hdr('Calendar', 'What’s on', role('logan')) + body(fam(
      scr(`<div class="app-h1">Calendar</div><div class="seg"><div class="on">List</div><div>Month</div><div>Today</div></div>
        <div data-hl="1:2" style="border-radius:20px"><span class="pill on">All</span><span class="pill">Club</span><span class="pill">17 & Under</span></div>
        <div class="card" data-hl="2:3"><b>Training</b> · Thu 6:00 PM<div class="k">17 & Under · Main courts</div></div>
        <div class="card"><b>Round 6 v Comets</b> · Sun 10:00 AM<div class="k">17 & Under · Court 3 · PlayHQ</div></div>
        <div class="card"><b>Presentation night</b> · Sat 19 Dec<div class="k">Club</div></div>`), 'Calendar'), 400),
    captions: [
      'The **Calendar** tab shows your child’s squads and teams, their games, and the club’s calendars.',
      'The chips filter which calendars show. **List** shows a week, **Month** a month, **Today** brings you back.',
      'Games come from PlayHQ, with the venue and court.',
      'You follow your child into and out of squads and teams by yourself. Nothing to set up.',
    ],
  },
  {
    name: 'A session',
    html: hdr('Calendar', 'A session’s page', role('logan')) + body(fam(
      scr(`${back('Calendar')}<div class="app-h1" style="font-size:40px">Training</div><div class="app-sub">Thu 10 Dec · 6:00 to 7:30 PM<br><span class="y" data-hl="0+0.5:1">Main courts</span> · 17 & Under</div>
        <div class="btn2" data-hl="1:2">Jordan can’t make it</div><div class="btn2" data-hl="2:3">Session plan</div>`), 'Calendar'), 400),
    captions: [
      'Tap an event for when and where. Tap the place to open it in maps.',
      '**Jordan can’t make it** reports an absence for that session.',
      'If the coach shared a plan, **Session plan** opens it.',
      'A cancelled event stays, crossed out and marked **Cancelled**. If it’s cancelled or moved, you get one notification.',
    ],
  },
  end(['Your child’s squads, teams and games', 'Filter with the chips', 'Report an absence from a session’s page'], 'Check-ins and training load'),
];
