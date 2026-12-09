SERIES.label = 'For staff and volunteers'; SERIES.total = 2;
const SCENES = [
  title(2, 'Integrity training,<br>the code of conduct<br>and conflicts', 'Three jobs the club<br>asks of you each season',
    'How to complete integrity training, accept the code of conduct, and declare conflicts of interest.'),
  {
    name: 'Integrity training',
    html: hdr('Each season', 'Integrity training', role('casey')) + flag('If your club uses integrity training', 0) + body(phone(
      scr(`${back('Today')}<div class="app-h1" style="font-size:36px">Integrity training</div>
        <div class="card" data-hl="0+0.5:1"><b>Safeguarding in Sport</b><div class="k">Sports Integrity Australia · Due Fri 18 Dec</div>
          <div class="btn2" style="padding:12px;font-size:22px" data-hl="1:2">Open the course</div>
          <div class="btn" style="padding:12px;font-size:22px" data-hl="2:3" data-tap="2+1">Add a certificate</div></div>`, 'data-hide="3"') +
      scr(`${back('Integrity training')}<div class="app-h1" style="font-size:34px">Add a certificate</div>
        <div class="lbl">Certificate achieved</div><div class="reg tk on" data-hl="3:4"><span>Safeguarding in Sport</span><span class="box">✓</span></div>
        <div class="lbl">Completed</div><div class="inp" data-hl="4:5">Sat 5 Dec</div>
        <div class="card" style="margin-top:14px" data-hl="4:5">📎 certificate.pdf</div>
        <div class="btn" data-hl="5:6" data-tap="5+0.8">Send for checking</div>
        <div class="mini" style="margin-top:12px" data-cap="6">Waiting to be checked</div>`, 'data-cap="3"'), 'Today'), 400),
    captions: [
      'Each season, the club lists the integrity training your role must complete, with a due date. It shows on your to-do list, and on the **Integrity training** card.',
      'Tap **Open the course**, and do it on the provider’s website. Save or photograph the certificate at the end.',
      'Back in HQ, tap **Add a certificate**.',
      'Under **Certificate achieved**, tick each course the certificate shows. One file can cover several courses.',
      'Choose the day you completed it, and attach the certificate: a PDF or a photo, up to 10 MB.',
      'Tap **Send for checking**.',
      'It shows **Waiting to be checked** until a committee member or admin approves it. If they send it back, the to-do returns with their note.',
    ],
  },
  {
    name: 'Code of conduct',
    html: hdr('Each season', 'The code of conduct', role('casey')) + flag('If your club asks for it in the app', 0) + body(phone(
      scr(`${back('Today')}<div class="app-h1" style="font-size:36px">Code of conduct</div>
        <div class="btn2" data-hl="1:2" data-tap="1+0.8">Read the code of conduct</div>
        <div class="card" style="margin-top:16px;font-size:23px" data-hl="2:3">I’ve read the club’s code of conduct and I’ll follow it at training, at games and online.</div>
        <div class="btn" data-hl="2:3" data-tap="2+1.4">I agree</div>
        <div class="sec" data-cap="3">Accepted</div><div class="card" data-cap="3">2026 season · Mon 7 Dec</div>`), 'Today'), 400),
    captions: [
      'If the club asks for it in the app, every member accepts its code of conduct once a season. Your to-do list says **Accept the code of conduct**.',
      'Open it, and tap **Read the code of conduct**.',
      'Then tap **I agree** to accept the words shown.',
      'The club keeps your name, the date and the words as its record. When a new season starts, the to-do comes back.',
    ],
  },
  {
    name: 'Conflicts of interest',
    html: hdr('Each season', 'Conflicts of interest', role('casey')) + flag('Coaches and committee, if your club keeps the registers', 0) + body(phone(
      scr(`${back('Today')}<div class="app-h1" style="font-size:34px">Conflicts of interest</div>
        <div class="lbl">This season</div><div data-hl="1:3" style="border-radius:16px;margin:0 0 14px"><span class="pill">No conflicts of interest</span><span class="pill on" data-tap="2+0.6">A conflict to declare</span></div>
        <div class="lbl">The conflict</div><div class="inp" style="min-height:120px" data-hl="2:3"><span data-type="2+1.2">My daughter is trialling for my team. Alex assesses her.</span></div><div class="mini" style="margin-top:8px">The committee and admins read this. Say how it’s managed if you know, such as stepping out of that team’s selection.</div>
        <div class="btn" data-hl="3:4" data-tap="3+0.8">Declare</div>`), 'Today'), 400),
    captions: [
      'If the club keeps its registers in HQ, every coach and committee member declares any conflict of interest each season. The to-do stays until you do, even if you have none.',
      'A conflict is anything that could affect, or look like it affects, a decision you make for the club. Choose **No conflicts of interest**…',
      '…or **A conflict to declare**, and say what it is and how it’s managed.',
      'Tap **Declare**. You can change it during the season from the same screen.',
      'The committee and admins read what you declare. Other coaches, athletes and parents don’t. Declaring a conflict doesn’t stop you coaching.',
    ],
  },
  end(['Do the course, then <b>Add a certificate</b>', 'Accept the code of conduct once a season', 'Declare conflicts, even if you have none'], ''),
];
