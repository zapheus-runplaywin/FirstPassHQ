SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(16, 'Reports and<br>registers', 'For the committee,<br>an audit or the board',
    'The club’s reports, how to read and save them, and the policy and conflict registers.'),
  {
    name: 'Reports',
    html: hdr('Reports and registers', 'Reports', role('dana')) + body(adm(
      scr(`${back('Club')}<div class="app-h1" style="font-size:34px">Reports</div>
        ${clubRow('Working With Children Checks', 'Every coach, manager and physio’s check, and which are missing or expiring', 'data-hl="0+0.5:1"')}
        ${clubRow('Under 18s and their guardians', 'Athletes under 18 with their parents and guardians')}
        ${clubRow('Medical details checks', 'Which athletes and parents have checked their medical details in the last year')}
        ${clubRow('Injuries', 'Injuries still open and those cleared recently, with who signed them off')}
        ${clubRow('Attendance', 'Each athlete’s attendance for a period and the squads and teams you choose')}
        ${clubRow('Season KPIs', 'Coaches’ and managers’ KPIs and OKRs for a season, with progress, results and reviews')}`)), 400),
    captions: [
      '**Reports**, under **Reports and registers**, has the club’s governance and compliance reports, such as Working With Children Checks, injuries and attendance.',
      'Each leads with its totals. Tap a total to see the people behind it, and tap a person to open their page.',
      '**Export PDF** saves the whole report, with anything that needs attention in red, for the committee, an audit or OneDrive.',
      'Committee members with a current check can read some of them too, read only.',
    ],
  },
  {
    name: 'Registers',
    html: hdr('Reports and registers', 'Registers') + flag('If your club keeps the registers', 0) + body(stack(
      point('📄', 'Policies', 'owner, version, link and next review', '#2274A5', 0) +
      point('🔔', 'Review to-dos', 'to the owner 30 days before', 'var(--app-accent)', 1) +
      point('⚖', 'Conflicts of interest', 'committee and coaches declare each season', '#4ADE80', 2)), 400),
    captions: [
      '**Registers** holds the club’s policies. Tap **Add a policy**: its name, an owner, the version, a link and the next review date.',
      'The owner gets a to-do 30 days before the review. Give every policy an owner.',
      '**Conflicts of interest** lists this season’s declarations from the committee and coaches. You can record one given on paper.',
    ],
  },
  end(['Tap a total to see who’s behind it', 'Save any report as a PDF', 'Give every policy an owner'], 'Record keeping'),
];
