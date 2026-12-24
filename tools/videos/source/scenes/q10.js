SERIES.label = 'For the committee'; SERIES.total = 10;
PEOPLE.morgan = { n: 'Morgan', r: 'Committee · Secretary', c: '#FFFFFF' };
const com = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const SCENES = [
  title(10, 'Committee<br>calendar', 'Meetings, and<br>suggesting events',
    'The committee’s own calendar, and suggesting an event for a club calendar.'),
  {
    name: 'Committee calendar',
    html: hdr('Calendar', 'The committee’s calendar', role('morgan')) + flag('If your club uses the Calendar', 0) + body(com(
      scr(`<div class="app-h1" style="font-size:38px">Calendar</div>
        <div class="row" style="justify-content:flex-start;gap:8px;flex-wrap:wrap"><span class="pill on">Club</span><span class="pill on" data-hl="0+0.6:1" style="background:#A78BFA">Committee</span><span class="pill">17 & Under</span></div>
        <div class="card" style="border-left:6px solid #A78BFA" data-hl="0+0.6:1"><b>Committee meeting</b><div class="k" style="font-size:21px">Tue, Dec 8 · 7:00 PM · Clubrooms</div></div>
        <div class="card" style="border-left:6px solid #F75C03"><b>Club fitness night</b><div class="k" style="font-size:21px">Thu, Dec 10 · 6:00 PM</div></div>
        <div class="btn2" data-hl="2:3" data-tap="2+1">Suggest an event</div>`, ''), 'Calendar'), 400),
    captions: [
      'A calendar an admin shares with the **Committee** shows only for committee members and admins, in its own colour, with its own filter.',
      'A paused committee member doesn’t see it.',
      'Where an admin lets a club calendar take suggestions, tap **Suggest an event**.',
    ],
  },
  {
    name: 'Suggest',
    html: hdr('Calendar', 'Suggest an event', role('morgan')) + body(com(
      scr(`${back('Calendar')}<div class="app-h1" style="font-size:36px">Suggest an event</div>
        <div class="lbl">For</div><span class="pill on">Club</span><span class="pill">Committee</span>
        <div class="lbl">What</div><span class="pill">Training</span><span class="pill">Meeting</span><span class="pill on">Social</span><span class="pill">Other</span>
        <div class="lbl">Name</div><div class="inp"><span data-type="0+0.5">Christmas sausage sizzle</span></div>
        <div class="lbl">When</div><div class="inp">Sat, Dec 19 · 11:00 AM</div>
        <div class="mini" style="margin-top:8px">An admin checks it before it goes on the calendar. Until then only you and admins see it.</div>
        <div class="btn" data-tap="1">Send to an admin</div>`), 'Calendar'), 400),
    captions: [
      'Choose which calendar it’s for, what kind of event, its name and when.',
      'Tap **Send to an admin**. Only you and the admins see it until an admin adds it.',
    ],
  },
  end(['A committee calendar just for you', 'Suggest events for a club calendar', 'Admins add suggestions'], ''),
];
