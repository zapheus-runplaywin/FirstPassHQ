const tick = (t, on, at = '') => `<div class="row tk ${on ? 'on' : ''}" style="justify-content:flex-start;gap:14px;font-size:23px;padding:8px 0" ${at}><span class="box">✓</span><span>${t}</span></div>`;
const SCENES = [
  title(5, 'Session<br>plans', 'A record of what<br>you coached',
    'How to keep a plan for each session, and share it with your coaches, athletes and parents.'),
  {
    name: 'Start a plan',
    html: hdr('Session plans', 'Start from the session', role('casey')) + flag('If your club has turned it on', 0) + body(phone(
      scr(`${back('Calendar')}<div class="app-h1" style="font-size:40px">Training</div><div class="app-sub">Thu 10 Dec · 6:00 to 7:30 PM · Main courts<br>17 & Under</div>
        <div class="card row"><span><b>Take attendance</b></span><span>›</span></div>
        <div class="card row" data-hl="1:2" data-tap="1+1.4"><span><b>Add a session plan</b></span><span>›</span></div>
        <div class="card row"><span><b>Check-ins</b><div class="k" style="font-size:21px">10 of 12 checked in · 1 flagged</div></span><span>›</span></div>`) +
      scr(`<div class="app-h1" style="font-size:40px">Add a session plan</div>
        <div class="card" style="font-size:23px" data-hl="2:3">17 & Under · Training<div class="k">Thu 10 Dec · 6:00 to 7:30 PM · Main courts</div></div>
        <div class="lbl">Plan</div><div class="inp" style="min-height:170px;font-size:23px"><span data-type="2+1">Warm up 10 min. Centre pass drills. Defence on the circle edge. 3 x 7 min match play.</span></div>`, 'data-cap="1+2"'), 'Calendar'), 430),
    captions: [
      'A plan for each session gives the club a record of what was coached. Head and assistant coaches can both add them.',
      'Open the session in the calendar and tap **Add a session plan**. Or use **Session plans** in the **Team** tab.',
      'From the session, the team, name, day, times and place are filled in. Just write the plan.',
    ],
  },
  {
    name: 'Photos and files',
    html: hdr('Session plans', 'Add photos and files', role('casey')) + body(phone(
      scr(`<div class="lbl">Photos and files</div>
        <div class="row" style="gap:10px"><div class="btn2" style="flex:1;font-size:22px;padding:16px 6px">Choose photos</div><div class="btn2" style="flex:1;font-size:22px;padding:16px 6px" data-hl="0+1:1" data-tap="0+2">Take a photo</div></div>
        <div class="btn2" style="font-size:22px;padding:16px 6px">Attach a PDF or Word document</div>
        <div class="card row" data-cap="0+2.6" style="margin-top:14px"><span>🖼 whiteboard.jpg</span><span class="k">Leave out</span></div>
        <div class="mini" data-cap="1">Up to 5 photos or files, 10 MB each</div>`), 'Calendar'), 400),
    captions: [
      'Add up to 5 photos or files. **Take a photo** of the whiteboard, or attach a PDF or Word document.',
      'Take photos of the plan, not of athletes.',
    ],
  },
  {
    name: 'Share it',
    html: hdr('Session plans', 'Choose who sees it', role('casey')) + body(phone(
      scr(`<div class="lbl">Share it with</div>
        ${tick('The other coaches of this squad or team', true, 'data-hl="0+0.6:1"')}
        ${tick('Its athletes <span class="mini">(parents of under 18s see it too)</span>', false, 'data-hl="1:2" data-on="1+1"')}
        ${tick('Coaches of other squads and teams', false)}
        <div class="btn" data-tap="3+0.4">Save session plan</div>
        <div class="card" style="margin-top:18px;font-size:22px" data-cap="3+1.2">🔔 Casey shared a session plan: Training, 17 & Under, Thu 10 Dec</div>`), 'Calendar'), 400),
    captions: [
      'Choose who sees it. **The other coaches of this squad or team** is ticked to start.',
      'Tick **Its athletes** to share it with the team. Parents of under 18s see it too.',
      'You can also share it with coaches of other squads and teams.',
      'Tap **Save session plan**. Everyone you share it with is told, but never between 8 pm and 7 am.',
    ],
  },
  {
    name: 'Later',
    html: hdr('Session plans', 'Later on') + body(stack(
      point('✎', 'Change this plan', 'edit, re-share, or remove a file', '#2274A5', 0) +
      point('⧉', 'Use again for another session', 'copies it, files included', '#4ADE80', 1) +
      point('★', 'Shared with me', 'other coaches’ plans, marked New', 'var(--app-accent)', 2) +
      point('🔒', 'You can’t delete a plan', 'ask an admin if one was added by mistake', '#CBD5E1', 3)), 380),
    captions: [
      'Open one of your plans to **Change this plan**.',
      '**Use again for another session** starts a new plan copied from this one.',
      '**Shared with me** holds plans other coaches shared with you.',
      'Plans are the club’s record, so you can’t delete one. Ask an admin if one was a mistake.',
    ],
  },
  end(['Start a plan from the session’s page', 'Snap the whiteboard with <b>Take a photo</b>', 'Share with coaches, athletes and parents'], 'Athletes’ check-ins'),
];
