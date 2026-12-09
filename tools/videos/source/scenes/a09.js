SERIES.label = 'For athletes';
const SCENES = [
  title(9, 'Game goals', 'Set them before,<br>reflect after',
    'How to set your goals before a game, and reflect on them after it.'),
  {
    name: 'Before the game',
    html: hdr('Game goals', 'Before the game', role('jordan')) + flag('If your club has turned on Game goals', 0) + body(phone(
      scr(`<div class="sec" style="margin-top:4px">My squads and teams</div><span class="pill on">17 & Under · Team</span>
        ${crow('<b>My game goals</b><div class="k" style="font-size:21px">Round 6 v Comets · Sun 13 Dec</div>', 'data-hl="1:2" data-tap="1+1.2"')}${crow('Played games')}`) +
      scr(`${back('Team')}<div class="app-h1" style="font-size:34px">Round 6 v Comets</div>
        <div class="sec">Team goals</div><div class="card" style="font-size:23px">Win the third quarter</div>
        <div class="sec">Personal goals</div><div class="card">Hit the circle edge on every centre pass</div>
        <div class="card">Call for the ball early<div class="mini">Set by Coach Casey</div></div>
        <div class="lbl">Add a goal</div><div class="inp"><span data-type="2+0.5">Win 3 centre pass receives each quarter</span></div><div class="btn" data-tap="2+3">Add goal</div>`, 'data-cap="1+1.8"'), 'Team'), 430),
    captions: [
      'In the 7 days before your next game, choose your team in the **Team** tab and tap **My game goals**.',
      'Your team’s goals are at the top. Your coaches can add goals for you too.',
      'Add up to 5 of your own, such as “win 3 centre pass receives each quarter”. You can change them until the game starts.',
    ],
  },
  {
    name: 'After the game',
    html: hdr('Game goals', 'After the game', role('jordan')) + body(phone(
      scr(`${back('Played games')}<div class="app-h1" style="font-size:34px">Round 5 v Rockets</div>
        <div class="card"><b>Call for the ball early</b><div class="lbl" style="font-size:22px">How did it go?</div><div><span class="pill">Achieved</span><span class="pill on" data-hl="0+0.8:1">Partly</span><span class="pill">Not yet</span></div>
          <div class="lbl" style="font-size:22px">Your reflection</div><div class="inp" style="font-size:23px"><span data-type="1">Did it most of the first half. Got tired late.</span></div><div class="btn" data-tap="1+2.6">Save reflection</div>
          <div class="mini" style="margin-top:10px" data-cap="2">Casey: Great start. We’ll work on fitness.</div></div>`), 'Team'), 400),
    captions: [
      'After the game, open it from **Played games**. For each goal pick **Achieved**, **Partly** or **Not yet**.',
      'Write a few words about how it went, and tap **Save reflection**.',
      'Your coaches’ comments show under each goal.',
    ],
  },
  {
    name: 'Team goals',
    html: hdr('Game goals', 'Have a say on team goals', role('jordan')) + body(phone(
      scr(`<div class="sec">Team goals</div><div class="card"><b>Win the third quarter</b>
        <div class="mini" style="margin-top:8px">Mia Chen: Let’s lift after half time!</div>
        <div class="inp" style="margin-top:10px;font-size:23px"><span data-type="0+1">I’ll push hard on defence in Q3</span></div><div class="btn2" style="padding:14px" data-tap="1">Add comment</div></div>`), 'Team'), 400),
    captions: [
      'Everyone has a say on the team goals. Tap **Comment**, write what you think or how you’ll help.',
      'Tap **Add comment**. Your team’s athletes, coaches and parents can read it.',
    ],
  },
  end(['Set up to 5 goals before each game', 'Reflect after: Achieved, Partly or Not yet', 'Comment on your team’s goals'], 'Session plans'),
];
