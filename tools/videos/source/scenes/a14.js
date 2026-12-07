SERIES.label = 'For athletes';
const SCENES = [
  title(14, 'Integrity training<br>and code of conduct', 'Courses and the club’s<br>code, done in the app',
    'How to complete integrity training, and accept the club’s code of conduct.'),
  {
    name: 'Integrity training',
    html: hdr('Integrity training', 'Do the course', role('jordan')) + flag('If your club has turned on Integrity training', 0) + body(phone(
      scr(`<div class="sec" style="margin-top:0">Needs you</div>${todo('Complete Safeguarding in Sport', 'Due Fri 18 Dec', 'data-hl="0+0.6:1"')}
        <div class="card" style="margin-top:20px"><b>Safeguarding in Sport</b><div class="k">Sports Integrity Australia · due Fri 18 Dec</div><div class="btn2" style="padding:14px" data-hl="1:2">Open the course</div><div class="btn" style="padding:14px" data-hl="2:3" data-tap="2+1">Add a certificate</div></div>`) +
      scr(`<div class="app-h1" style="font-size:36px">Add a certificate</div>
        <div class="lbl">Certificate achieved</div><div class="row tk on" style="justify-content:flex-start;gap:14px;font-size:23px"><span class="box">✓</span><span>Safeguarding in Sport</span></div>
        <div class="lbl">Completed on</div><div class="inp">Sat 5 Dec</div>
        <div class="lbl">Certificate</div><div class="inp">📄 certificate.pdf</div>
        <div class="btn" data-tap="3+0.4">Send for checking</div>`, 'data-cap="2+1.6"'), 'Today'), 430),
    captions: [
      'Your club may ask you to complete integrity training, such as Sports Integrity Australia’s courses, each season.',
      'Tap **Open the course** and do it on the provider’s website. Save the certificate at the end.',
      'Back in HQ, tap **Add a certificate**. Tick the course, choose the day, and attach the certificate.',
      'Tap **Send for checking**. It shows **Waiting to be checked** until the committee or an admin approves it.',
    ],
  },
  {
    name: 'Code of conduct',
    html: hdr('Code of conduct', 'Accept the code', role('jordan')) + flag('If your club asks for it in the app', 0) + body(phone(
      scr(`<div class="app-h1" style="font-size:36px">Code of conduct</div>
        <div class="btn2" data-hl="1:2">Read the code of conduct</div>
        <div class="card" style="font-size:24px;margin-top:20px">I’ve read the club’s code of conduct and I’ll follow it at training, at games and online.</div>
        <div class="btn" data-tap="2+0.4">I agree</div>`), 'Today'), 430),
    captions: [
      'Your club may ask you to accept its code of conduct once a season. Today says **Accept the code of conduct**.',
      'Open it and tap **Read the code of conduct**.',
      'Then tap **I agree** to accept the words shown.',
    ],
  },
  end(['Do the course, then <b>Add a certificate</b>', 'The club checks and approves it', 'Accept the code of conduct once a season'], 'Getting help'),
];
