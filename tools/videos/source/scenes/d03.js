SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const frow = (t, v, c = '⌄', at = '') => `<div class="reg" ${at}><b>${t}</b><span class="mini">${v} ${c}</span></div>`;
const SCENES = [
  title(3, 'Club features<br>and options', 'What the club uses,<br>and for whom',
    'Turning features on and off, piloting them with a few teams, and the club’s options.'),
  {
    name: 'Club features',
    html: hdr('Club setup', 'Club features', role('dana')) + body(adm(
      scr(`${back('Club')}<div class="app-h1" style="font-size:34px">Club features</div><div class="mini">Changes save as you make them.</div>
        <div class="lbl">Find a feature</div><div class="inp mini" style="min-height:0;padding:13px 20px">For example, goals</div>
        <div data-hl="0+0.5:1" style="border-radius:20px"><div class="row" style="margin:14px 0 8px"><b style="font-size:28px">On</b><span class="mini">12 features</span></div>
        <div class="card" style="padding:4px 20px">${frow('Attendance', 'Everyone')}${frow('Injuries', 'Pilot teams', '⌃', 'data-tap="1"')}
          <div data-cap="1+0.3" style="padding-bottom:12px"><div class="row" style="font-size:21px"><span class="k">Injury reports, medical documents and clearances</span><span class="tg on" style="flex:none;margin-left:12px"></span></div><div style="margin-top:10px" data-hl="2:3"><span class="pill">Everyone</span><span class="pill on">Pilot teams only</span></div></div>${frow('Messages', 'Everyone')}</div>
        <div class="row" style="margin:10px 0 8px"><b style="font-size:28px">Off</b><span class="mini">15 features</span></div><div class="card" style="padding:4px 20px">${frow('Season KPIs', 'Off')}</div></div>`)), 400),
    captions: [
      '**Club features** switches each feature on or off for the whole club. Those that are on come first, then those that are off. Tap one to open it, and each change saves by itself.',
      'A switched-off feature disappears from every member’s tabs and to-dos. Nothing is deleted, and work part-way through waits until it’s back on.',
      'A feature that’s on can show for **Everyone** or **Pilot teams only**: just the squads and teams you pick, their parents, admins and the committee. Start small, then switch to Everyone.',
      '**Video tutorials** has no switch. Every member always sees the videos for their own roles, and admins see them all. A video is left out only while its feature is off.',
    ],
  },
  {
    name: 'Club options',
    html: hdr('Club setup', 'Club options') + body(stack(
      point('S', 'Members join a squad first', 'off: members join a team straight away', '#2274A5', 0) +
      point('♥', 'Wellbeing flags', 'the roles that get adults’ flags: physios, coaches, officers, admins', '#F472B6', 1) +
      point('🕐', 'Time zone', 'decides “today” everywhere in the app', 'var(--app-accent)', 2) +
      point('A', 'Admins can also be athletes', 'off unless the club decides otherwise', '#94A3B8', 3)), 380),
    captions: [
      '**Club options** shapes how the club runs. **Members join a squad first** is on unless you switch it off.',
      '**Wellbeing flags** picks the roles that get adult athletes’ low check-in scores, as many as you like. Under 18s’ always go to the Child Safety Officer.',
      '**Time zone** decides the club’s day everywhere: check-ins, due dates, expiring checks and the quiet hours for notifications.',
      '**Admins can also be athletes** stays off unless the club decides an admin who plays may read their teammates’ records.',
    ],
  },
  end(['Switching off pauses, never deletes', 'Pilot a feature with a few teams', 'The time zone sets the club’s day'], 'Approving members'),
];
