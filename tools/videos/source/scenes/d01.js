SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(1, 'Your role<br>as admin', 'The Club tab, what’s<br>waiting, and search',
    'Where an admin runs the club from, and how HQ shows what needs doing.'),
  {
    name: 'The Club tab',
    html: hdr('Your role', 'Five areas', role('dana')) + body(adm(
      scr(`${clubTop()}<div class="inp mini" data-hl="3:4">🔍 Find a member or a setting</div>
        ${clubRow('People <span class="pill on" style="margin:0 0 0 8px;padding:2px 12px">2</span>', 'Members, check-ins, attendance and 5 more', 'data-hl="0+0.5:1"')}
        <div class="sgrow" style="border-left-color:var(--app-accent);margin:-6px 0 14px" data-hl="1:2"><b>! 2 join requests</b></div>
        ${clubRow('Safety and conduct', 'Concerns, safeguarding, code of conduct and 3 more')}
        ${clubRow('Season', 'Session plans, Season KPIs, seasons and 4 more')}
        ${clubRow('Reports and registers', 'Reports and registers')}
        ${clubRow('Club setup', 'Club features, options, brand and 6 more', 'data-hl="2:3"')}`)), 400),
    captions: [
      'An admin runs the club from the **Club** tab, in five areas: People, Safety and conduct, Season, Reports and registers, and Club setup.',
      'A number on an area counts what’s waiting inside, such as join requests. It shows under the row, so one tap opens it.',
      'Anything that belongs to a feature the club has switched off isn’t listed.',
      '**Find a member or a setting** searches both as you type. Only admins have it.',
    ],
  },
  {
    name: 'Needs you',
    html: hdr('Every day', 'Your to-do list', role('dana')) + body(stack(
      point('!', 'Child-safety first', 'new concerns, locked children, checks to sort out', '#E5484D', 0) +
      point('→', 'Straight to the job', 'a to-do opens the member at the right tab', 'var(--app-accent)', 1) +
      point('2', 'Never your own', 'another admin checks your card and roles', '#94A3B8', 2)), 400),
    captions: [
      'Your to-do list on **Today** holds join requests, clearances to sign off and child-safety follow-ups. New concerns are always first.',
      'Tap one and it takes you to the job, not the whole member list: the member’s page opens on the tab that holds it, with a **To do** card.',
      'You can’t check your own Working With Children Check, change your own roles or verify yourself. Another admin does, so every club needs two admins.',
    ],
  },
  {
    name: 'What admins don’t do',
    html: hdr('Your role', 'What stays with others') + body(stack(
      point('🔒', 'Check-in answers', 'only the athlete, their parents and coaches', '#94A3B8', 0) +
      point('✉', 'Other people’s messages', 'only through a concern, answered by you', '#2274A5', 1) +
      point('✓', 'Endorsing clearances', 'coaches and physios endorse; you accept', '#4ADE80', 2)), 400),
    captions: [
      'Admins don’t read athletes’ check-in answers or set their game goals, unless they coach them.',
      'Admins don’t read other people’s messages. When a concern needs it, you answer the safeguarding officer’s request instead.',
      'And you accept injury clearances, like the committee, but endorse one only if you also coach or are a physio.',
    ],
  },
  end(['Five areas in the <b>Club</b> tab', 'To-dos open the exact job', 'Another admin checks your own record'], 'Setting up your club'),
];
