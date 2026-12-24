SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(17, 'Record<br>keeping', 'How long the club<br>keeps records',
    'Setting how long the club keeps each kind of record, and removing old ones.'),
  {
    name: 'Periods',
    html: hdr('Club setup', 'Record keeping', role('dana')) + body(stack(
      point('⏱', 'A period for each kind', 'each shows what’s recommended', '#2274A5', 0) +
      point('U18', 'Children’s messages', 'kept longer: 7 years recommended', '#F472B6', 1) +
      point('🛡', 'Concerns', 'never removed', '#4ADE80', 2)), 400),
    captions: [
      '**Record keeping**, under **Club setup**, sets how long the club keeps each kind of record, such as check-ins, game goals and message text. Each shows the recommended period.',
      'Message text involving a child is kept longer, 7 years recommended. Only the text goes: who sent it and who read it stay.',
      'Some records are never removed, such as concerns, and anything about a person a concern names.',
    ],
  },
  {
    name: 'Remove old records',
    html: hdr('Club setup', 'Remove old records') + body(stack(
      point('⏻', 'Off to start', 'nothing is removed while it’s off', 'var(--app-accent)', 0) +
      point('🌙', 'Each night', 'records past their period go, for good', '#E5484D', 1) +
      point('!', 'Watch the last run', 'a red to-do if it stops', '#2274A5', 2)), 400),
    captions: [
      '**Remove old records** starts off. Until you switch it on, every admin’s to-do list shows **Old records are kept forever**.',
      'Once on, each night HQ permanently removes records older than their period. They can’t be brought back, so save a report first if the club needs a copy.',
      'The page shows when it last ran. If it hasn’t finished for 2 days, the line turns red and every admin gets a to-do.',
    ],
  },
  end(['Choose a period for each kind of record', 'Switch on <b>Remove old records</b>', 'Concerns are never removed'], 'Guests, temporary helpers and statisticians'),
];
