SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(9, 'Squads, teams<br>and seasons', 'Naming teams, and<br>the new season',
    'How to set up squads, name teams at selections, and change over to a new season.'),
  {
    name: 'Squads and teams',
    html: hdr('People', 'Squads and teams', role('dana')) + body(stack(
      point('+', 'Add a squad or team', 'a team is named from its squad', '#2274A5', 0) +
      point('✓', 'Name a team', 'Final team, Training partner or Not selected', '#4ADE80', 1) +
      point('1', 'One team each', 'picking another team moves the athlete', 'var(--app-accent)', 2) +
      point('⚑', 'Mark squad phase complete', 'coaches then look after their own team', '#F472B6', 3)), 380),
    captions: [
      '**Squads and teams**, under **People**, lists this season’s squads and the teams named from each. Add a squad, or a team named from a squad.',
      'To name a team, open it and tap **Change who’s in it**. Choose **Final team**, **Training partner** or **Not selected** for each athlete, and who coaches it.',
      'An athlete is in one team at a time: choosing another moves them. Parents follow their children by themselves.',
      'When the teams are named, tap **Mark squad phase complete**. From then on, coaches look after their own team’s athletes. You can undo it.',
    ],
  },
  {
    name: 'Seasons',
    html: hdr('Season', 'Changing over', role('dana')) + body(stack(
      point('1', 'Start the next season', 'empty squads with the same names', '#2274A5', 0) +
      point('2', 'Place returning members', 'pick who’s back in each squad', 'var(--app-accent)', 1) +
      point('3', 'Archive the old season', 'once it has finished; nothing is deleted', '#4ADE80', 2)), 400),
    captions: [
      '**Seasons** tracks the change-over in three steps. First, **Start the next season**: empty squads with the same names. Last season keeps running alongside.',
      'Second, place returning members in each new squad. New people still ask to join.',
      'Third, archive the old season once it’s finished. Its squads leave everyone’s tabs. Attendance, injuries and check-ins are kept, and you can bring it back.',
    ],
  },
  end(['Name teams from their squad', 'Mark squad phase complete', 'Three steps to a new season'], 'Calendars, fixtures and absence reasons'),
];
