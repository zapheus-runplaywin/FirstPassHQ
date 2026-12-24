SERIES.label = 'For athletes';
const SCENES = [
  title(15, 'Getting<br>help', 'If something<br>is worrying you',
    'What to do if something worries you, about you or anyone at the club.'),
  {
    name: 'Raise a concern',
    html: hdr('Getting help', 'Raise a concern', role('jordan')) + body(phone(
      scr(`<div class="row"><div class="app-h1">Today</div><span class="pill" style="margin:0;border:2px solid var(--app-accent);background:var(--app-bg)" data-hl="0+0.8:1" data-tap="1">🛡 Raise a concern</span></div>`) +
      scr(`${back('Today')}<div class="app-h1" style="font-size:36px">Raise a concern</div>
        ${call000('data-hl="2:2+2.5"', `<div style="font-size:22px;margin-top:10px">Child Safety Officer: Jo<br>Complaints Manager: Robin</div>${helpline('Kids Helpline', 'For young people, any time, free', '1800 55 1800')}${helpline('Safe Sport Hotline', 'Abuse or harm in sport', '1800 161 361')}`, 'data-hl="2+2.5:3"')}
        ${cstep(1, 'What happened?')}<div class="inp" style="min-height:90px"><span data-type="3+0.5">I’d like to talk to someone</span></div>`, 'data-cap="1+0.6"'), 'Today'), 400),
    captions: [
      'Worried about anything? About you, a teammate, or how someone at the club behaves? You don’t need to be sure.',
      '**Raise a concern** is at the top of every tab.',
      'If a child is in danger now, tap **Call 000**. Tap **Helplines and club contacts** for the club’s people, and numbers you can call.',
      'Then there are three short steps. First, say what happened. A line such as “I’d like to talk to someone” is enough.',
    ],
  },
  {
    name: 'Send it',
    html: hdr('Getting help', 'Send it to the club', role('jordan')) + body(phone(
      scr(`${cstep(2, 'Who and when?')}<div class="lbl">Who is it about? (optional)</div><div class="inp mini">Start typing a name</div><div class="lbl">When did it happen? (optional)</div>${dfield('Choose a day')}
        ${foot('<div class="btn2">Back</div><div class="btn" data-tap="1">Next: your name</div>')}`) +
      scr(`${cstep(3, 'Show your name?')}<span class="pill">Show my name</span><span class="pill on" data-hl="1:2">Don’t show my name</span>
        ${foot('<div class="btn2">Back</div><div class="btn" data-tap="2+0.5">Send to the club</div>')}`, 'data-cap="1+0.5"') +
      scr(`${back('Today')}<div class="app-h1" style="font-size:36px;margin-bottom:14px">Raise a concern</div><div class="card"><b>Thank you for telling us</b></div><div class="card" style="margin-top:20px" data-hl="3:4"><b>Concerns you’ve raised</b><div class="reg" style="border:0"><span>C-0007</span><span class="k">Received</span></div></div>`, 'data-cap="3"'), 'Today'), 400),
    captions: [
      'Next, you can name who it’s about, and say when. Both are up to you. They never see it.',
      'Last, choose **Show my name**, or **Don’t show my name**. If you hide it, they can’t ask you more.',
      'Tap **Send to the club**. It goes to the Child Safety Officer, Complaints Manager and admins, never your parents.',
      '**Concerns you’ve raised** shows where each one is up to.',
    ],
  },
  {
    name: 'Other ways',
    html: hdr('Getting help', 'Other ways in') + body(stack(
      point('✓', 'From your daily check-in', '“Something worrying you? Tell the club safely”', '#4ADE80', 0) +
      point('✉', 'From any message', 'Report this message', '#2274A5', 1) +
      point('☎', 'Kids Helpline', '1800 55 1800, free, any time', 'var(--app-accent)', 2)), 380),
    captions: [
      'You can also tell the club from your daily check-in: **Something worrying you? Tell the club safely**.',
      'Or from any message or post, with **Report this message**.',
      'Kids Helpline is free, any time: **1800 55 1800**. In an emergency, call 000.',
    ],
  },
  end(['<b>Raise a concern</b> is on every tab', 'You can hide your name', 'Kids Helpline: 1800 55 1800'], 'Being a captain'),
];
