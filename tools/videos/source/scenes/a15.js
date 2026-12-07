SERIES.label = 'For athletes';
const SCENES = [
  title(15, 'Getting<br>help', 'If something<br>is worrying you',
    'What to do if something worries you, about you or anyone at the club.'),
  {
    name: 'Raise a concern',
    html: hdr('Getting help', 'Raise a concern', role('jordan')) + body(phone(
      scr(`<div class="row"><div class="app-h1">Today</div><span class="pill" style="margin:0;border:2px solid #F1C40F;background:#000" data-hl="0+0.8:1" data-tap="1">🛡 Raise a concern</span></div>`) +
      scr(`${back('Today')}<div class="app-h1" style="font-size:36px">Raise a concern</div>
        <div class="sec">Who to talk to</div>
        <div class="reg"><span>Child Safety Officer</span><span class="app-back" style="margin:0">Call</span></div>
        <div class="reg"><span>Complaints Manager</span><span class="app-back" style="margin:0">Call</span></div>
        <div class="reg" data-hl="2:3"><span>Kids Helpline · 1800 55 1800</span><span class="app-back" style="margin:0">Call</span></div>
        <div class="reg"><span>Police · 000</span><span class="app-back" style="margin:0">Call</span></div>
        <div class="lbl">What happened?</div><div class="inp"><span data-type="3+0.5">I’d like to talk to someone</span></div>`, 'data-cap="1+0.6"'), 'Today'), 400),
    captions: [
      'Worried about anything? About you, a teammate, or how someone at the club behaves? You don’t need to be sure.',
      '**Raise a concern** is at the top of every tab.',
      'It starts with who you can talk to: the club’s Child Safety Officer and Complaints Manager, and helplines. Tap a number to call.',
      'Then say what happened. A line such as “I’d like to talk to someone” is enough.',
    ],
  },
  {
    name: 'Send it',
    html: hdr('Getting help', 'Send it to the club', role('jordan')) + body(phone(
      scr(`<div class="lbl">Who is it about? (optional)</div><div class="inp mini">Start typing a name</div>
        <div class="lbl">Your name</div><span class="pill">Show my name</span><span class="pill on" data-hl="1:2">Don’t show my name</span>
        <div class="btn" data-tap="2">Send to the club</div>
        <div class="card" style="margin-top:20px" data-cap="3"><b>Concerns you’ve raised</b><div class="reg"><span>C-0007</span><span class="k">Received</span></div></div>`), 'Today'), 400),
    captions: [
      'You can name who it’s about, if you want to. They never see it.',
      'Choose **Show my name**, or **Don’t show my name**. If you hide it, they can’t ask you more.',
      'Tap **Send to the club**. It goes to the Child Safety Officer, Complaints Manager and admins, never your parents.',
      '**Concerns you’ve raised** shows where each one is up to.',
    ],
  },
  {
    name: 'Other ways',
    html: hdr('Getting help', 'Other ways in') + body(stack(
      point('✓', 'From your daily check-in', '“Something worrying you? Tell the club safely”', '#4ADE80', 0) +
      point('✉', 'From any message', 'Report this message', '#2274A5', 1) +
      point('☎', 'Kids Helpline', '1800 55 1800, free, any time', '#F1C40F', 2)), 380),
    captions: [
      'You can also tell the club from your daily check-in: **Something worrying you? Tell the club safely**.',
      'Or from any message or post, with **Report this message**.',
      'Kids Helpline is free, any time: **1800 55 1800**. In an emergency, call 000.',
    ],
  },
  end(['<b>Raise a concern</b> is on every tab', 'You can hide your name', 'Kids Helpline: 1800 55 1800'], 'Being a captain'),
];
