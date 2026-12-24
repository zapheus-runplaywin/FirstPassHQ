SERIES.label = 'For WWC Registration Officers'; SERIES.total = 5;
PEOPLE.taylor = { n: 'Taylor', r: 'WWC Registration Officer', c: '#F472B6' };
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const club = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(1, 'Your role as<br>WWC Registration Officer', 'Keeping the club’s<br>checks in order',
    'What the WWC Registration Officer does, and what HQ shows you.'),
  {
    name: 'The post',
    html: hdr('Your role', 'The post', role('taylor')) + body(stack(
      point('✓', 'Any adult member', 'with a current check, named by an admin', '#F472B6', 0) +
      point('📋', 'You keep the records', 'cards, the Screening Unit and its notices', '#2274A5', 1) +
      point('5', 'Up to five', 'a larger club can name several', 'var(--app-accent)', 2)), 380),
    captions: [
      'An admin names the club’s **WWC Registration Officer** under **Safeguarding**. It can be any adult member with a current check, such as a coach, a manager or someone on the committee.',
      'You keep the club’s Working With Children Check records, register members’ cards with the Screening Unit, and receive its notices.',
      'A larger club can name up to five. Each acts in the post as a single officer would.',
    ],
  },
  {
    name: 'Today',
    html: hdr('Every day', 'Your title on Today', role('taylor')) + body(phone(
      scr(`<div class="mini">Mon Dec 7</div><div class="me-row" style="margin-top:20px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Taylor</div><div class="app-sub">Coach</div></div><span class="me-chev">›</span></div>
        <div class="mini" style="color:var(--app-accent);margin-bottom:14px" data-hl="0+0.5:1">WWC Registration Officer</div>
        <div data-hl="1:2" style="border-radius:20px">${clubRow('Working With Children Checks', 'Who needs a check, cards to record, check and register')}</div>`), 'Today', undefined, 'Team'), 400),
    captions: [
      'Your post shows as a title under your role on **Today**, so you always know it’s yours.',
      'Unless you’re an admin or on the committee, **Today** also has a **Working With Children Checks** card. It opens the checks report.',
      'You lose the title, and the card, if your check lapses or you’re stood down, until it’s put right.',
    ],
  },
  {
    name: 'What you can do',
    html: hdr('Your role', 'What you can do', role('taylor') + role('dana')) + body(stack(
      point('✓', 'Keep cards up to date', 'record, check and register them in HQ', '#4ADE80', 0) +
      point('✋', 'Never your own card', 'another officer or an admin does it', 'var(--app-accent)', 1) +
      point('A', 'Admins keep the rest', 'notices, stand-downs and exemptions', '#94A3B8', 2)), 380),
    captions: [
      'You read the **Working With Children Checks** report, and record, check and register members’ cards from it. You also accept or send back cards members send in.',
      'You can’t do any of that for your own card. Another officer or an admin does it.',
      'Recording Screening Unit notices, stand-downs and exemptions stays with admins. You read them in the report, but don’t open member pages or other reports.',
    ],
  },
  {
    name: 'Empty post',
    html: hdr('No officer', 'Admins act in it', role('dana')) + body(phone(
      scr(`<div class="mini">Mon Dec 7</div><div class="me-row" style="margin-top:20px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Dana</div><div class="app-sub">Admin</div></div><span class="me-chev">›</span></div>
        <div class="mini" style="color:var(--app-accent);margin-bottom:14px" data-hl="0+0.5:1">WWC Registration Officer (acting)</div>
        <div class="sec">Needs you</div><div data-hl="1:2" style="border-radius:20px">${todo('Choose a WWC Registration Officer', 'Safety and conduct · Safeguarding')}</div>`), 'Today', undefined, 'Club'), 400),
    captions: [
      'While nobody named can act, each admin with a current check is **WWC Registration Officer (acting)**. It’s the title only: admins already keep the records.',
      'Until someone is chosen, admins’ to-do lists ask them to choose one.',
    ],
  },
  end(['Any adult member with a current check', 'Your title and checks card on <b>Today</b>', 'You keep cards up to date, never your own'], 'The Working With Children Checks report'),
];
