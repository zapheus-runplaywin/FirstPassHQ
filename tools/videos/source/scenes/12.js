const SCENES = [
  title(12, 'Game goals', 'Goals for each athlete,<br>and for the whole team',
    'How to set game goals with your athletes and your team, and review them after the game.'),
  {
    name: 'An athlete’s goals',
    html: hdr('Game goals', 'Goals for an athlete', role('casey') + role('jordan')) + flag('If your club has turned on Game goals', 0) + body(phone(
      scr(`<div class="sec" style="margin-top:4px">My squads and teams</div><span class="pill on">17 & Under · Team</span>
        ${crow('<b>Team goals</b><div class="k" style="font-size:21px">Round 6 v Comets · Sun 13 Dec</div>')}
        <div class="sec">People</div>
        <div class="reg" data-hl="1:2" data-tap="1+1.2"><span>Jordan Lee<div class="mini">Round 6 v Comets · 1 goal set</div></span><span>›</span></div>
        <div class="reg"><span>Mia Chen<div class="mini">Round 6 v Comets · 2 goals set</div></span><span>›</span></div>`) +
      scr(`${back('Team')}<div class="app-h1" style="font-size:36px">Jordan Lee</div><div class="app-sub">Round 6 v Comets · Sun 13 Dec</div>
        <div class="card"><b>Hit the circle edge on every centre pass</b><div class="mini">Jordan’s goal</div></div>
        <div class="lbl">Add a goal for the athlete</div><div class="inp"><span data-type="2+0.3">Call for the ball early</span></div><div class="btn" data-tap="2+2.4">Add</div>`, 'data-cap="1+1.8"'), 'Team'), 430),
    captions: [
      'Game goals are in the **Team** tab, under your team. Each athlete shows their next game and how many goals they’ve set.',
      'Tap an athlete, then their next game.',
      'Type under **Add a goal for the athlete**. Your goals and theirs show together. You can change yours until the game starts.',
    ],
  },
  {
    name: 'After the game',
    html: hdr('Game goals', 'After the game', role('casey') + role('jordan')) + body(phone(
      scr(`<div class="sec" style="margin-top:0">Needs you</div>${todo('Comment on 3 goal reflections', '', 'data-hl="0+0.5:1"')}`) +
      scr(`${back('Played games')}<div class="app-h1" style="font-size:34px">Round 5 v Rockets</div>
        <div class="card"><b>Call for the ball early</b><div class="k" style="margin-top:6px">Jordan: “Did it most of the first half. Got tired late.”</div>
          <div class="inp" style="margin-top:12px;font-size:23px"><span data-type="1+0.6">Great start. We’ll work on fitness.</span></div><div class="btn2" style="padding:14px" data-hl="1+0.2:2">Comment on this goal</div></div>
        <div class="card" data-hl="2:3"><b>Game stats</b><div class="k" style="font-size:22px">Time on court 42 min · Feeds 14 · Gains 3 · Net Points +12</div></div>`, 'data-cap="0+1.5"'), 'Team'), 400),
    captions: [
      'After the game, athletes reflect on how each goal went. Today says **Comment on N goal reflections**.',
      'Open the game from **Played games**, read their reflection, and tap **Comment on this goal**.',
      'If the game was recorded in FirstPass Vantage, you see the athlete’s **Game stats** too. Only coaches see them, not the athlete or parents.',
    ],
  },
  {
    name: 'Team goals',
    html: hdr('Game goals', 'Goals for the whole team', role('casey')) + body(phone(
      scr(`${back('Team')}<div class="app-h1" style="font-size:36px">Team goals</div><div class="app-sub">Round 6 v Comets · Sun 13 Dec</div>
        <div class="card"><b>Win the third quarter</b><div class="mini" style="margin-top:6px">Mia: “Let’s lift after half time!”</div></div>
        <div class="card"><b>Under 10 turnovers</b></div>
        <div class="lbl">Add a team goal</div><div class="inp"><span data-type="0+2">Every athlete gets court time</span></div>`) +
      scr(`${back('Team')}<div class="app-h1" style="font-size:36px">Team goals, last game</div><div class="app-sub">Round 5 v Rockets</div>
        <div class="card"><b>Win the third quarter</b><div style="margin-top:8px"><span class="pill on">Achieved</span><span class="pill">Partly</span><span class="pill">Not yet</span></div></div>
        <div class="card"><b>Under 10 turnovers</b><div style="margin-top:8px"><span class="pill">Achieved</span><span class="pill on">Partly</span><span class="pill">Not yet</span></div></div>
        <div class="inp" style="font-size:23px">Big lift after half time. Proud of you all.</div><div class="btn" data-tap="3+1">Save review</div>`, 'data-cap="2"'), 'Team'), 400),
    captions: [
      '**Team goals** is the first row under your team. Add up to 5 for the next game, such as “win the third quarter”.',
      'Athletes and their parents see them. Athletes and coaches can comment, so everyone has a say.',
      'After the game, open **Team goals, last game** and pick **Achieved**, **Partly** or **Not yet** for each.',
      'Add a few words for the team and tap **Save review**.',
    ],
  },
  end(['Set goals with each athlete before the game', 'Comment on their reflections after it', 'Set and review <b>Team goals</b> together'], 'Match awards and live stats'),
];
