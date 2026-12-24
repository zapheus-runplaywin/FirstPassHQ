SERIES.label = 'For athletes';
const SCENES = [
  title(1, 'Getting<br>started', 'Install, sign in,<br>and ask to join',
    'How to get into HQ for the first time: install it, sign in, and ask to join your club.'),
  {
    name: 'Find your club',
    html: hdr('Step 1', 'Find your club', role('jordan')) + body(phone(
      scr(`<div style="padding-top:60px"><div class="app-h1" style="font-size:40px">Find your club</div><div class="app-sub">Enter the code your club gave you. A club’s QR code or link fills it in for you.</div>
        <div class="lbl">Club code</div><div class="inp" style="letter-spacing:.2em"><span data-type="1+0.3">BAYSIDE</span></div>
        <div class="card" data-cap="1+2" style="margin-top:16px;font-size:23px">Bayside Netball Club</div>
        <div class="btn" data-tap="2+0.4">Continue to Bayside Netball Club</div></div>`), '', 'left:220px; top:5px;').replace(/<div class="tabs">[\s\S]*?<\/div><\/div>$/, '</div>'), 400),
    captions: [
      'Your club sends you a link to install **FirstPass HQ**. On iPhone it comes through TestFlight.',
      'The first time it opens, type your **club code**, and check the club’s name that appears.',
      'Tap **Continue**. A QR code or invite link from your club does this for you.',
    ],
  },
  {
    name: 'Sign in',
    html: hdr('Step 2', 'Sign in', role('jordan')) + body(phone(
      scr(`<div style="padding-top:220px;text-align:center"><div class="app-h1" style="font-size:40px">Sign in or join</div>
        <div class="btn2" style="background:#fff;color:#000" data-hl="1:2"> Continue with Apple</div>
        <div class="btn2" style="background:#fff;color:#000" data-hl="0+0.5:1"><b style="color:#4285F4">G</b>  Continue with Google</div></div>`), '', 'left:220px; top:5px;').replace(/<div class="tabs">[\s\S]*?<\/div><\/div>$/, '</div>'), 400),
    captions: [
      'Sign in with an account you already have. On Android, tap **Continue with Google**.',
      'On iPhone you can also use **Continue with Apple**.',
      'Use the same one every time, or the club sees two different people.',
    ],
  },
  {
    name: 'Ask to join',
    html: hdr('Step 3', 'Ask to join', role('jordan')) + body(phone(
      scr(`<div class="bar" style="margin:0 0 20px"><i style="width:20%"></i></div><div class="app-h1" style="font-size:38px">About you</div>
        <div class="lbl">Your name</div><div class="inp">Jordan Lee</div><div class="lbl">Date of birth</div><div class="inp" data-hl="0+0.8:1">14/03/2010</div>
        <div class="btn" style="margin-top:24px">Next</div>`) +
      scr(`<div class="bar" style="margin:0 0 20px"><i style="width:40%"></i></div><div class="app-h1" style="font-size:38px">Your role</div>
        <div class="mini" style="margin-bottom:12px">Choose the one that best describes you. A club admin can add other roles later.</div>
        <div class="card" style="border:2px solid var(--app-accent)" data-hl="1:2"><b>Athlete</b><div class="k" style="font-size:21px">You play or train with the club.</div></div>
        <div class="card"><b>Guardian</b><div class="k" style="font-size:21px">A parent or guardian of an athlete under 18.</div></div>
        <div class="card"><b>Coach</b><div class="k" style="font-size:21px">A head coach or assistant coach.</div></div>
        <div class="btn">Next</div>`, 'data-cap="1"') +
      scr(`<div class="bar" style="margin:0 0 20px"><i style="width:60%"></i></div><div class="app-h1" style="font-size:38px">Your squad</div>
        <div class="lbl">Squad</div><span class="pill on">17 & Under Squad</span><span class="pill">Open Squad</span>
        <div class="mini">Choose the squad you’re in this season. Not sure yet? Leave it, and a club admin places you.</div>
        <div class="lbl" data-hl="2:3">Parent or guardian’s email</div><div class="inp" data-hl="2:3">logan.lee@example.com</div>
        <div class="btn" data-tap="3+1">Next</div>`, 'data-cap="1+3"'), '', 'left:220px; top:5px;').replace(/<div class="tabs">[\s\S]*?<\/div><\/div>$/, '</div>'), 400),
    captions: [
      'Tap **Request to join**. It’s a few short steps. First your name and date of birth. You must be 13 or over.',
      'Choose **Athlete**, and your squad. Not sure? Leave it, and an admin places you.',
      'Under 18? Add your **parent or guardian’s email**: the one they’ll sign in with.',
      'Add your PlayHQ email if it’s different, and the club password if your club has one. Then **Send request**.',
    ],
  },
  {
    name: 'Waiting',
    html: hdr('Step 4', 'Wait for approval', role('jordan') + role('logan')) + body(phone(
      scr(`<div class="app-h1" style="font-size:38px">Waiting for your parent or guardian</div>
        <div class="card" style="text-align:center" data-hl="1:2"><div class="k">Your link code</div><div style="font-size:54px;font-weight:800;letter-spacing:.1em;margin:10px 0">7KQ-4MD</div>
          <div class="row" style="gap:10px"><div class="btn" style="flex:1;margin:0" data-tap="1+1.5">Share code</div><div class="btn2" style="flex:1;margin:0">Copy code</div></div></div>
        <div class="mini" style="margin-top:16px">If anything worries you, these people can help:</div><div class="card" style="font-size:21px"><div class="row"><b>If a child is in danger now</b><span class="btn" style="margin:0;padding:8px 16px;font-size:20px;white-space:nowrap">Call 000</span></div><div>Child Safety Officer: Jo</div><div>Complaints Manager: Robin</div><div>Kids Helpline · <span style="color:var(--app-accent)">1800 55 1800</span></div></div>`), '', 'left:220px; top:5px;').replace(/<div class="tabs">[\s\S]*?<\/div><\/div>$/, '</div>'), 400),
    captions: [
      'An admin checks your request against the club’s PlayHQ registrations, and adds you to your squad.',
      'Under 18? You get a **link code**. Tap **Share code** to send it to your parent or guardian.',
      'They join as a parent or guardian, and enter your code. Each code works once, for 7 days.',
      'Your app opens once an admin has approved you and linked a verified parent or guardian.',
    ],
  },
  end(['Type your club code', 'Sign in with Google or Apple, the same one every time', 'Under 18? Share your link code with a parent'], 'Today and your tabs'),
];
