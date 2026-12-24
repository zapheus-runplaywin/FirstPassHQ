SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(5, 'Verifying<br>parents', 'And linking<br>their children',
    'How to check a parent is who they say, link them to their child, and add a child who won’t use the app.'),
  {
    name: 'Verify',
    html: hdr('People', 'Verify who they are', role('dana') + role('logan')) + body(stack(
      point('6', 'Their 6-digit code', 'from their app, in person or a channel you trust', 'var(--app-accent)', 0) +
      point('P', 'Matched to PlayHQ', 'their email matches the registration', '#2274A5', 1) +
      point('ID', 'ID sighted', 'write what you checked', '#4ADE80', 2)), 400),
    captions: [
      'A parent or guardian must be verified before they’re approved or linked. The quickest way: get the 6-digit code from their app yourself, type it under **Their code** and tap **Check code**.',
      'Or choose **Matched to PlayHQ**, when their PlayHQ email matches the parent on the registration.',
      'Or **ID sighted**. Write what you checked, then tap **Record check**. You can’t verify yourself.',
    ],
  },
  {
    name: 'Link',
    html: hdr('People', 'Link them to their child', role('dana')) + body(adm(
      scr(`${back('Jordan Lee')}<div class="seg"><div>Overview</div><div>Roles</div><div>Checks</div><div class="on">Family</div></div>
        <div class="sec">Parents and guardians</div><div class="mini" style="color:#E5484D">Locked</div>
        <div class="card" data-hl="0+0.5:1"><b>Logan Lee</b><div class="k" style="font-size:21px">Entered Jordan’s code · Verified</div>
          <div class="row" style="gap:10px;margin-top:10px"><div class="btn" style="flex:1;margin:0" data-tap="1">Link them</div><div class="btn2" style="flex:1;margin:0">Not their parent</div></div></div>
        <div class="btn" data-hl="2:3">Save changes</div>`)), 400),
    captions: [
      'A child shares a link code from their app, and the parent enters it. On the child’s **Family** tab, each parent who did is listed.',
      'Once they’re verified, tap **Link them**, or **Not their parent** to turn it down.',
      'Save. The child’s parents, and the child from 13, get a message about the change, and the child’s app unlocks.',
    ],
  },
  {
    name: 'No app',
    html: hdr('People', 'A child who won’t use the app') + body(stack(
      point('👪', 'The parent asks', 'with the child’s name, date of birth and squad', 'var(--app-accent)', 0) +
      point('✓', 'Check and add', 'against PlayHQ, on the parent’s Family tab', '#4ADE80', 1) +
      point('🚫', 'No sign-in', 'only ever an athlete; the parent does everything', '#94A3B8', 2)), 400),
    captions: [
      'A child with no phone can be added with no sign-in. Their verified parent asks, from **Add another child**.',
      'On the parent’s **Family** tab, tap **Check and add**. Check the child against PlayHQ, choose their squad or team, and tap **Add child**.',
      'They can only ever be an athlete, and their parent does everything for them. You can’t add your own child: another admin does.',
    ],
  },
  end(['Verify with their code, PlayHQ or ID', 'Link parents on the child’s Family tab', 'Add a child who won’t sign in'], 'Working With Children Checks'),
];
