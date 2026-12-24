SERIES.label = 'For WWC Registration Officers'; SERIES.total = 5;
PEOPLE.taylor = { n: 'Taylor', r: 'WWC Registration Officer', c: '#F472B6' };
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
// Taylor is a coach: the Team hub, and the report opens from Today.
const club = (s, on = 'Today') => phone(s, on, undefined, 'Team');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(2, 'The Working With<br>Children Checks report', 'Who’s covered,<br>and what needs a look',
    'Reading the checks report, and saving it as a PDF.'),
  {
    name: 'Open it',
    html: hdr('Reports', 'Open the report', role('taylor')) + body(phone(
      scr(`<div class="mini">Mon Dec 7</div><div class="me-row" style="margin-top:20px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Taylor</div><div class="app-sub">Coach</div></div><span class="me-chev">›</span></div>
        <div class="mini" style="color:var(--app-accent);margin-bottom:14px">WWC Registration Officer</div>
        ${clubRow('Working With Children Checks', 'Who needs a check, cards to record, check and register', 'data-hl="0+0.6:1"')}`), 'Today', undefined, 'Team'), 400),
    captions: [
      'Tap the **Working With Children Checks** card on **Today**. If you’re an admin or on the committee, it’s under **Reports** in the **Club** tab instead.',
      'Tap a person in the report to open their card steps. Only admins open member pages from it.',
    ],
  },
  {
    name: 'Totals',
    html: hdr('Reports', 'Totals first', role('taylor')) + body(club(
      scr(`${back('Today')}<div class="app-h1" style="font-size:34px">Working With Children Checks</div>
        <div class="mini" style="margin-bottom:8px" data-hl="0+0.5:1">Approved coaches, managers, physios, statisticians, temporary helpers, committee members and admins. WWC Registration Officer: Taylor</div>
        <div class="row" style="gap:10px;flex-wrap:wrap" data-hl="1:2">
          <span class="pill" style="margin:0">Need a check 34</span><span class="pill on" style="margin:0">Current 30</span><span class="pill" style="margin:0;border-color:var(--app-amber)">Expire within 60 days 2</span><span class="pill" style="margin:0;border-color:#E5484D">Expired 1</span><span class="pill" style="margin:0">Check applied for 1</span><span class="pill" style="margin:0">To validate 1</span></div>
        <div data-hl="2:3" style="border-radius:20px;margin-top:12px">${clubRow('Needs attention', '4 lines · 4 to look at')}</div>
        ${clubRow('Screening Unit notices', '1 notice')}${clubRow('Stand-downs', 'None')}`)), 400),
    captions: [
      'It names you as the officer, then gives the totals: who needs a check, current, expiring within 60 days, expired, applied for, to validate, and more.',
      'Tap a total to see the people behind it. **Back to** returns to the totals.',
      '**Needs attention** lists checks that are missing, expired, expiring soon, never validated, validated over a year ago, or not registered with the Screening Unit.',
    ],
  },
  {
    name: 'Each person',
    html: hdr('Reports', 'What each row shows', role('taylor')) + body(club(
      scr(`${back('Working With Children Checks')}<div class="sec" style="margin-top:0">Needs attention</div>
        <div data-hl="0+0.5:1" style="border-radius:20px">${chk('Alex Kim', 'Coach · 17 & Under · expires 12 Jan 2027', '!', 'var(--app-accent)')}</div>
        <div data-hl="1:2" style="border-radius:20px">${chk('Sam Ortiz', 'Manager · last validated Nov 2025', '!', 'var(--app-accent)')}
        ${chk('Finley Ross', 'Physio · not registered with the Screening Unit', '!', 'var(--app-accent)')}</div>
        <div class="sec">Current</div>${chk('Casey Morgan', 'Head Coach · validated 3 Nov 2026 by Dana')}`)), 400),
    captions: [
      'Each row has the name on the card, roles, squads and teams, card number, expiry, and when and how it was last validated, and by whom.',
      'And when they were registered with the Screening Unit. A **!** marks a row that needs attention.',
    ],
  },
  {
    name: 'The rest',
    html: hdr('Reports', 'Further down', role('taylor')) + body(stack(
      point('E', 'Exempted with a reason', 'with who exempted them, and when', '#4ADE80', 0) +
      point('V', 'Exempt from a check', 'parent and under-18 volunteers, visitors', '#2274A5', 1) +
      point('🧾', 'Checks applied for', 'lodged applications, and how they ended', 'var(--app-accent)', 2) +
      point('!', 'Notices and stand-downs', 'every one, kept for good', '#E5484D', 3)), 380),
    captions: [
      'Further down are the people exempted with a reason, with who exempted them and when.',
      'Volunteer exemptions, current ones first. An exemption counts only while it applies.',
      'Checks applied for, open ones first, with who last confirmed they’re still being assessed.',
      'Then every Screening Unit notice, when the governing body was told, and every stand-down.',
    ],
  },
  {
    name: 'PDF',
    html: hdr('Reports', 'Save it as a PDF', role('taylor')) + body(club(
      scr(`${back('Today')}<div class="app-h1" style="font-size:34px">Working With Children Checks</div>
        <div class="btn" data-hl="0+0.5:1" data-tap="0+1">Export PDF</div>
        <div class="mini" style="margin-top:12px" data-hl="1:2">Opens the share sheet, so you can save it to OneDrive or attach it to an email.</div>`)), 400),
    captions: [
      'Tap **Export PDF** to save the whole report through the share sheet, for a committee meeting or an audit.',
      'The PDF holds every table in full, with anything that needs attention in red. It names people, so keep it safe.',
    ],
  },
  end(['Totals first: tap one to see who', '<b>Needs attention</b> leads the list', '<b>Export PDF</b> for meetings and audits'], 'Checking and registering a card'),
];
