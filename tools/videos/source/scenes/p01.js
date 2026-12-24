SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const childRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const SCENES = [
  title(1, 'Getting<br>started', 'Join, link your child,<br>and get verified',
    'How to join HQ as a parent or guardian, link your child, and get verified.'),
  {
    name: 'Sign in',
    html: hdr('Step 1', 'Install and sign in', role('logan')) + body(phone(
      scr(`<div style="padding-top:60px"><div class="app-h1" style="font-size:40px">Find your club</div><div class="lbl">Club code</div><div class="inp" style="letter-spacing:.2em"><span data-type="0+1">BAYSIDE</span></div>
        <div class="card" data-cap="1" style="margin-top:16px;font-size:23px">Bayside Netball Club</div>
        <div class="btn" style="margin-top:16px">Continue to Bayside Netball Club</div></div>`) +
      scr(`<div style="padding-top:220px;text-align:center"><div class="app-h1" style="font-size:40px">Sign in or join</div>
        <div class="btn2" style="background:#fff;color:#000;margin-top:40px" data-hl="2:3"><b style="color:#4285F4">G</b>  Continue with Google</div><div class="btn2" style="background:#fff;color:#000"> Continue with Apple</div></div>`, 'data-cap="2"'), '', 'left:220px; top:5px;').replace(/<div class="tabs">[\s\S]*?<\/div><\/div>$/, '</div>'), 400),
    captions: [
      'Install **FirstPass HQ** from the link your club sends you.',
      'Type your **club code**, and check the club’s name that appears.',
      'Sign in with your own Google account, or Apple on iPhone. Use the same one every time.',
    ],
  },
  {
    name: 'Ask to join',
    html: hdr('Step 2', 'Ask to join as Guardian', role('logan') + role('jordan')) + body(phone(
      scr(`<div class="bar" style="margin:0 0 20px"><i style="width:60%"></i></div><div class="mini">Step 3 of 5</div><div class="app-h1" style="font-size:38px">Your child</div>
        <div class="lbl">Will your child use the app?</div><span class="pill on" data-hl="1:2">Yes, they’ll ask to join</span><span class="pill">No, they won’t use the app</span>
        <div class="lbl">Your child’s link code</div><div class="inp" style="letter-spacing:.1em" data-hl="2:3"><span data-type="2+0.5">7KQ-4MD</span></div>
        <div class="mini" style="margin-top:10px">Your child under 18 sees this code in their app when they ask to join. If they haven’t yet, leave it blank and enter it later.</div>
        <div class="btn" data-tap="3+0.5">Next</div>`), '', 'left:220px; top:5px;').replace(/<div class="tabs">[\s\S]*?<\/div><\/div>$/, '</div>'), 400),
    captions: [
      'Tap **Request to join** and choose **Guardian**. Give the email you used to register your child with PlayHQ.',
      'Your child joins first. Their app shows them a 6-letter **link code** to share with you.',
      'Type it under **Your child’s link code**. Haven’t got it yet? Leave it blank and add it later.',
      'Finish the steps and send your request.',
    ],
  },
  {
    name: 'Getting verified',
    html: hdr('Step 3', 'Getting verified', role('logan') + role('admin')) + body(phone(
      scr(`<div class="me-row" style="margin-top:10px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Logan</div></div><span class="me-chev">›</span></div>
        <div class="card" style="border-left:6px solid var(--app-accent)" data-hl="1:2"><b>Confirm who you are</b><div class="k" style="font-size:21px">A club admin verifies you before linking you to your child, against PlayHQ, by sighting your ID, or with this code in person or over a channel they already trust. Never share it with anyone else.</div><div class="k" style="text-align:center;margin-top:10px">Your code</div><div style="font-size:54px;font-weight:800;letter-spacing:.15em;margin:4px 0 10px;text-align:center;color:var(--app-accent)">482 913</div></div>`), 'Today', undefined, 'Family'), 400),
    captions: [
      'A club admin checks who you are: against PlayHQ, by sighting your ID, or with a code.',
      'Until you’re verified, **Confirm who you are** at the top of **Today** shows a 6-digit code to give the admin.',
      'The admin checks you’re the parent of the child whose code you entered, and links you.',
      'Your child’s app stays locked until a verified parent or guardian is linked. You’re both told by a **Club safeguarding** message.',
    ],
  },
  {
    name: 'More children',
    html: hdr('Later', 'Another child?', role('logan')) + body(fam(
      scr(`<div class="row"><div class="app-h1">Family</div></div>
        ${childRow('Jordan Lee', 'Next: Training, today 6:00 pm')}
        ${childRow('Add another child', 'With their link code, or a child who won’t use the app', 'data-hl="0+0.5:1"')}`)), 400),
    captions: [
      'Got another child at the club? Tap **Add another child** at the end of the **Family** tab, and enter their code.',
      'An admin then links you to them too. A child can have more than one parent or guardian.',
    ],
  },
  end(['Join as <b>Guardian</b> with your child’s link code', 'An admin verifies you and links you', '<b>Add another child</b> in the Family tab'], 'The Family tab'),
];
