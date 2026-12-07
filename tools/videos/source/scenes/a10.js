SERIES.label = 'For athletes';
const SCENES = [
  title(10, 'Session<br>plans', 'What your coach<br>has planned',
    'How to find and read the session plans your coaches share with you.'),
  {
    name: 'Reading a plan',
    html: hdr('Session plans', 'Shared by your coach', role('jordan')) + flag('If your club has turned on Session plans', 0) + body(phone(
      scr(`<div class="sec" style="margin-top:4px">My squads and teams</div><span class="pill on">17 & Under · Team</span>
        ${crow('<b>Session plans</b> <span class="pill on" style="margin:0 0 0 8px;padding:2px 12px">1</span>', 'data-hl="1:2" data-tap="2"')}`) +
      scr(`${back('Session plans')}<div class="app-h1" style="font-size:36px">Training</div><div class="app-sub">Thu 10 Dec · 17 & Under · by Casey Reid</div>
        <div class="card" style="font-size:23px">Warm up 10 min. Centre pass drills. Defence on the circle edge. 3 x 7 min match play.</div>
        <div class="card row" data-hl="3:4"><span>🖼 whiteboard.jpg</span><span class="app-back" style="margin:0">Open</span></div>`, 'data-cap="2+0.4"'), 'Team'), 430),
    captions: [
      'Your coaches can share their plan for a session with you.',
      'When they do, **Session plans** shows in the **Team** tab, with a number for plans you haven’t opened.',
      'Each plan shows the session, the day, who wrote it, and any photos or files.',
      'Plans are read only: there’s nothing to reply to. The session’s page in the calendar links to it too.',
      'Your phone gets a notification when one is shared, but never between 8 pm and 7 am.',
    ],
  },
  end(['<b>Session plans</b> in the Team tab', 'A number shows plans you haven’t opened', 'Also on the session’s page'], 'Season KPIs'),
];
