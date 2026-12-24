SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(13, 'Integrity training<br>and KPI reviews', 'What members complete,<br>and when KPIs are reviewed',
    'Setting the courses members must complete, and the dates season KPIs are reviewed.'),
  {
    name: 'Courses',
    html: hdr('Safety and conduct', 'Integrity training courses', role('dana')) + flag('If your club uses Integrity training', 0) + body(stack(
      point('+', 'Add training', 'the course, its link and a due date', '#2274A5', 0) +
      point('👥', 'For roles', 'whole club, or chosen squads and teams', 'var(--app-accent)', 1) +
      point('✓', 'Certificates', 'checked by admins and the committee', '#4ADE80', 2)), 400),
    captions: [
      '**Integrity training courses**, under **Safety and conduct**, lists what members must complete each season. Tap **Add training**: the course, a link such as Sports Integrity Australia’s, and a due date.',
      'Set it for roles, such as athletes and coaches, across the club or only some squads and teams.',
      'Members upload their certificates, and admins and the committee approve them under **Integrity training**. Nobody checks their own.',
    ],
  },
  {
    name: 'KPI reviews',
    html: hdr('Season', 'Season KPI reviews', role('dana')) + flag('If your club uses Season KPIs', 0) + body(stack(
      point('📅', 'Add a review date', 'such as a mid-season review', '#2274A5', 0) +
      point('✎', 'A to-do a week before', 'for whoever set each person’s KPIs', 'var(--app-accent)', 1) +
      point('✓', 'They confirm it', 'the person confirms the review was done', '#4ADE80', 2)), 400),
    captions: [
      '**Season KPI reviews**, under **Season**, sets when each season’s KPIs are reviewed. Tap **Add a review date** and name it.',
      'A week before each date, whoever set a person’s KPIs gets a to-do to write their review.',
      'The person then confirms it was done. Admins set coaches’ and managers’ KPIs the same way the committee does.',
    ],
  },
  end(['Add courses for roles and teams', 'Certificates are checked in the app', 'Set the dates KPIs are reviewed'], 'Safeguarding settings'),
];
