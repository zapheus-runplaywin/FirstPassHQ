SERIES.label = 'For athletes';
const q = (t, words, sel, at = '') => `<div style="margin-top:14px;border-radius:16px" ${at}><b style="font-size:24px">${t}</b><div class="row" style="gap:8px;margin-top:8px;align-items:stretch">${words.map((w, i) => `<span style="flex:1;text-align:center;border-radius:14px;height:84px;display:grid;place-items:center;font-size:19px;line-height:1.2;border:2px solid ${i === sel ? 'var(--app-accent);background:var(--app-accent);color:#000;font-weight:700' : 'var(--app-edge)'}">${w}</span>`).join('')}</div></div>`;
const SCENES = [
  title(3, 'Daily<br>check-in', 'Four taps, once a day',
    'How to do your daily check-in, and who sees it.'),
  {
    name: 'Four taps',
    html: hdr('Check-in', 'Four taps on Today', role('jordan')) + flag('If your club has turned on Daily check-ins', 0) + body(phone(
      scr(`<div class="sec" style="margin-top:0">Needs you</div>${todo('Do your daily check-in', '', 'data-hl="0+0.5:1" data-tap="1"')}`) +
      scr(`<div class="row"><div class="app-h1" style="font-size:36px">Daily check-in</div><span class="k" data-cap="2+1">4 of 4</span></div>
        <div class="mini">Saves when you answer the last one.</div>${q('How did you sleep?', ['Very poorly', 'Poorly', 'OK', 'Well', 'Really well'], 3, 'data-hl="2:2+1"')}${q('How does your body feel?', ['Very sore', 'Sore', 'A little sore', 'Fine', 'Fresh'], 2)}${q('How stressed are you?', ['Very stressed', 'Stressed', 'Normal', 'Relaxed', 'Very relaxed'], 1)}${q('How’s your mood?', ['Very low', 'Low', 'OK', 'Good', 'Great'], 3, 'data-hl="3:4"')}`, 'data-cap="1+0.4"') +
      scr(`<div class="mini">Mon 7 Dec</div><div class="me-row" style="margin-top:20px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Jordan</div><div class="app-sub">Athlete · 17 & Under</div></div><span class="me-chev">›</span></div><div class="card" style="text-align:center;margin-top:20px;font-size:26px"><b class="g">✓ Check-in saved for today</b> · <span class="app-back" style="display:inline">Change</span></div>`, 'data-cap="3+1.6"'), 'Today'), 430),
    captions: [
      'Once a day, answer four questions: how you slept, how your body feels, how stressed you are, and your mood.',
      'On Today, tap **Do your daily check-in**.',
      'Tap the words that fit, from the worst on the left to the best on the right.',
      'The last answer saves it. There’s no Save button. Tapped the wrong one? Tap **Change**.',
    ],
  },
  {
    name: 'A note',
    html: hdr('Check-in', 'Add a note', role('jordan')) + body(phone(
      scr(`${back('Me')}<div class="app-h1" style="font-size:36px">Daily check-in</div>
        <div class="lbl">Anything your coach should know? (optional)</div><div class="inp" style="min-height:110px"><span data-type="0+1">Tight calves after Sunday’s game</span></div>
        <div class="mini" data-hl="1:2" style="padding:6px">Your parents or guardians can read this note, and your coaches once a parent or guardian agrees.</div>
        <div class="btn" data-tap="1+2.4">Save check-in</div><div class="sec">Last two weeks</div>
        <div class="reg" style="display:block"><b>Sun 6 Dec</b><div class="mini">Slept well, sore, relaxed, good mood</div></div><div class="reg" style="display:block;border:0"><b>Sat 5 Dec</b><div class="mini">Slept OK, body fine, normal stress, OK mood</div></div>`), 'Me'), 400),
    captions: [
      'Open **Daily check-in** in **Me** to add a note for your coach, such as “tight calves”.',
      'The line under it says who can read it. Tap **Save check-in**.',
      'Below it are your last two weeks, in the words you picked.',
    ],
  },
  {
    name: 'Who sees it',
    html: hdr('Check-in', 'Who sees it') + body(stack(
      point('✓', 'Your coaches', 'under 18? once a parent has given consent', '#4ADE80', 0) +
      point('!', 'A low answer flags you', 'so a coach knows to check in with you', 'var(--app-accent)', 1) +
      point('🛡', 'Something worrying you?', 'tell the club safely, from the check-in', '#2274A5', 2)), 380),
    captions: [
      'Your coaches see your answers, so they can adjust training. Under 18? Once a parent has given consent.',
      'Either of the two lowest answers to a question flags you, so a coach knows to check in with you.',
      'Something worrying you? **Tell the club safely**, at the foot of the check-in. It goes to the Child Safety Officer, the Complaints Manager and admins, not your coaches or parents.',
    ],
  },
  end(['Four taps on Today, once a day', 'Add a note in <b>Me</b>, <b>Daily check-in</b>', 'A low answer means a coach will check in'], 'Logging training'),
];
