SERIES.label = 'For managers'; SERIES.total = 10;
const SCENES = [
  title(2, 'Adding team<br>events', 'Your team’s calendar,<br>and suggesting club events',
    'How to put your team’s events on the calendar, and suggest one for the club’s.'),
  {
    name: 'Add an event',
    html: hdr('Calendar', 'Add an event', role('sam')) + flag('If your club has turned on Squad and team events', 0) + body(phone(
      scr(`${ctop()}<div class="card"><b>Training</b> · Tue 6:00 pm<div class="k">17 & Under · Main courts</div></div>
        <div class="card"><b>Round 6 v Comets</b> · Sun 10:00 am<div class="k">17 & Under · Court 3</div></div>
        <div class="fab" data-tap="1+1">＋ Add an event</div>`, '') +
      scr(`<div class="app-h1" style="font-size:40px">Add an event</div><div class="lbl">For</div><span class="pill on">17 & Under · Team</span>
        <div class="lbl">What</div><span class="pill on" data-hl="2:2+2">Training</span><span class="pill">Game</span><span class="pill">Meeting</span><span class="pill">Social</span><span class="pill">Other</span>
        <div class="lbl">Name</div><div class="inp">Training</div>
        <div class="mini" style="margin-top:14px" data-cap="3" data-hl="3:4">Filled in from this team’s last training. Change anything that’s different.</div>
        <div class="lbl">Day</div>${dfield('Thu 10 Dec 2026')}`, 'data-cap="1+1.6"'), 'Calendar'), 430),
    captions: [
      'Your team’s events sit in the calendar beside the club’s, in your team’s own colour.',
      'In the **Calendar** tab, tap **Add an event**. Pick which team it’s **For** if you have more than one.',
      'Choose **What** it is: Training, Game, Meeting, Social or Other. Rename it if you like.',
      'The form fills in the time, length and place from your team’s last event of that kind. Most weeks you just check it.',
    ],
  },
  {
    name: 'Day, time and place',
    html: hdr('Calendar', 'When and where', role('sam')) + body(phone(
      scr(`<div class="lbl">Day</div>${dfield('Thu 10 Dec 2026', 'data-tap="0+0.4"')}<div data-cap="0+0.8">${month(10, [8, 13])}</div>`) +
      scr(`<div class="lbl">Day</div>${dfield('Thu 10 Dec 2026')}
        
        <div class="row" style="gap:12px;margin-top:10px"><div style="flex:1"><div class="lbl">Starts</div><div class="inp" data-hl="1:1+2">6:00 pm</div></div><div style="flex:1"><div class="lbl">Finishes</div><div class="inp">7:30 pm</div></div></div>
        <span class="pill">1 hour</span><span class="pill on" data-hl="1+2:2">1½ hours</span><span class="pill">2 hours</span>
        <div class="lbl">Where</div><div class="inp">Main courts</div><span class="pill" data-hl="2:3">Main courts</span><span class="pill">Gym</span>
        <div class="lbl">Repeats</div><span class="pill">Just this once</span><span class="pill" data-on="3+0.5">Every week</span>
        <div class="row" data-cap="3+0.8" style="font-size:23px"><span>For <b>8</b> weeks</span></div><div class="mini">The last one is on Thu 28 Jan 2027.</div>
        ${crow('Who sees it, and a note', 'style="margin-top:12px" data-hl="4:5"', '⌄')}
        ${foot('<div class="btn" data-tap="5+0.5">Add 8 events</div>')}`, 'data-cap="1"'), 'Calendar'), 400),
    captions: [
      'Tap **Day** and pick it from the month. A dot shows your team already has something on.',
      'Tap **Starts** and use your phone’s time picker. Then tap a length, such as **1½ hours**.',
      'Type **Where**, or tap a place your team has used before.',
      'For weekly training, choose **Every week** and how many weeks. Up to 52.',
      '**Who sees it, and a note** can keep an event to coaches and managers only, or add what to bring.',
      'Then tap **Add 8 events** (one event says **Add to the calendar**). Your team sees it next time their calendar loads.',
    ],
  },
  {
    name: 'Change or cancel',
    html: hdr('Calendar', 'Change or call it off', role('sam')) + body(phone(
      scr(`${back('Calendar')}<div class="app-h1" style="font-size:40px">Training</div><div class="app-sub">Thu 10 Dec · 6:00 to 7:30 pm · Main courts<br>17 & Under · Added by Sam</div>
        <div class="btn2" data-hl="1:2">Change</div><div class="btn2" data-hl="2:3" data-tap="3+0.3">Cancel event</div><div style="color:var(--app-accent);font-size:23px;margin-top:14px" data-hl="4:5">Added by mistake? Remove it</div>`) +
      scr(`<div style="padding-top:220px"><div class="card" style="font-size:24px"><b style="font-size:28px">Cancel a repeating event?</b><div style="margin:10px 0;font-size:22px">It stays on the calendar, marked cancelled, so everyone can see it’s off. You can put it back on later.</div><div class="k" style="margin-bottom:10px;font-size:21px">Weeks that have already happened stay as they were.</div>
        <div class="btn2" data-hl="3+1:3+3">This event</div><div class="btn2">This and following events</div><div class="btn2">All events</div></div></div>`, 'data-cap="3+0.8"') +
      scr(`${back('Calendar')}<div class="app-h1" style="font-size:40px;text-decoration:line-through;color:var(--app-muted)">Training</div><span class="chip">Cancelled by Sam</span>
        <div class="app-sub" style="margin-top:12px">Thu 10 Dec · 6:00 to 7:30 pm</div><div class="btn2">Put it back on</div>`, 'data-cap="3+3.5"') +
      scr(`${back('Calendar')}<div class="app-h1" style="font-size:40px">Training</div><div class="app-sub">Thu 10 Dec · 6:00 to 7:30 pm · Main courts<br>17 & Under · Added by Sam</div>
        <div class="btn2">Change</div><div class="btn2">Cancel event</div><div style="color:var(--app-accent);font-size:23px;margin-top:14px" data-hl="4:5">Added by mistake? Remove it</div>`, 'data-cap="4"'), 'Calendar'), 400),
    captions: [
      'To change an event, open it from the calendar.',
      '**Change** opens the same form.',
      '**Cancel event** keeps it on the calendar, crossed out and marked **Cancelled**, so everyone can see it’s off.',
      'For a weekly event, you choose **This event**, **This and following events**, or **All events**. Weeks already past never change.',
      '**Remove it** is only for an event added by mistake that hasn’t started.',
    ],
  },
  {
    name: 'Who is told',
    html: hdr('Calendar', 'Who gets told') + body(stack(
      point('🔔', 'Cancelled, moved or removed', 'one notification, 15 minutes after your last change', 'var(--app-accent)', 0) +
      point('↺', 'Fixed a slip straight away?', 'cancelled and put back on within 15 minutes sends nothing', '#4ADE80', 1) +
      point('✎', 'New name or note', 'sends nothing', '#CBD5E1', 2) +
      point('⇄', 'Copy or move', 'to another of your teams or a club calendar that takes suggestions', '#2274A5', 3)), 380),
    captions: [
      'When you cancel, move or remove an upcoming event, the people who see it get **one notification**, 15 minutes after your last change.',
      'Fix a slip straight away and nobody is told.',
      'A new name or note sends nothing.',
      '**Copy or move** puts an event on another of your teams. For a club calendar, it goes as a suggestion for an admin.',
    ],
  },
  {
    name: 'Suggest a club event',
    html: hdr('Calendar', 'Suggest a club event', role('sam')) + flag('Where an admin lets the club calendar take suggestions', 0) + body(phone(
      scr(`<div class="app-h1" style="font-size:38px">Suggest an event</div><div class="lbl">For</div><span class="pill">17 & Under · Team</span><span class="pill on" data-hl="1:2">Club calendar</span>
        <div class="card" style="font-size:22px;border-left:6px solid var(--app-amber)" data-cap="1+0.6">An admin checks it before it goes on the calendar.</div>
        <div class="lbl">Name</div><div class="inp"><span data-type="2+0.3">Quiz night</span></div><div class="lbl">Day</div><div class="inp">Fri 18 Dec · 7:00 pm</div><div class="lbl">Where</div><div class="inp">Clubrooms</div>
        <div class="btn" data-tap="2+2">Send to an admin</div>`) +
      scr(`${back('Calendar')}<div class="app-h1" style="font-size:40px;color:var(--app-muted)">Quiz night</div><span class="chip">Suggested</span>
        <div class="card" style="margin-top:14px" data-hl="3:4">Suggested by you. Waiting for an admin</div><div class="btn2">Change</div><div class="btn2">Take it back</div>`, 'data-cap="3"'), 'Calendar'), 430),
    captions: [
      'Got an idea for the whole club, like a quiz night? You can suggest it for a club calendar, where an admin allows it.',
      'Tap **Add an event**, and under **For** choose the club calendar. The heading changes to **Suggest an event**.',
      'Fill it in as usual, and tap **Send to an admin**.',
      'Until an admin answers, only you and admins see it, marked **Suggested**. You can **Change** it or **Take it back**.',
      'If it’s added, everyone sees it. If not, Today tells you, with the admin’s reason.',
    ],
  },
  end(['<b>Add an event</b> fills in from last week', '<b>Every week</b> repeats it', 'Change or cancel one week or the whole series', '<b>Suggest an event</b> for the club calendar'], 'Taking attendance'),
];
