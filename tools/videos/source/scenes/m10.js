SERIES.label = 'For managers'; SERIES.total = 10;
const pick = (n, place, at = '') => `<div class="reg" ${at}><span>${n}</span>${place ? `<span class="pill on" style="margin:0">${place}</span>` : ''}</div>`;
const SCENES = [
  title(10, 'Awards and<br>live stats', 'Vote in club awards,<br>follow games live',
    'How to vote in club awards, and follow your team’s games live in FirstPass Vision.'),
  {
    name: 'Match awards',
    html: hdr('Awards', 'Vote in club awards', role('sam')) + flag('If your club runs awards', 0) + body(phone(
      scr(`<div class="sec" style="margin-top:0">Needs you</div>${todo('Vote for Players’ player', '17 & Under · 2026 season', 'data-hl="1:2" data-tap="2"')}`) +
      scr(`${back('Today')}<div class="app-h1" style="font-size:36px">Players’ player</div><div class="app-sub">17 & Under · 2026 season<br>Closes Sun 20 Dec</div>
        ${pick('Mia Chen', '1st · 3', 'data-cap="2+0.6"')}${pick('Priya Shah', '2nd · 2', 'data-cap="2+1.4"')}${pick('Ella Brooks', '3rd · 1', 'data-cap="2+2.2"')}${pick('Jordan Lee', '')}${pick('Tom Ward', '')}
        <div class="btn" data-tap="3+0.4">Vote</div>`, 'data-cap="2"'), 'Today'), 430),
    captions: [
      'When the club runs an award that managers vote in, it’s on your to-do list.',
      'Today says **Vote for Players’ player**. Tap it. It says when voting closes.',
      'Tap who you’re voting for. For a 3-2-1 vote, tap three people in order.',
      'Tap **Vote**. You can change your vote until it closes.',
      'Votes are secret. Nobody, admins included, sees who you voted for. Only admins see the results.',
    ],
  },
  {
    name: 'Live stats in Vision',
    html: hdr('Game day', 'Follow the game live', role('sam')) + body(phone(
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
      'After a game, **Report** puts it on one page, and **Season** adds up each athlete’s figures. Keep reports within the team’s staff.',
    ],
  },
  end(['Vote in club awards from your to-do list', 'Votes are secret', 'Follow games live at <b>firstpass-vision.expo.app</b>'], ''),
];
