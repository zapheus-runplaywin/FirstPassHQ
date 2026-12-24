SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(10, 'Calendars, fixtures<br>and absence reasons', 'What’s on, and<br>who’s away',
    'How to set up the club’s calendars, bring in PlayHQ fixtures and choose absence reasons.'),
  {
    name: 'Calendars',
    html: hdr('Club setup', 'Calendars', role('dana')) + flag('If your club uses the Calendar', 0) + body(stack(
      point('🔗', 'An Outlook link', 'keep it in Outlook; the app shows it', '#2274A5', 0) +
      point('📱', 'In the app', 'add its events from the Calendar tab', 'var(--app-accent)', 1) +
      point('👁', 'Who sees it', 'everyone, or roles, posts, squads and teams', '#4ADE80', 2) +
      point('?', 'Suggestions', 'members suggest events; you add them', '#F472B6', 3)), 400),
    captions: [
      '**Calendars**, under **Club setup**, holds the club’s calendars. Each is kept either in Outlook, by pasting its link…',
      '…or in the app, where you add its events from **Add an event** in the Calendar tab.',
      'Choose **Who sees it**: everyone in the club, or any mix of roles, safeguarding posts and squads and teams. A new calendar is shown to nobody but admins until you choose.',
      'A calendar kept in the app can take suggestions. Coaches and committee members suggest events, and you add them.',
      '**Move into the app**, on an Outlook calendar’s card, copies its events in for good. After that, you change it in the app.',
      'A calendar kept in the app and shown to everyone can have a **phone link**. Turn it on, copy it, and send it to members to add to their phone’s own calendar.',
    ],
  },
  {
    name: 'Fixtures',
    html: hdr('Season', 'PlayHQ fixtures', role('dana')) + body(stack(
      point('1', 'Copy the link', 'the competition’s page on playhq.com', '#2274A5', 0) +
      point('2', 'Look up', 'paste it; HQ checks what PlayHQ has', 'var(--app-accent)', 1) +
      point('3', 'Link our teams', 'each to its squad or team in HQ', '#4ADE80', 2) +
      point('4', 'Import games', 'match awards and game goals use them', '#F472B6', 3)), 380),
    captions: [
      '**Fixtures** brings matches in from PlayHQ. Copy the competition’s link on playhq.com.',
      'Paste it under **Add a PlayHQ competition** and tap **Look up**. A red note means PlayHQ has no games near today: check it’s the right season.',
      'Tap each of our teams and choose the squad or team it is in HQ. Match awards only open votes for games linked to exactly the team they name.',
      'Tap **Import games**.',
      '**Games**, beside Fixtures under **Season**, lists every game your statisticians recorded in FirstPass Vantage, newest first, with who recorded it.',
    ],
  },
  {
    name: 'Absence reasons',
    html: hdr('Club setup', 'Absence reasons') + flag('If your club uses Attendance', 0) + body(stack(
      point('☰', 'The list members choose from', 'such as Planned holidays or Personal illness', '#2274A5', 0) +
      point('⏻', 'Switch off or add your own', 'reasons are never deleted', 'var(--app-accent)', 1)), 400),
    captions: [
      '**Absence reasons** is the list athletes and parents choose from when they report an absence.',
      'Switch off any your club doesn’t use, and add your own. Reasons can’t be deleted, so past absences keep theirs.',
    ],
  },
  end(['Calendars from Outlook or in the app', 'Choose who sees each calendar', 'Link PlayHQ teams to yours'], 'Messages, captains and chat groups'),
];
