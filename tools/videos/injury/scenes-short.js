// Short cut for athletes and parents. Reuses the helpers in scenes.js and
// replaces its scene list.
SCENES.length = 0;
SCENES.push(
  // 0 ─ Title
  {
    name: 'Title',
    lead: 1.4,
    html: `
      <div class="center" style="top:680px; width:900px; text-align:center">
        <img src="../source/assets/firstpass-hq-dark.svg" style="width:600px" data-cap="0-1.1" data-move="none">
        <div style="font-weight:900; font-style:italic; font-size:100px; line-height:1; margin-top:100px; letter-spacing:-2px" data-cap="0-0.6">Injured?</div>
        <div style="font-size:40px; color:#CBD5E1; margin-top:36px; line-height:1.35" data-cap="0-0.2">How it works in HQ,<br>for <span style="color:var(--app-accent);font-weight:700">athletes and parents</span></div>
      </div>`,
    captions: ['Injured? Here’s how it works in FirstPass HQ, for athletes and parents.'],
  },
  // 1 ─ Report it
  {
    name: 'Report it',
    html: hdr('1 · Report it', 'Tell the club', role('jordan') + role('logan')) + stepper(0, 1) + `
      <div class="body">
        ${phone(
          scr(`<div class="app-h1">Team</div>
              <div class="card">My attendance</div>
              <div class="card row" data-tap="0+2.6" data-hl="0+1.4:0+2.6"><b>Injuries</b><span>›</span></div><div class="sec">My squads and teams</div><div class="card">17 & Under · Team</div>`) +
          scr(`<div class="app-back">‹ Injuries</div><div class="app-h1" style="font-size:40px">Report an injury</div>
              <div class="lbl">Where is the injury?</div><div class="inp"><span data-type="1+0.2">Left ankle</span></div>
              <div class="lbl">What happened?</div><div class="inp"><span data-type="1+1">Rolled it at a game</span></div>
              <div class="lbl">Expected back</div><div class="inp" data-hl="1+2.4:2">Sat 20 Dec</div>
              <div class="card row" style="margin-top:16px"><span>Possible concussion</span><span class="tg"></span></div>
              <div class="card row"><span>Seen a physio about it</span><span class="tg"></span></div>
              <div class="btn" data-tap="2-0.6">Report injury</div>`, 'data-cap="0+3.2"') +
          scr(`<div class="app-h1">Today</div><div class="app-sub">Hi Jordan</div><div class="sec">To do</div>
              <div class="card todo" data-hl="2+1:3"><span class="bang">!</span><span>Look at the injury Casey Coach logged for you</span></div>`, 'data-cap="2"'),
          'Team', 'Team', PH)}
      </div>`,
    captions: [
      'Athletes: open the **Team** tab, then **Injuries**. Parents: start from the **Family** tab.',
      'Tap **Report an injury**. Say where it hurts, what happened, and when you expect to be back.',
      'Hurt at training? A coach, manager or physio may log it for you. You and your parents are told straight away.',
    ],
  },
  // 2 ─ Consent
  {
    name: 'Consent for under 18s',
    html: hdr('Under 18s', 'Parents: give consent', role('logan')) + `
      <div class="body">
        ${phone(
          scr(`<div class="app-h1">Family</div><div class="app-sub">Your children</div>
              <div class="card" data-tap="1+0.8" data-hl="1+0.1:1+0.8"><div class="row"><b style="font-size:28px">Jordan Lee</b><span>›</span></div>
                <div class="todo" style="margin-top:8px"><span class="bang">!</span><span>Check-ins: yes · Injuries: no</span></div></div>`) +
          scr(`<div class="app-back">‹ Jordan Lee</div><div class="app-h1" style="font-size:40px">Consent</div>
              <div class="card" data-hl="1+1.8:2"><div class="row"><b>Injuries and health information</b><span class="tg" data-on="1+2.6"></span></div>
                <div class="k" style="font-size:22px;margin-top:8px">Lets Jordan’s coaches, physios and the committee see injuries, and medical and emergency details.</div></div>`, 'data-cap="1+1.3"'),
          'Family', 'Family', PH)}
      </div>`,
    captions: [
      'Under 18? A parent must give **consent for injuries**, or nobody can clear you to play.',
      'Parents: **Family** tab, tap your child’s card, then **Consent**.',
    ],
  },
  // 3 ─ While injured
  {
    name: 'While injured',
    html: hdr('2 · While injured', 'Keep it up to date', role('finley') + role('jordan')) + stepper(1, 2) + `
      <div class="body">
        ${phone(
          scr(`<div class="row"><div class="app-h1">Left ankle</div><span class="chip">Injured</span></div><div class="app-sub">Jordan Lee</div>
              <div class="card"><div class="row"><span class="k">Expected back</span><span>Sat 20 Dec</span></div>
              <div class="row" data-hl="0+0.8:1"><span class="k">Physio</span><span style="text-align:right">Confirmed by<br>Finley Physio</span></div></div>
              <div class="btn" data-tap="1+1.2" data-hl="1:1+1.2">Add physio update</div><div class="btn2">Ask for clearance</div>`) +
          scr(`<div class="app-h1" style="font-size:40px">Physio update</div>
              <div class="lbl">What did the physio say?</div><div class="inp" style="min-height:110px"><span data-type="1+2">Healing well. Start light running.</span></div>
              <div class="lbl">Physio report</div><div class="inp row" data-hl="2:3"><span>📄 physio-letter.pdf</span><span class="k">PDF</span></div>
              <div class="btn">Save update</div>`, 'data-cap="1+1.6"'),
          'Team', 'Team', PH)}
      </div>`,
    captions: [
      'The club physio confirms the injury and says when you should be back.',
      'As it heals, tap **Add physio update** to record what the physio said.',
      'Under 18s: attach the physio’s letter, never a photo of the injury itself.',
      'Still come to training to support the team. Attendance shows only **Injured** and your return date.',
    ],
  },
  // 4 ─ Getting cleared
  {
    name: 'Getting cleared',
    html: hdr('3 · Getting cleared', 'Back to play') + `
      <div class="body" style="top:380px">
        <div style="padding:0 60px; height:1080px; justify-content:center; display:flex; flex-direction:column; gap:28px">
          <div class="big-card" data-cap="0"><div class="row" style="justify-content:flex-start;gap:24px">${av('finley', 76)}<b>Your physio clears you</b></div>
            <div class="who" style="margin-top:14px">You’re <b style="color:#4ADE80">cleared to play</b> straight away.</div></div>
          <div style="text-align:center;font-weight:800;color:#CBD5E1;font-size:32px" data-cap="1">or</div>
          <div class="big-card" data-cap="1"><div class="row" style="justify-content:flex-start;gap:24px">${av('jordan', 76)}<b>You tap <span style="color:var(--app-accent)">Ask for clearance</span></b></div>
            <div class="who" style="margin-top:14px">Attach proof, like a physio’s letter. A coach or physio endorses it.</div></div>
          <div class="big-card" data-cap="2" style="border:3px solid #4ADE80"><div class="row" style="justify-content:flex-start;gap:24px">${av('morgan', 76)}<b>Then it’s signed off</b></div>
            <div class="who" style="margin-top:14px">HQ checks a physio’s clearance, or the committee signs off.</div></div>
        </div>
      </div>`,
    captions: [
      'Fit again? Your physio can clear you to play, and you’re cleared straight away.',
      'Or tap **Ask for clearance** and attach proof, like a physio’s letter. A coach or physio endorses it.',
      'Then it’s signed off for the record: HQ checks a physio’s clearance, and the committee signs off the rest.',
    ],
  },
  // 5 ─ Concussion + privacy
  {
    name: 'Concussion and privacy',
    html: hdr('Good to know', 'Two more things') + `
      <div class="body" style="top:380px">
        <div style="padding:0 60px; height:1080px; justify-content:center; display:flex; flex-direction:column; gap:28px">
          <div class="big-card" style="background:#F75C03;color:#0F172A;text-align:center;font-weight:900;font-style:italic;font-size:50px" data-cap="0">Knock to the head?<br>If in doubt, sit them out</div>
          <div class="big-card" data-cap="0+1.5"><span style="font-size:34px">See a doctor. No clearance for 21 days (12 in some elite programs), and a doctor’s clearance is needed.</span></div>
          <div class="big-card" data-cap="1"><div style="font-weight:800;color:#4ADE80;margin-bottom:10px">🔒 Your injury is private</div><span class="who">You, your parents, your coaches and physios, the committee and admins. Teammates and other parents see nothing.</span></div>
        </div>
      </div>`,
    captions: [
      'Knock to the head? **If in doubt, sit them out.** See a doctor. Clearance waits at least 12 days, usually 21, and needs a doctor’s clearance.',
      'Your injury is private. Teammates and other parents never see it.',
    ],
  },
  // 6 ─ Close
  {
    name: 'Questions',
    tail: 2.2,
    html: `
      <div class="center" style="top:700px; width:900px; text-align:center">
        <div style="font-weight:900; font-style:italic; font-size:80px; line-height:1.05; letter-spacing:-1px" data-cap="0-0.4">Questions?</div>
        <div style="font-size:40px; color:#CBD5E1; margin-top:30px; line-height:1.4" data-cap="0">Ask your coach<br>or a club admin.</div>
        <div class="big-card" style="margin-top:70px; font-size:36px" data-cap="0+1">The full guide is in HQ:<br>tap your <b style="color:var(--app-accent)">name</b> on Today,<br>then <b style="color:var(--app-accent)">Help</b></div>
        <img src="../source/assets/firstpass-hq-dark.svg" style="width:560px; margin-top:120px" data-cap="0+1.6" data-move="none">
      </div>`,
    captions: ['Questions? Ask your coach. The full guide is in HQ: tap your name on **Today**, then **Help**.'],
  },
);
