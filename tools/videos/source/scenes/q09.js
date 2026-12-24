SERIES.label = 'For the committee'; SERIES.total = 10;
PEOPLE.morgan = { n: 'Morgan', r: 'Committee · Secretary', c: '#FFFFFF' };
const com = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const SCENES = [
  title(9, 'Reports and<br>registers', 'For committee and<br>board meetings',
    'The reports and registers the committee can read and save.'),
  {
    name: 'Reports',
    html: hdr('Reports', 'Read and save as PDFs', role('morgan')) + body(com(
      scr(`${back('Club')}<div class="app-h1" style="font-size:36px">Reports</div><div class="mini" style="margin-bottom:10px">Each report shows on screen and saves as a PDF. You can read them; admins make the changes.</div>
        ${clubRow('Working With Children Checks', 'Every coach, manager and physio’s check, and which are missing or expiring', 'data-hl="0+0.6:1"')}
        ${clubRow('Medical details checks', 'Which athletes and parents have checked their medical details in the last year', 'data-hl="1:2"')}
        ${clubRow('Integrity training', 'Sports Integrity Australia courses: who has finished and who hasn’t', 'data-hl="1:2"')}
        ${clubRow('Attendance', 'Each athlete’s attendance for a period and the squads and teams you choose', 'data-hl="1:2"')}
        ${clubRow('Award results', 'Full voting results for awards that have closed', 'data-hl="1:2"')}`)), 400),
    captions: [
      'With a current check, you have **Reports** in the **Club** tab. **Working With Children Checks** lists every check, with exemptions, applications and stand-downs.',
      'Then medical details checks, integrity training, attendance and award results, where the club uses them.',
      'They’re read only. Tap a total to see the people behind it, and save any report as a PDF for a meeting.',
      'They name children, so a committee member without a current check, or whose role is paused, has no Reports card.',
    ],
  },
  {
    name: 'Registers',
    html: hdr('Registers', 'Policies and conflicts', role('morgan')) + flag('If your club keeps the registers', 0) + body(com(
      scr(`${back('Club')}<div class="app-h1" style="font-size:36px">Registers</div>
        ${clubRow('Policies', '4 policies · 1 overdue for review · 1 due within 30 days', 'data-hl="0+0.6:1"')}
        ${clubRow('Conflicts of interest', '2 declared this season · 2 still to declare', 'data-hl="1:2"')}
        <div data-cap="2" style="margin-top:20px">${todo('Review the Privacy policy', 'Due Mon, Dec 21')}</div>`)), 400),
    captions: [
      '**Policies** lists each club policy with its owner and next review date, soonest first.',
      '**Conflicts of interest** shows this season’s declarations, and who still has to declare. You declare your own from your to-do list.',
      'If you own a policy, a to-do comes 30 days before its review. Read it, update it if needed, then tap **Record review**.',
    ],
  },
  end(['Reports are read only, as PDFs', 'They need a current check', 'Record reviews of policies you own'], 'Committee calendar'),
];
