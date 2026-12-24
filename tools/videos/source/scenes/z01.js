SERIES.label = 'Game day'; SERIES.total = 1;
PEOPLE.riley = { n: 'Riley', r: 'Statistician', c: '#FDE68A' };
// A tablet held sideways, for FirstPass Vantage.
const tablet = (inner, attrs = '') => `<div class="tablet" style="position:absolute;left:40px;top:120px;width:1000px;height:660px;border-radius:44px;background:var(--app-bg);border:10px solid #05080F;box-shadow:0 0 0 3px #475569,0 30px 80px rgba(0,0,0,.55);overflow:hidden;padding:26px 30px;font-size:22px" ${attrs}>${inner}</div>`;
const vbtn = (t, at = '', on = false) => `<span style="display:inline-block;border:2px solid ${on ? 'var(--app-accent)' : 'var(--app-edge)'};background:${on ? 'var(--app-accent)' : 'transparent'};color:${on ? '#000' : '#fff'};border-radius:12px;padding:8px 14px;margin:4px;font-weight:700;font-size:20px" ${at}>${t}</span>`;
const court = (at = '') => `<div style="width:470px;height:300px;border:3px solid #94A3B8;border-radius:10px;display:flex;position:relative" ${at}><div style="flex:1;border-right:2px solid #94A3B8"></div><div style="flex:1;border-right:2px solid #94A3B8;display:grid;place-items:center"><div style="width:60px;height:60px;border:2px solid #94A3B8;border-radius:50%"></div></div><div style="flex:1"></div><div style="position:absolute;left:330px;top:120px;width:26px;height:26px;border-radius:50%;background:#F75C03" data-cap="0+0.8"></div></div>`;
const SCENES = [
  title(1, 'Recording a game<br>in Vantage', 'Game day,<br>three taps at a time',
    'How a statistician or an admin records a game in FirstPass Vantage, from setting it up to the final whistle.'),
  {
    name: 'Set up',
    html: hdr('Vantage', 'Sign in and set up', role('riley')) + body(tablet(`
      <div class="row"><b style="font-size:30px">FirstPass Vantage</b><span class="mini">Synced</span></div>
      <div class="row" style="margin-top:24px;align-items:flex-start">
        <div style="width:440px">
          <div class="lbl">Club code</div><div class="inp" data-hl="1:2"><span data-type="1+0.4">BAYSIDE</span></div>
          <div class="btn" style="margin-top:10px" data-hl="1:2">Find your club</div>
          <div class="btn" style="margin-top:16px" data-hl="3:5" data-tap="3+0.8">New game</div></div>
        <div style="width:440px">
          <div class="reg"><span>Use Stream Deck keys</span><span class="tg"></span></div>
          <div class="reg"><span>Use keyboard shortcuts</span><span class="tg"></span></div>
          <div class="reg" style="border:0"><span>Venue link</span><span class="mini">Not connected</span></div>
          <div class="card" style="margin-top:14px;font-size:21px" data-hl="4:5">Quarter 15 min · Core · Full Net Points<div class="k">First centre pass: Bayside</div></div></div></div>`), 380),
    captions: [
      'FirstPass Vantage is the statistician’s app. It runs on an iPad or an Android tablet, held sideways, and the club installs it by invitation.',
      'On the home screen, type the club’s code, the same one as HQ, tap **Find your club**, and sign in the way you do in HQ.',
      'Vantage checks with the club that you’re a statistician or an admin. Without the role, a game you record stays on the tablet, and nobody else sees it.',
      'Tap **New game** and pick the team. Vantage offers its coming PlayHQ games, fills in the other team, and puts your athletes in the starting seven and on the bench.',
      'Set the quarter length, which end your team attacks first, who takes the first centre pass, and the entry mode: **Core**, or **Full Net Points**, which adds Feed, Touch and Penalty. Then tap **Start game**.',
    ],
  },
  {
    name: 'Three taps',
    html: hdr('Vantage', 'Where, who, what', role('riley')) + body(tablet(`
      <div class="row"><b>Bayside 12 · Kestrels 10</b><span data-hl="4:5"><b style="font-size:30px">Q2 8:41</b> ${vbtn('Start')}${vbtn('Stop')}</span></div>
      <div class="row" style="margin-top:16px;align-items:flex-start">
        <div>${court('data-hl="0:1"')}<div class="mini" style="margin-top:10px">Last events: Goal · Jordan · 8:52</div></div>
        <div style="width:430px">
          <div data-hl="1:2">${['Jordan', 'Priya', 'Mia', 'Ella', 'Kai', 'Noor', 'Tess'].map((n, i) => vbtn(n, i === 0 ? 'data-tap="1+0.6"' : '', i === 0)).join('')}${vbtn('Other team')}</div>
          <div style="margin-top:12px" data-hl="1:3">${['Goal', 'Miss', 'Won it', 'Lost it', 'Receive'].map((n) => vbtn(n, n === 'Won it' ? 'data-tap="2+0.6"' : '', n === 'Won it')).join('')}</div>
          <div style="margin-top:12px" data-hl="2:4">${['Intercept', 'Deflection', 'Held ball', 'Rebound'].map((n) => vbtn(n)).join('')}</div></div></div>`), 380),
    captions: [
      'Record each event in three taps. First, where it happened on the court.',
      'Then who: one of your seven, or the other team. Then what: Goal, Miss, Won it, Lost it or Receive.',
      'After **Won it** or **Lost it**, Vantage asks how, such as an intercept or a held ball. After a miss, it asks who got the rebound.',
      'That detail is optional. Tap the court for the next event, and it’s marked to fill in at the break.',
      'Run the clock with **Start** and **Stop**, and tap the clock to set it if it’s out. At zero the clock stops, but the quarter stays open for the last events. Then tap **End quarter**.',
    ],
  },
  {
    name: 'On the game screen',
    html: hdr('Vantage', 'On the game screen', role('riley')) + body(stack(
      point('↩', 'Last events and Undo', 'tap one to change or delete it', 'var(--app-accent)', 0) +
      point('⚑', 'Flag and Subs', 'mark a moment; change who’s on court', '#F28B82', 1) +
      point('📊', 'Stats', 'the game so far', '#2274A5', 2) +
      point('⤓', 'Export', 'the whole game as one file', '#4ADE80', 3)), 400),
    captions: [
      '**Last events** sits under the court. Tap one to change it, or delete it. **Undo** takes back the last thing you entered.',
      '**Flag** marks a moment to look at later, such as a call you weren’t sure of. **Subs** changes who’s on court. A change in a break counts from the next quarter.',
      '**Stats** shows the game so far: each quarter’s score, centre pass to goal, shooting, gains and turnovers, and time on court.',
      '**Export** saves or sends the whole game as one file, as a backup that doesn’t need signal.',
    ],
  },
  {
    name: 'Breaks and signal',
    html: hdr('Vantage', 'At each break', role('riley')) + body(tablet(`
      <div class="row"><b style="font-size:30px">End of quarter 1 · Bayside 14 · Kestrels 11</b></div>
      <div class="row" style="margin-top:22px;align-items:flex-start">
        <div style="width:440px" data-hl="0:1">
          <div class="reg"><span>Bayside attack: left</span>${vbtn('Flip')}</div>
          <div class="reg" style="border:0"><span>Centre pass: Kestrels</span>${vbtn('Flip')}</div></div>
        <div style="width:440px" data-hl="1:2"><b>To check</b>
          <div class="reg"><span>Flag · 6:12</span>${vbtn('Fix')}</div>
          <div class="reg"><span>Detail to fill in · 3:40</span>${vbtn('Fix')}</div>
          <div class="reg" style="border:0"><span>Two turnovers in a row</span>${vbtn('Fix')}</div></div></div>
      <div class="mini" style="margin-top:30px;font-size:24px" data-hl="2:3">Synced · 0 events queued</div>`), 380),
    captions: [
      'At each break, Vantage shows the score, and checks which end your team attacks and who takes the centre pass, each with **Flip**.',
      '**To check** lists what may need fixing, each with **Fix**: flags, detail still to fill in, two turnovers in a row, and long gaps. At full time it becomes the audit for the whole game.',
      'Everything is saved on the tablet as you go, with or without signal, and sent to the club as soon as it can be. The top of the screen says **Synced**, how many events are queued, or **Offline**.',
      'Coaches and managers follow the game live in FirstPass Vision.',
    ],
  },
  {
    name: 'Extras',
    html: hdr('Vantage', 'When you need them', role('riley')) + body(stack(
      point('⌨', 'Stream Deck and keyboard', 'who and what, without tapping', '#A78BFA', 0) +
      point('🎬', 'Video markers', 'every event, marked in the game’s video', '#2274A5', 1) +
      point('📡', 'Venue link', 'only where the club streams with Studio', '#94A3B8', 2) +
      point('+', 'A helper', 'a second statistician, after a Vantage update', '#4ADE80', 3)), 400),
    captions: [
      'On a Mac, Vantage can take who and what from a Stream Deck, and on a Mac or a tablet with a keyboard, from the keys. Turn on **Use Stream Deck keys** or **Use keyboard shortcuts** on the home screen. **Keys** shows what each key does.',
      'After a game, **Export**, then **Video markers**, makes a file that marks every event in the game’s video, for DaVinci Resolve or Premiere Pro. It names players, so keep it within the coaching team.',
      'At a venue that streams with FirstPass Studio, the **Venue link** hands each stat straight to the Studio Mac over the venue’s network. Anywhere else, leave it alone.',
      'A second statistician will be able to help with substitutions and fixes, once a Vantage update that isn’t out yet arrives.',
    ],
  },
  end(['Three taps: where, who, what', 'Fix what <b>To check</b> lists at each break', 'Saved on the tablet, sent when there’s signal'], ''),
];
