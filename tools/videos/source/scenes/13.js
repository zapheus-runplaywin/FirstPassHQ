const pick = (n, place, at = '') => `<div class="reg" ${at}><span>${n}</span>${place ? `<span class="pill on" style="margin:0">${place}</span>` : ''}</div>`;
const SCENES = [
  title(13, 'Match awards<br>and live stats', 'Vote after each match,<br>follow games live',
    'How to vote in match awards, and follow your team’s games live in FirstPass Vision.'),
  {
    name: 'Match awards',
    html: hdr('Awards', 'Vote after every match', role('casey')) + flag('If your club runs match awards', 0) + body(phone(
      scr(`<div class="sec" style="margin-top:0">Needs you</div>${todo('Vote for Coach’s MVP', '17 & Under · Round 5 v Rockets', 'data-hl="1:2" data-tap="2"')}`) +
      scr(`${back('Today')}<div class="app-h1" style="font-size:36px">Coach’s MVP</div><div class="app-sub">17 & Under · Round 5 v Rockets<br>Closes Tue 8 Dec</div>
        ${pick('Mia Chen', '1st · 3', 'data-cap="2+0.6"')}${pick('Priya Shah', '2nd · 2', 'data-cap="2+1.4"')}${pick('Ella Brooks', '3rd · 1', 'data-cap="2+2.2"')}${pick('Jordan Lee', '')}${pick('Tom Ward', '')}
        <div class="btn" data-tap="3+0.4">Vote</div>`, 'data-cap="2"'), 'Today'), 430),
    captions: [
      'Some awards, like a coach’s MVP, have a vote after every match.',
      'Each match opens its own vote when it starts. Today says **Vote for Coach’s MVP**.',
      'Tap who you’re voting for. For a 3-2-1 vote, tap three people in order.',
      'Tap **Vote**. You can change it until it closes, two days later unless the club chose otherwise.',
      'Votes are secret. Nobody sees who you voted for, and only admins see the results.',
    ],
  },
  {
    name: 'Live stats in Vision',
    html: hdr('Game day', 'Follow the game live', role('casey')) + body(phone(
      scr(`<div style="text-align:center;font-size:22px;color:var(--app-muted);margin-bottom:10px">firstpass-vision.expo.app</div>
        <div class="app-h1" style="font-size:40px">FirstPass Vision</div>
        <div class="lbl">Club code</div><div class="inp" style="color:var(--app-muted)" data-hl="1+0.4:2">The same code as HQ</div>
        <div class="btn" data-hl="2:3">Sign in with Google</div>`) +
      scr(`<div class="app-h1" style="font-size:40px">Games</div>
        <div class="card" data-hl="3:4"><div class="row"><b>17 & Under v Comets</b><span class="chip ok">Live</span></div><div class="k">Q3 · 31 to 28</div></div>
        <div class="card"><b>17 & Under v Rockets</b><div class="k">Sun 6 Dec · Finished</div></div>
        <div class="row" style="gap:10px"><div class="btn2" style="flex:1" data-hl="4:5">Report</div><div class="btn2" style="flex:1" data-hl="4:5">Season</div></div>`, 'data-cap="3"'), '', 'left:220px; top:5px;').replace(/<div class="tabs">[\s\S]*?<\/div><\/div>$/, '</div>'), 400),
    captions: [
      'When a statistician records your team’s game in FirstPass Vantage, you can follow it live in **FirstPass Vision**.',
      'On your phone, open **firstpass-vision.expo.app** in the browser. Type the club code you use for HQ.',
      'Tap **Sign in with Google**, with the account you use for HQ.',
      'Tap a game to follow it. The list shows the last three days.',
      'After a game, **Report** puts it on one page, and **Season** adds up each athlete’s figures. Keep reports within the coaching team.',
    ],
  },
  end(['Vote in match awards from your to-do list', 'Votes are secret', 'Follow games live at <b>firstpass-vision.expo.app</b>'], 'Injuries'),
];
