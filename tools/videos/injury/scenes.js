// The video, scene by scene. Captions are the script; data-cap="N" makes a
// part appear with caption N (0-based), data-tap taps it, data-on switches it.
const PEOPLE = {
  jordan: { n: 'Jordan', r: 'Athlete, 16', c: '#2274A5', fg: '#fff' },
  logan: { n: 'Logan', r: 'Parent', c: '#F1C40F' },
  casey: { n: 'Casey', r: 'Coach', c: '#F75C03' },
  sam: { n: 'Sam', r: 'Team manager', c: '#CBD5E1' },
  finley: { n: 'Finley', r: 'Club physio', c: '#4ADE80' },
  morgan: { n: 'Morgan', r: 'Committee', c: '#FFFFFF' },
  admin: { n: 'Admins', r: 'Club admin', c: '#94A3B8' },
};
const av = (k, size) => {
  const p = PEOPLE[k];
  const s = size ? `width:${size}px;height:${size}px;font-size:${size * 0.45}px;` : '';
  return `<span class="av" style="background:${p.c};color:${p.fg || '#0F172A'};${s}">${p.n[0]}</span>`;
};
const role = (k, attrs = '') => {
  const p = PEOPLE[k];
  return `<span class="role" ${attrs}>${av(k)}${p.n} <small>${p.r}</small></span>`;
};
const hdr = (tag, title, roles = '') =>
  `<div class="hdr"><div class="tag">${tag}</div><div class="title">${title}</div><div class="roles">${roles}</div></div>`;
const STEP_NAMES = ['Reported', 'Asked for', 'Endorsed', 'Accepted'];
// done = number of steps done; now = the step being worked on (1-based)
const stepper = (done, now, attrs = '') =>
  `<div class="stepper" ${attrs}>${STEP_NAMES.map((n, i) =>
    `<div class="st ${i < done ? 'done' : i + 1 === now ? 'now' : ''}"><div class="bar"></div>${i + 1}. ${n}</div>`).join('')}</div>`;

const ICON = {
  Today: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
  Calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  Messages: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  Team: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 8M22 21v-1a6 6 0 0 0-4-5.6"/>',
  Family: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
  Club: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  Me: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/>',
};
const tabs = (hub, on) =>
  `<div class="tabs">${['Today', 'Calendar', 'Messages', hub].map((t) =>
    `<div class="${t === on ? 'on' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[t]}</svg>${t}</div>`).join('')}</div>`;
// A phone; screens are layered .screen divs that fade in turn.
const phone = (screens, hub, on, style = '') =>
  `<div class="phone" style="${style}"><div class="sb"><span>9:41</span><span>●●● ▮</span></div>${screens}${tabs(hub, on)}</div>`;
const scr = (inner, attrs = '') => `<div class="screen" ${attrs}>${inner}</div>`;
const PH = 'left:220px; top:5px;';
const steps = (rows, head = 'Getting cleared to play', count = '') =>
  `<div class="card steps"><div class="row" style="font-weight:700;margin-bottom:6px"><span>${head}</span><span style="font-weight:400;color:var(--app-muted)">${count}</span></div>${rows}</div>`;

