SERIES.label = 'Getting help'; SERIES.total = 1;
const SCENES = [
  title(1, 'Help, the guides<br>and these videos', 'Where to find out<br>how anything works',
    'Where the user guides and these videos are, and the quickest ways to find an answer.'),
  {
    name: 'Help in Me',
    html: hdr('Me', 'Help', role('casey')) + body(phone(
      scr(`${back('Me')}<div class="app-h1" style="margin-bottom:14px">Help</div>
        <div class="card row" data-hl="3:4"><span><b>▶ Video tutorials</b><div class="k" style="font-size:21px">40 short videos that walk through how things are done, step by step.</div></span><span>›</span></div>
        <div class="card row" data-hl="1:3" data-tap="2+0.8"><span><b>Guide for coaches</b></span><span>›</span></div>
        <div class="card row" data-hl="1:2"><span><b>Guide for parents and guardians</b></span><span>›</span></div>
        <div class="card" data-hl="4:5"><b>Ask an AI assistant</b><div class="k" style="font-size:21px">Rather ask than read? Copy the AI-ready version of your guide…</div><div class="y" style="font-weight:700;font-size:22px;margin-top:8px">Copy the AI-ready guide for coaches</div></div>`), 'Me'), 400),
    captions: [
      'Everything about using HQ is under **Help**. Tap your name on **Today**, then **Help**.',
      'There’s a guide for each role you hold, such as **Guide for coaches**. A coach who is also a parent gets two.',
      'Tap one. It opens in your phone’s browser, as a page made for reading on a phone, at your phone’s own text size.',
      '**Video tutorials** is at the top of Help. More on those in a moment.',
      'And below the guides is **Ask an AI assistant**.',
    ],
  },
  {
    name: 'Reading a guide',
    html: hdr('In your browser', 'Reading a guide', role('casey')) + body(phone(
      scr(`<div class="mini">zapheus-runplaywin.github.io</div><div class="app-h1" style="font-size:38px;margin-top:10px">Guide for coaches</div>
        <div class="inp" data-hl="1:2"><span data-type="1+0.4">attendance</span></div>
        <div class="card row" data-hl="0+0.5:1" data-tap="0+1.2"><b>Taking attendance</b><span>▾</span></div>
        <div class="card" style="font-size:22px" data-hl="2:3">1. Open the session in the calendar and tap <b>Take attendance</b>…<div style="margin-top:10px;height:150px;border-radius:14px;background:var(--app-line);display:grid;place-items:center" class="k">screen ⤢</div></div>
        <div class="card row"><b>Attendance records</b><span>▸</span></div>
        <div class="y" style="font-weight:700;font-size:23px;margin-top:20px" data-hl="3:4">Print version (PDF)</div>`), 'Me'), 400),
    captions: [
      'Each topic is folded under its heading. Tap a heading to open it.',
      '**Search this guide** finds the topics that mention a word.',
      'Tap a screen in the guide to see it full size.',
      'At the foot of the page, **Print version (PDF)** opens the same guide laid out for paper, to save or print.',
      'The guides are replaced whenever new ones are made, so the card always opens the latest. They’re on the web for anyone too, with no sign-in.',
    ],
  },
  {
    name: 'Ask an AI assistant',
    html: hdr('Help', 'Ask an AI assistant', role('casey')) + body(stack(
      point('18', 'For members 18 and over', 'under 18s aren’t shown the tip', '#2274A5', 0) +
      point('⧉', 'Copy the AI-ready guide', 'the guide’s words as plain text', 'var(--app-accent)', 1) +
      point('?', 'Paste it, then ask', 'how do I take attendance?', '#4ADE80', 2) +
      point('!', 'Keep real names out', 'and check the answer in the app', '#F28B82', 3)), 400),
    captions: [
      'If you’re 18 or over, Help has **Ask an AI assistant**. Members under 18 aren’t shown it.',
      'Tap **Copy the AI-ready guide** for your role. The app copies the guide’s words as plain text, with each screen described in a line.',
      'When it says **Copied**, open an AI assistant you use, paste it into a new chat, and ask how to do something in the app.',
      'The guide has made-up people only. Keep real names and details out of your questions, and check an answer against the app.',
    ],
  },
  {
    name: 'These videos',
    html: hdr('Help', 'Video tutorials', role('casey')) + body(phone(
      scr(`${back('Video tutorials')}<div class="app-h1" style="font-size:38px">Taking attendance</div>
        <div style="height:300px;border-radius:18px;background:var(--app-card);display:grid;place-items:center;font-size:70px" data-hl="1:2">▶</div>
        <div class="row" style="margin-top:14px" data-hl="1:2"><span class="mini">Video 3 of 16</span><span class="y" style="font-weight:700;font-size:22px">‹ Previous · Next ›</span></div>
        <div class="sec">In this playlist</div>
        <div class="card row" data-hl="2:3"><span>1. Your team after selections</span><span class="g" style="font-size:20px">Watched</span></div>
        <div class="card row"><span>2. Adding team events</span><span class="g" style="font-size:20px">Watched</span></div>
        <div class="card row" style="border:2px solid var(--app-accent)"><span><b>3. Taking attendance</b></span><span>▶</span></div>`), 'Me'), 400),
    captions: [
      '**Video tutorials** lists the videos for the roles and titles you hold, in groups such as **For everyone** and **For coaches**.',
      'Each group is a playlist. **Play all, from video 1** starts at the beginning, and when a video ends, the next one starts by itself.',
      'A video you watched to the end says **Watched**, and the group’s first line becomes **Continue**, so you can pick up where you left off.',
      'That’s kept on your phone only. Nobody at the club sees which guide you open, or which video you watch.',
    ],
  },
  end(['<b>Help</b> in Me has a guide for each of your roles', 'Search it, print it, or copy it for an AI assistant', 'Each video group plays as a playlist'], ''),
];