const SCENES = [
  // 0 ─ Title
  {
    name: 'Title',
    lead: 1.6,
    html: `
      <div class="center" style="top:640px; width:900px; text-align:center">
        <img src="../source/assets/firstpass-hq-dark.svg" style="width:640px" data-cap="0-1.2" data-move="none">
        <div style="font-weight:900; font-style:italic; font-size:104px; line-height:1; margin-top:110px; letter-spacing:-2px" data-cap="0-0.6">Injuries<br>in HQ</div>
        <div style="font-size:40px; color:#CBD5E1; margin-top:36px; line-height:1.35" data-cap="0-0.2">From reporting an injury<br>to being <span style="color:#4ADE80;font-weight:700">cleared to play</span></div>
        <div style="margin-top:80px; font-size:30px; color:#CBD5E1; font-weight:600" data-cap="1">Sound on, or just read along.</div>
      </div>`,
    captions: [
      'How injuries work in FirstPass HQ, from the moment one happens to being **cleared to play**.',
      'Sound on, or just read along.',
    ],
  },
  // 1 ─ Cast
  {
    name: 'Who is involved',
    html: hdr('Before we start', 'Who’s involved') + `
      <div class="body" style="top:330px">
        <div style="padding:0 60px; height:1080px; justify-content:center; display:flex; flex-direction:column; gap:22px">
          ${[['jordan', 1, 'Plays in the 17 & Under team'], ['logan', '1+1', 'Jordan’s parent'], ['casey', 2, 'Coaches Jordan’s team'], ['sam', '2+1', 'Manages Jordan’s team'],
            ['finley', 3, 'Looks after the athletes’ injuries'], ['morgan', '3+1', 'Signs off returns to play'], ['admin', 4, 'Run the club’s settings and reports']]
            .map(([k, c, w]) => `<div class="big-card row" style="justify-content:flex-start;gap:28px;padding:22px 30px" data-cap="${c}">${av(k, 84)}<div><div style="font-weight:800">${PEOPLE[k].n} <span style="font-weight:400;color:#CBD5E1">· ${PEOPLE[k].r}</span></div><div class="who">${w}</div></div></div>`).join('')}
        </div>
      </div>`,
    captions: [
      'Meet the people in this story.',
      '**Jordan**, 16, plays in the 17 & Under team. **Logan** is Jordan’s parent.',
      '**Casey** coaches the team, and **Sam** manages it.',
      '**Finley** is the club physio, and **Morgan** is on the committee.',
      'The club’s **admins** run its settings and reports.',
    ],
  },
  // 2 ─ The four steps
  {
    name: 'The four steps',
    html: hdr('The big picture', 'Every injury follows<br>four steps') + `
      <div class="body" style="top:420px">
        <div style="padding:0 60px; height:1080px; justify-content:center; display:flex; flex-direction:column; gap:26px">
          ${[['1', 'Injury reported', 'by the athlete, a parent, or team staff', '#2274A5'],
            ['2', 'Clearance asked for', 'with proof, such as a physio’s letter', '#F75C03'],
            ['3', 'Endorsed by a coach or physio', 'they check the athlete is ready', 'var(--app-accent)'],
            ['4', 'Accepted by the committee', 'the second sign-off', '#4ADE80']]
            .map(([n, t, w, c], i) => `<div class="big-card row" style="justify-content:flex-start;gap:30px" data-cap="${['1', '1+2', '2', '2+2'][i]}"><div class="num" style="background:${c};color:#0F172A">${n}</div><div><div style="font-weight:800">${t}</div><div class="who">${w}</div></div></div>`).join('')}
          <div style="text-align:center;font-size:36px;font-weight:800;margin-top:18px;color:#4ADE80" data-cap="3">Two people sign off every return to play</div>
        </div>
      </div>`,
    captions: [
      'Every injury follows the same four steps.',
      '**1.** It’s reported. **2.** Clearance is asked for, with proof.',
      '**3.** A coach or physio endorses it. **4.** The committee accepts it.',
      'So two people sign off every return to play.',
    ],
  },
  // 3 ─ Coach logs at training
  {
    name: 'A coach logs an injury',
    html: hdr('Step 1 · Reporting', 'Hurt at training', role('casey')) + stepper(0, 1) + `
      <div class="body">
        ${phone(
          scr(`<div class="app-h1">Team</div>
              <div class="row" style="gap:14px;margin-top:20px">
                <div class="card" style="flex:1" data-tap="1+1.2" data-hl="1+0.3:1+1.2"><b>Injuries</b><div style="font-weight:800;font-size:52px;margin:6px 0">1</div><div class="k">current injury</div></div>
                <div class="card" style="flex:1"><b>Check-ins</b><div style="font-weight:800;font-size:52px;margin:6px 0">11/12</div><div class="k">checked in today</div></div>
              </div>
              <div class="sec">My squads and teams</div><div class="card"><b>17 & Under</b><div class="k">Team · Coach</div></div>`) +
          scr(`<div class="app-h1">Injuries</div><div class="app-sub">Your athletes’ current injuries</div>
              <div class="btn" data-tap="1+3.2">Log an injury</div>
              <div class="sec">Injured athletes</div><div class="card"><b>Priya Shah</b><div class="k">Right knee · back Sat 13 Dec</div></div>`, 'data-cap="1+2"') +
          scr(`<div class="app-back">‹ Injuries</div><div class="app-h1" style="font-size:40px">Log an injury</div>
              <div class="lbl">Athlete</div><div class="inp" data-hl="2:2+2.5">Jordan Lee</div>
              <div class="lbl">Where is the injury?</div><div class="inp"><span data-type="2+1.5">Left ankle</span></div>
              <div class="lbl">What happened?</div><div class="inp" style="min-height:120px"><span data-type="2+3">Rolled it landing at training. Iced and strapped.</span></div>
              <div class="lbl">When</div><div class="inp">Today</div>
              <div class="card row" style="margin-top:16px"><span>Possible concussion</span><span class="tg"></span></div>
              <div class="btn" data-tap="3+0.5">Log injury</div>`, 'data-cap="1+4"') +
          scr(`<div style="text-align:center;padding-top:200px"><div style="width:120px;height:120px;border-radius:50%;background:#4ADE80;color:#000;font-size:70px;font-weight:800;display:grid;place-items:center;margin:0 auto">✓</div>
              <div class="app-h1" style="margin-top:30px">Injury logged</div><div class="app-sub" style="padding:0 20px">Jordan and their parents have been told.</div></div>`, 'data-cap="3+1.3"'),
          'Team', 'Team', PH)}
      </div>`,
    captions: [
      'Jordan rolls an ankle at training. Coach Casey logs it there and then.',
      'In the **Team** tab, Casey taps **Injuries**, then **Log an injury**.',
      'Casey picks Jordan, then says where it hurts and what happened.',
      'Then taps **Log injury**. Managers and physios can log injuries too.',
    ],
  },
  // 4 ─ Athlete and parent told
  {
    name: 'Athlete and parent are told',
    html: hdr('Step 1 · Reporting', 'Jordan and Logan<br>are told', role('jordan') + role('logan')) + `
      <div class="body" style="top:420px">
        ${[['jordan', 'Team', 30], ['logan', 'Family', 560]].map(([k, hub, x], i) => phone(
          scr(`<div class="app-h1">Today</div><div class="app-sub">Hi ${PEOPLE[k].n}</div>
              <div class="sec">To do</div>
              <div class="card todo" style="color:#fff" data-cap="0+0.8" data-hl="0+1.4:1"><span class="bang">!</span><span>Look at the injury Casey Coach logged for ${i ? 'Jordan' : 'you'}</span></div>
              <div class="card"><b>Training</b><div class="k">Thu 6:00 PM · Main courts</div></div>`),
          hub, 'Today', `left:${x}px; top:0; transform: scale(.76); transform-origin: top left;`)).join('')}
      </div>`,
    captions: [
      'Jordan and Logan are told straight away, on their to-do lists.',
      'From here it’s Jordan’s injury record, and Logan can help keep it up to date.',
    ],
  },
  // 5 ─ Reporting yourself
  {
    name: 'Reporting an injury yourself',
    html: hdr('Step 1 · Reporting', 'Or report it yourself', role('jordan') + role('logan')) + stepper(0, 1) + `
      <div class="body">
        ${phone(
          scr(`<div class="app-h1">Team</div>
              <div class="card">My attendance</div>
              <div class="card row" data-tap="1+0.8" data-hl="1+0.2:1+1"><b>Injuries</b><span>›</span></div><div class="sec">My squads and teams</div><div class="card">17 & Under · Team</div>`) +
          scr(`<div class="app-back">‹ Injuries</div><div class="app-h1" style="font-size:40px">Report an injury</div>
              <div class="lbl">Where is the injury?</div><div class="inp"><span data-type="2+0.3">Left ankle</span></div>
              <div class="lbl">What happened?</div><div class="inp"><span data-type="2+1.2">Rolled it at a game</span></div>
              <div class="lbl">Restrictions</div><div class="inp" data-hl="2+2.4:2+4"><span data-type="2+2.6">No jumping</span></div>
              <div class="lbl">Expected back</div><div class="inp" data-hl="2+4:3">Sat 20 Dec</div>
              <div class="card row" style="margin-top:16px" data-hl="3:4"><span>Possible concussion</span><span class="tg"></span></div>`, 'data-cap="1+2"') +
          scr(`<div class="card row"><span>Possible concussion</span><span class="tg"></span></div>
              <div class="card row" data-hl="4+0.4:5"><span>Seen a physio about it</span><span class="tg" data-on="4+1"></span></div>
              <div data-cap="4+1.4"><div class="lbl">Who did they see?</div><span class="pill">The club’s or team’s physio</span><br><span class="pill" data-on="4+2.2">Someone else</span>
              <div class="lbl">Their name</div><div class="inp"><span data-type="4+2.8">Jo Mitchell</span></div>
              <div class="lbl">Practice</div><div class="inp"><span data-type="4+3.6">Northside Sports Physio</span></div></div>
              <div class="btn" data-tap="5+0.5">Report injury</div>`, 'data-cap="4"'),
          'Team', 'Team', PH)}
      </div>`,
    captions: [
      'Hurt away from training? Report it yourself.',
      'Athletes: open the **Team** tab, then **Injuries**, **Report an injury**. Parents start from the **Family** tab.',
      'Say where it hurts, what happened, any restrictions, and when you expect to be back.',
      'Could it be a concussion? Switch on **Possible concussion**.',
      'Seen a physio? Switch on **Seen a physio about it** and say who.',
      'Then tap **Report injury**.',
    ],
  },
  // 6 ─ Consent for under 18s
  {
    name: 'Consent for under 18s',
    html: hdr('Under 18s', 'Parents: give consent', role('logan')) + `
      <div class="body">
        ${phone(
          scr(`<div class="app-h1">Family</div><div class="app-sub">Your children</div>
              <div class="card" data-tap="1+0.9" data-hl="1+0.2:1+0.9"><div class="row"><b style="font-size:28px">Jordan Lee</b><span>›</span></div>
                <div class="todo" style="margin-top:8px"><span class="bang">!</span><span>Check-ins: yes · Injuries: no</span></div>
                <div class="k" style="margin-top:6px">Current injury: Left ankle</div></div>
              <div class="sec">Injuries</div><div class="card">Jordan Lee · Left ankle</div>`) +
          scr(`<div class="app-back">‹ Family</div><div class="app-h1" style="font-size:40px">Jordan Lee</div>
              ${['Attendance', 'Game goals', 'Check-ins', 'Injuries'].map((r) => `<div class="card row"><span>${r}</span><span>›</span></div>`).join('')}
              <div class="card row" data-tap="1+2.6" data-hl="1+1.8:1+2.6"><span><b>Consent</b><div class="todo" style="font-size:22px"><span class="bang" style="width:26px;height:26px;font-size:16px">!</span>Check-ins: yes · Injuries: no</div></span><span>›</span></div>
              <div class="card row"><span>Medical and emergency</span><span>›</span></div>`, 'data-cap="1+1.4"') +
          scr(`<div class="app-back">‹ Jordan Lee</div><div class="app-h1" style="font-size:40px">Consent</div>
              <div class="card" data-hl="1+3.6:2+2.5"><div class="row"><b>Injuries and health information</b><span class="tg" data-on="2+0.3"></span></div>
                <div class="k" style="font-size:22px;margin-top:8px">Lets Jordan’s coaches, physios and the committee see injuries, and medical and emergency details.</div></div>
              <div class="card"><div class="row"><b>Daily check-ins</b><span class="tg on"></span></div></div>`, 'data-cap="1+3.1"'),
          'Family', 'Family', PH)}
      </div>`,
    captions: [
      'Jordan is under 18, so coaches, physios and the committee see the injury only after a parent gives **consent for injuries**.',
      'Logan opens the **Family** tab, taps Jordan’s card, then **Consent**.',
      'Without consent, nobody can clear Jordan to play. Parents, please give it early.',
    ],
  },
  // 7 ─ Physio confirms
  {
    name: 'The physio confirms the injury',
    html: hdr('Step 1 · The physio', 'The physio confirms it', role('finley')) + stepper(1, 0) + `
      <div class="body">
        ${phone(
          scr(`<div class="app-h1">Today</div><div class="app-sub">Hi Finley</div><div class="sec">To do</div>
              <div class="card todo" data-hl="0+0.5:1" data-tap="1+0.4"><span class="bang">!</span><span>Confirm Jordan Lee’s injury</span></div>`) +
          scr(`<div class="row"><div class="app-h1">Left ankle</div><span class="chip">Injured</span></div><div class="app-sub">Jordan Lee</div>
              <div class="card"><div class="row"><span class="k">Restrictions</span><span>No jumping</span></div><div class="row"><span class="k">Physio</span><span>Waiting for a physio</span></div></div>
              <div class="btn" data-tap="1+2.6">Confirm injury</div>`, 'data-cap="1+1"') +
          scr(`<div class="app-h1" style="font-size:40px">Confirm the injury</div>
              <div class="lbl">Your assessment (optional)</div><div class="inp" style="min-height:120px"><span data-type="2+0.3">Seen at training: mild sprain, no swelling.</span></div>
              <div class="lbl">Expected back</div>
              <span class="pill">1 week</span><span class="pill" data-on="2+3">2 weeks</span><span class="pill">4 weeks</span><span class="pill">6 weeks</span>
              <div class="btn" data-tap="2+4.2">Confirm</div>`, 'data-cap="2"') +
          scr(`<div class="row"><div class="app-h1">Left ankle</div><span class="chip">Injured</span></div><div class="app-sub">Jordan Lee</div>
              <div class="card"><div class="row"><span class="k">Expected back</span><span>Sat 20 Dec</span></div>
              <div class="row" data-hl="3+0.3:4"><span class="k">Physio</span><span style="text-align:right">Confirmed by<br>Finley Physio</span></div></div>
              <div class="sec">History</div><div class="hist"><b>Finley Physio (physio)</b> confirmed the injury: Seen at training: mild sprain, no swelling. Expected back in 2 weeks.</div>`, 'data-cap="3"'),
          'Team', 'Today', PH)}
      </div>`,
    captions: [
      'Finley, the physio, gets a to-do: **Confirm Jordan Lee’s injury**. The phone alert never names the injury.',
      'Finley checks the ankle, often at training, and taps **Confirm injury**.',
      'Finley adds an assessment and when Jordan should be back. Here, 2 weeks.',
      'The injury now shows who confirmed it. Everyone who sees the injury can read the notes.',
    ],
  },
  // 8 ─ While injured: updates
  {
    name: 'While injured',
    html: hdr('While injured', 'One place for everything', role('jordan') + role('logan')) + stepper(1, 2) + `
      <div class="body">
        ${phone(
          scr(`<div class="row"><div class="app-h1">Left ankle</div><span class="chip">Injured</span></div><div class="app-sub">Jordan Lee</div>
              ${steps(`<div class="s"><span>1. Injury reported</span><span class="d">✓ Done</span></div>
                <div class="s next"><span>2. Clearance asked for</span><span class="y">Your turn</span></div>
                <div class="s"><span>3. Endorsed by a coach or physio</span></div><div class="s"><span>4. Accepted by the committee</span></div>`, 'Getting cleared to play', '1 of 4 done').replace('class="card steps"', 'class="card steps" data-hl="1:2"')}
              <div class="btn" data-tap="2+1.2" data-hl="2:2+1.2">Add physio update</div><div class="btn2">Ask for clearance</div>`) +
          scr(`<div class="app-h1" style="font-size:40px">Physio update</div>
              <div class="lbl">What did the physio say?</div><div class="inp" style="min-height:110px"><span data-type="2+2.2">Healing well. Start light running.</span></div>
              <div class="lbl">Physio report</div><div class="inp row" data-hl="3:4"><span>📄 physio-letter.pdf</span><span class="k">PDF</span></div>
              <div class="card row" style="margin-top:16px" data-cap="3+1"><span style="font-size:22px">This is a photo of the letter</span><span class="tg"></span></div>
              <div class="btn">Save update</div>`, 'data-cap="2+1.8"') +
          scr(`<div class="sec">History</div>
              <div class="hist" data-hl="4+0.5:5"><b>Finley Physio (physio)</b>: Good range of movement. Continue strapping.</div>
              <div class="hist"><b>Logan Lee</b>: Healing well. Start light running. 📄 physio-letter.pdf</div>
              <div class="hist"><b>Finley Physio (physio)</b> confirmed the injury. Expected back in 2 weeks.</div>
              <div class="hist"><b>Casey Coach (coach)</b> logged the injury.</div>`, 'data-cap="4"'),
          'Family', 'Family', PH)}
      </div>`,
    captions: [
      'While Jordan heals, the injury page keeps everything in one place.',
      '**Getting cleared to play** shows the four steps and whose turn is next.',
      'Jordan or Logan tap **Add physio update** to record what the physio said.',
      'Under 18s: attach the physio’s letter, never a photo of the injury itself.',
      'Finley adds updates too, marked **(physio)**.',
    ],
  },
  // 9 ─ At training
  {
    name: 'At training while injured',
    html: hdr('While injured', 'Still part of the team', role('casey') + role('sam')) + `
      <div class="body">
        ${phone(
          scr(`<div class="app-back">‹ Attendance</div><div class="app-h1" style="font-size:40px">Thu training</div><div class="app-sub">17 & Under · 6:00 PM</div>
              <div class="card row"><div><b>Alex Nguyen</b></div><span class="pill on" style="margin:0">Present</span></div>
              <div class="card row" data-hl="1+0.3:2"><div><b>Jordan Lee</b><div style="color:#F28B82;font-size:22px">Injured, back Sat, Dec 20, 2026</div></div><span class="pill on" style="margin:0">Present</span></div>
              <div class="card row"><div><b>Bo Tran</b></div><span class="pill" style="margin:0">Away</span></div>`) +
          scr(`<div class="app-h1">Team</div><div class="sec">People</div>
              <div class="card row"><div><b>Alex Nguyen</b><div class="k">Athlete</div></div></div>
              <div class="card row" data-hl="2+0.4:2+5"><div><b>Jordan Lee</b><div class="k">Athlete</div></div><b><span class="bang" style="display:inline-grid;margin-right:8px">!</span>Injured</b></div>
              <div class="card row"><div><b>Bo Tran</b><div class="k">Athlete</div></div></div>`, 'data-cap="2"'),
          'Team', 'Team', PH)}
      </div>`,
    captions: [
      'Injured athletes still come to training to support the team.',
      'Whoever takes attendance sees **Injured** and the return date. Nothing else.',
      'Sam, the manager, sees just an **Injured** marker. Teammates and other parents see nothing.',
    ],
  },
  // 10 ─ Two ways
  {
    name: 'Two ways to be cleared',
    html: hdr('Getting cleared', 'Two ways back to play') + `
      <div class="body" style="top:380px">
        <div style="padding:0 60px; height:1080px; justify-content:center; display:flex; flex-direction:column; gap:30px">
          <div class="big-card" data-cap="1"><div class="row" style="justify-content:flex-start;gap:24px"><div class="num" style="background:#4ADE80;color:#0F172A">1</div><b>The physio clears Jordan</b></div>
            <div class="who" style="margin-top:14px">Finley taps <b style="color:var(--app-accent)">Clear to play</b>. Jordan is cleared straight away.</div></div>
          <div class="big-card" data-cap="2"><div class="row" style="justify-content:flex-start;gap:24px"><div class="num" style="background:var(--app-accent);color:#0F172A">2</div><b>Jordan asks for clearance</b></div>
            <div class="who" style="margin-top:14px">With proof. Then a coach or physio endorses it.</div></div>
          <div class="big-card" data-cap="3" style="border:3px solid #4ADE80"><div class="row" style="justify-content:flex-start;gap:24px">${av('morgan', 76)}<b>Either way, the committee signs off too</b></div></div>
        </div>
      </div>`,
    captions: [
      'When Jordan is fit again, there are two ways to be cleared.',
      '**Way 1:** the physio clears Jordan to play.',
      '**Way 2:** Jordan asks, and a coach or physio endorses it.',
      'Either way, a committee member signs off too.',
    ],
  },
  // 11 ─ Way 1: physio clears
  {
    name: 'Way 1: the physio clears',
    html: hdr('Way 1', 'The physio clears Jordan', role('finley')) + stepper(1, 3, 'data-hide="1+0.2"') + stepper(3, 4, 'data-cap="1+0.2" data-move="none"') + `
      <div class="body">
        ${phone(
          scr(`<div class="row"><div class="app-h1">Left ankle</div><span class="chip">Injured</span></div><div class="app-sub">Jordan Lee</div>
              <div class="card"><div class="row"><span class="k">Expected back</span><span>Sat 20 Dec</span></div><div class="row"><span class="k">Physio</span><span>Confirmed by Finley</span></div></div>
              <div class="btn">Add physio update</div><div class="btn2" data-tap="0+1.8" data-hl="0+0.6:0+1.8">Clear to play</div>`) +
          scr(`<div class="app-h1" style="font-size:40px">Clear to play</div>
              <div class="lbl">Your assessment</div><div class="inp" style="min-height:120px"><span data-type="0+2.8">Full strength and pain-free at training.</span></div>
              <div class="lbl">My report</div><div class="inp row"><span>📄 clearance-letter.pdf</span><span class="k">PDF</span></div>
              <div class="btn" data-tap="0+5.2">Clear to play</div>`, 'data-cap="0+2.4"') +
          scr(`<div class="row"><div class="app-h1">Left ankle</div><span class="chip ok" data-hl="1+0.4:2">Cleared to play</span></div><div class="app-sub">Jordan Lee</div>
              ${steps(`<div class="s"><span>1. Injury reported</span><span class="d">✓ Done</span></div>
                <div class="s"><span>2. Started by their physio</span><span class="d">✓ Done</span></div>
                <div class="s"><span>3. Cleared to play by their physio</span><span class="d">✓ Done</span></div>
                <div class="s"><span>4. Accepted for the record by HQ, after governance checks</span><span class="d">✓ Done</span></div>`, 'Getting cleared to play', '4 of 4 done').replace('class="card steps"', 'class="card steps" data-hl="2:3"')}`, 'data-cap="1"'),
          'Team', 'Team', PH)}
      </div>`,
    captions: [
      'Finley sees Jordan is fit, taps **Clear to play** and writes an assessment.',
      'Jordan is **cleared to play** straight away, so coaches and registers see it at once.',
      'HQ checks it at once: Jordan’s own physio, with a current check, the letter attached, and a parent’s consent. All pass, so HQ accepts it **for the record**. That’s step 4. If a check fails, the committee accepts it instead.',
    ],
  },
  // 12 ─ Way 2: athlete asks
  {
    name: 'Way 2: ask for clearance',
    html: hdr('Way 2', 'Jordan asks for clearance', role('jordan') + role('logan')) + stepper(1, 2, 'data-hide="1+1.4"') + stepper(2, 3, 'data-cap="1+1.4" data-move="none"') + `
      <div class="body">
        ${phone(
          scr(`<div class="row"><div class="app-h1">Left ankle</div><span class="chip">Injured</span></div><div class="app-sub">Jordan Lee</div>
              <div class="card"><div class="row"><span class="k">Expected back</span><span>Sat 20 Dec</span></div></div>
              <div class="btn">Add physio update</div><div class="btn2" data-tap="0+1.6" data-hl="0+0.6:0+1.6">Ask for clearance</div>`) +
          scr(`<div class="app-h1" style="font-size:40px">Ask for clearance</div>
              <div class="lbl">Proof of clearance</div><div class="inp row" data-hl="0+3:0+5.5"><span data-cap="0+3.4">📄 clearance-letter.pdf</span><span class="k">Required</span></div>
              <div class="lbl">Notes (optional)</div><div class="inp" style="min-height:100px"><span data-type="0+4.2">Back to full training this week.</span></div>
              <div class="btn" data-tap="1+0.5">Ask for clearance</div>`, 'data-cap="0+2.2"') +
          scr(`<div class="row"><div class="app-h1">Left ankle</div><span class="chip">Injured</span></div><div class="app-sub">Jordan Lee</div>
              ${steps(`<div class="s"><span>1. Injury reported</span><span class="d">✓ Done</span></div>
                <div class="s"><span>2. Clearance asked for</span><span class="d">✓ Done</span></div>
                <div class="s next"><span>3. Endorsed by a coach or physio</span></div>
                <div class="nx">Next: one of the athlete’s coaches or a physio endorses it.</div>
                <div class="s"><span>4. Accepted by the committee</span></div>`, 'Getting cleared to play', '2 of 4 done')}`, 'data-cap="1+1.2"'),
          'Team', 'Team', PH)}
      </div>`,
    captions: [
      'Or Jordan taps **Ask for clearance** and attaches proof, such as a physio’s letter. Proof is required.',
      'Tap **Ask for clearance**, and step 2 is done.',
      'Now it waits for one of Jordan’s coaches or physios.',
    ],
  },
  // 13 ─ Coach endorses
  {
    name: 'A coach or physio endorses',
    html: hdr('Way 2 · Step 3', 'The coach endorses it', role('casey')) + stepper(2, 3, 'data-hide="2+2.6"') + stepper(3, 4, 'data-cap="2+2.6" data-move="none"') + `
      <div class="body">
        ${phone(
          scr(`<div class="app-h1">Injuries</div>
              <div class="sec">Waiting for your sign-off</div>
              <div class="card" data-hl="0+0.6:1" data-tap="1-0.6"><div class="row"><b>Jordan Lee</b><span>›</span></div><div class="k">Left ankle</div>
              <div class="todo" style="margin-top:6px"><span class="bang">!</span>Waiting for your sign-off</div></div>
              <div class="sec">Injured athletes</div><div class="card"><b>Priya Shah</b><div class="k">Right knee</div></div>`) +
          scr(`<div class="row"><div class="app-h1">Left ankle</div><span class="chip">Injured</span></div><div class="app-sub">Jordan Lee</div>
              <div class="sec">History</div>
              <div class="hist row"><span><b>Jordan Lee</b> asked for clearance. 📄 clearance-letter.pdf</span><span style="color:var(--app-accent);font-weight:700" data-tap="1+0.8">View</span></div>
              <div class="btn" data-tap="2+2" data-hl="2+0.4:2+2">Endorse clearance</div><div class="btn2" data-hl="2+2.8:3">Send back</div>`, 'data-cap="1-0.1"') +
          scr(`<div class="doc"><b>Northside Sports Physio</b><br><br>To the club,<br><br>Jordan Lee has completed rehabilitation for a left ankle sprain and is fit to return to full training and games.<br><br>Jo Mitchell<br>Physiotherapist</div>
              <div class="k" style="text-align:center;margin-top:20px;font-size:21px">Pinch to zoom · no save or share</div>`, 'data-cap="1+1.4" data-hide="2+0.2"'),
          'Team', 'Team', PH)}
      </div>`,
    captions: [
      'Casey sees it under **Waiting for your sign-off**.',
      'Casey taps **View** to read the letter in the app. It can’t be downloaded, and every view is recorded.',
      '**Endorse clearance** passes it on. **Send back** says what needs fixing.',
      'If Finley endorses it instead, Jordan is cleared at once, like Way 1.',
    ],
  },
  // 14 ─ Committee accepts
  {
    name: 'The committee accepts',
    html: hdr('Step 4', 'The committee signs off', role('morgan')) + stepper(3, 4, 'data-hide="2+2.4"') + stepper(4, 0, 'data-cap="2+2.4" data-move="none"') + `
      <div class="body">
        ${phone(
          scr(`<div class="app-h1">Club</div>
              <div class="card"><div class="row"><b>People</b><span class="chip" style="border-color:var(--app-accent);color:var(--app-accent)">1</span></div>
              <div class="k" style="margin-top:6px">Check-ins · Attendance · <span style="color:#fff;font-weight:700" data-hl="0+0.5:1" data-tap="1-0.4">Injuries</span> · Surveys</div></div>
              <div class="card"><b>Safety and conduct</b></div><div class="card"><b>Season</b></div>`) +
          scr(`<div class="row"><div class="app-h1">Left ankle</div><span class="chip">Injured</span></div><div class="app-sub">Jordan Lee</div>
              <div class="sec">History</div>
              <div class="hist"><b>Casey Coach (coach)</b> endorsed the clearance: Trained fully on Tuesday.</div>
              <div class="hist"><b>Jordan Lee</b> asked for clearance. 📄 clearance-letter.pdf</div>
              <div class="btn" data-tap="2+1.4" data-hl="2+0.2:2+1.4">Accept clearance</div><div class="btn2">Send back</div>`, 'data-cap="1-0.2"') +
          scr(`<div class="row"><div class="app-h1">Left ankle</div><span class="chip ok" data-hl="2+2.6:3+1">Cleared to play</span></div><div class="app-sub">Jordan Lee</div>
              <div class="card"><div class="row"><span class="k">Cleared</span><span>Mon 22 Dec</span></div></div>
              <div class="sec">History</div>
              <div class="hist"><b>Morgan Lane (committee)</b> accepted the clearance.</div>
              <div class="hist"><b>Casey Coach (coach)</b> endorsed the clearance.</div>`, 'data-cap="2+2.2"'),
          'Club', 'Club', PH)}
      </div>`,
    captions: [
      'Morgan, on the committee, opens it from the **Club** tab, under **Injuries**.',
      'It must be someone other than whoever endorsed it, and for under 18s, someone cleared to work with children.',
      'Morgan checks the proof and taps **Accept clearance**. Jordan is **cleared to play**.',
      'If the physio already cleared Jordan and one of HQ’s checks didn’t pass, Morgan’s **Accept for the record** completes the paperwork.',
    ],
  },
  // 15 ─ Concussion
  {
    name: 'Concussion',
    html: hdr('Take extra care', 'Possible concussion') + `
      <div class="body" style="top:360px">
        <div style="padding:0 60px; height:1080px; justify-content:center; display:flex; flex-direction:column; gap:24px">
          <div class="big-card" style="background:#F75C03;color:#0F172A;text-align:center;font-weight:900;font-style:italic;font-size:54px" data-cap="0">If in doubt,<br>sit them out</div>
          ${[['🩺', 'See a doctor', 1], ['📅', 'No clearance for 21 days<span class="who" style="display:block">or 12, if the club runs an elite program and chose 12</span>', 2], ['📄', 'A doctor’s clearance is needed', 3], ['🧑‍⚕️', 'Only a physio endorses it, and only a physio can rule it out', '3+1.5']]
            .map(([i, t, c]) => `<div class="big-card row" style="justify-content:flex-start;gap:26px" data-cap="${c}"><span style="font-size:54px">${i}</span><b style="font-weight:700">${t}</b></div>`).join('')}
        </div>
      </div>`,
    captions: [
      '**If in doubt, sit them out.** A knock to the head, face or neck could be a concussion.',
      'Switch on **Possible concussion**, and the athlete sees a doctor.',
      'No clearance for 21 days, or 12 if the club runs an elite program and chose that.',
      'It needs a **doctor’s clearance**, and only a physio can endorse it or rule it out.',
    ],
  },
  // 16 ─ Fair rules
  {
    name: 'Keeping it fair',
    html: hdr('Keeping it fair', 'A few ground rules') + `
      <div class="body" style="top:380px">
        <div style="padding:0 60px; height:1080px; justify-content:center; display:flex; flex-direction:column; gap:28px">
          ${[['Nobody signs off their own clearance, or their own child’s', 0], ['Admins can accept clearances, but endorse one only as the athlete’s coach or physio', 1], ['Documents can’t be removed once sent, so the record can’t be changed later', 2]]
            .map(([t, c]) => `<div class="big-card row" style="justify-content:flex-start;gap:26px" data-cap="${c}"><div class="num" style="background:#2274A5;color:#fff;font-size:34px">✓</div><span>${t}</span></div>`).join('')}
        </div>
      </div>`,
    captions: [
      'Nobody signs off their own clearance, or their own child’s.',
      'Admins can accept clearances, but endorse one only as the athlete’s coach or physio.',
      'Documents can’t be removed once sent, so the record can’t be changed.',
    ],
  },
  // 17 ─ Privacy
  {
    name: 'Who sees an injury',
    html: hdr('Privacy', 'Who sees an injury') + `
      <div class="body" style="top:360px">
        <div style="padding:0 60px; height:1080px; justify-content:center; display:flex; flex-direction:column; gap:24px">
          <div class="big-card" data-cap="1"><div style="font-weight:800;color:#4ADE80;margin-bottom:12px">Sees the injury</div>
            <div style="display:flex;flex-wrap:wrap;gap:12px">${role('jordan')}${role('logan')}${role('casey')}${role('finley')}${role('morgan')}${role('admin')}</div></div>
          <div class="big-card" data-cap="3"><div style="font-weight:800;color:var(--app-accent);margin-bottom:12px">Sees only “Injured” or “Cleared”</div>
            <div style="display:flex;flex-wrap:wrap;gap:12px">${role('sam')}</div></div>
          <div class="big-card" data-cap="3+1.2"><div style="font-weight:800;color:#CBD5E1">Sees nothing</div><div class="who">Teammates and other parents</div></div>
        </div>
      </div>`,
    captions: [
      'Injury records are private health information.',
      'They’re seen by the athlete, parents, their coaches and physios, the committee and admins.',
      'For under 18s, only after a parent’s consent.',
      'Managers see only a marker. Teammates and other parents see nothing.',
      'Parents can see who opened their child’s records, in the **Family** tab.',
    ],
  },
  // 18 ─ Recap
  {
    name: 'Recap',
    html: hdr('Recap', 'From hurt to back on court') + `
      <div class="body" style="top:360px">
        <div style="padding:0 60px; height:1080px; justify-content:center; display:flex; flex-direction:column; gap:24px">
          ${[['1', 'Report it, or staff log it', 'Athlete, parent, coach, manager or physio', '#2274A5', '0+0.5'],
            ['✓', 'The physio confirms it', 'and adds updates as it heals', '#2274A5', '0+2.5'],
            ['2', 'Ask for clearance with proof', 'or the physio clears you', '#F75C03', 1],
            ['3', 'A coach or physio endorses it', 'a physio’s sign-off clears you at once', 'var(--app-accent)', '1+2'],
            ['4', 'The committee accepts it', 'and you’re back on court', '#4ADE80', 2]]
            .map(([n, t, w, c, k]) => `<div class="big-card row" style="justify-content:flex-start;gap:28px;padding:24px 32px" data-cap="${k}"><div class="num" style="background:${c};color:#0F172A">${n}</div><div><div style="font-weight:800">${t}</div><div class="who">${w}</div></div></div>`).join('')}
        </div>
      </div>`,
    captions: [
      'To recap: report it, or staff log it. The physio confirms it.',
      'To get cleared, the physio clears you, or you ask with proof and a coach or physio endorses it.',
      'The committee signs off, and you’re back on court.',
    ],
  },
  // 19 ─ Close
  {
    name: 'Questions',
    tail: 2.5,
    html: `
      <div class="center" style="top:700px; width:900px; text-align:center">
        <div style="font-weight:900; font-style:italic; font-size:80px; line-height:1.05; letter-spacing:-1px" data-cap="0-0.4">Questions?</div>
        <div style="font-size:40px; color:#CBD5E1; margin-top:30px; line-height:1.4" data-cap="0">Ask your coach<br>or a club admin.</div>
        <div class="big-card" style="margin-top:70px; font-size:36px" data-cap="1">The full guide is in HQ:<br>tap your <b style="color:var(--app-accent)">name</b> on Today,<br>then <b style="color:var(--app-accent)">Help</b></div>
        <img src="../source/assets/firstpass-hq-dark.svg" style="width:560px; margin-top:120px" data-cap="1+1" data-move="none">
      </div>`,
    captions: [
      'Questions? Ask your coach or a club admin.',
      'The full user guide is in HQ. Tap your name on **Today**, then **Help**.',
    ],
  },
];
