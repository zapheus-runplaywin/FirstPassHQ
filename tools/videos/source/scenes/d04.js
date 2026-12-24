SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(4, 'Approving<br>members', 'Join requests,<br>one screen each',
    'How to check and approve someone who asks to join.'),
  {
    name: 'Members',
    html: hdr('People', 'Members', role('dana')) + body(adm(
      scr(`${back('Club')}<div class="app-h1" style="font-size:34px">Members</div>
        <div class="sec">Waiting for approval</div>
        <div class="card" data-hl="0+0.5:1" data-tap="1"><b>Jordan Lee</b><div class="k" style="font-size:21px">Asked to join as an athlete · 17 & Under Squad</div><div class="y" style="font-size:21px">Says they’re under 18 · Jordan entered their code</div></div>
        <div class="sec">Needs checking</div><div class="card"><b>Alex Kim</b><div class="k" style="font-size:21px">Check expires within 60 days</div></div>
        <div class="sec">Members</div><div class="mini">Filters · 30 members</div>`)), 400),
    captions: [
      'Open **Members** under **People**. **Waiting for approval** comes first, and **Needs checking** lists the people behind your child-safety to-dos.',
      'Tap a request to open it.',
    ],
  },
  {
    name: 'The request',
    html: hdr('People', 'One decision', role('dana')) + body(adm(
      scr(`<div style="font-size:24px"><b>Asked to join as an athlete · 17 & Under Squad</b></div><div class="mini">Mon, Dec 7</div>
        <div class="sec">Checks</div>
        ${chk('Who they are', 'Check them against PlayHQ', 'i', '#2274A5', 'data-hl="0+0.4:1"')}
        ${chk('Date of birth: 4/3/2010 · 16', 'Check it against PlayHQ or ID', 'i', '#2274A5', 'data-hl="1:2"')}
        ${chk('Under 18', 'Locked until a verified parent is linked', 'i', '#2274A5', 'data-hl="2:3"')}
        <div class="lbl">Squad to join</div><span class="pill on">17 & Under Squad</span>
        <div class="btn" data-hl="3:4">Approve Jordan</div><div class="btn2" data-hl="4:5">Don’t approve</div>`)), 400),
    captions: [
      'The request shows as one decision. **Checks** come first. A green tick is done, an **i** is for you to check, and a bold **!** must be sorted before **Approve** appears.',
      'Check an athlete’s date of birth against PlayHQ or ID. Approving records it as the checked date, with your name.',
      'A child can be approved before a parent is linked. Their app stays locked until a verified parent is. Nobody under 13 can be approved.',
      'Check the squad or team, then tap **Approve**. Anything the club’s rules refuse shows in red, and nothing is saved.',
      'Or tap **Don’t approve** and choose a reason, which they see. **Full record** opens their whole page for anything else.',
    ],
  },
  {
    name: 'Checks for adults',
    html: hdr('People', 'Coaches and other adults') + body(stack(
      point('✓', 'A Working With Children Check', 'for coaches, managers, physios and more', '#4ADE80', 0) +
      point('⏸', 'None yet?', 'you can approve, but the role waits for one', 'var(--app-accent)', 1) +
      point('A', 'A new admin', 'needs a check first: the role never pauses', '#E5484D', 2) +
      point('🏷', 'A coach’s place and title', 'squad, team, and Head or Assistant Coach', '#2274A5', 3)), 400),
    captions: [
      'For a coach, manager, physio, statistician or committee member, the checks show their Working With Children Check, or an exemption.',
      'With none, you can still approve them, but a coach, manager or physio can’t use the role until a check is recorded. There’s no need to type a made-up card.',
      'A new admin needs a check, an application or an exemption first, because an admin’s role never pauses.',
      'For a coach, manager or physio, choose their squad under **Squad to join**, and their teams under **Team to join** if you know them. For a coach, choose **Head Coach** or **Assistant Coach** under **Coach title**.',
    ],
  },
  end(['Each request is one screen', 'Check the date of birth against PlayHQ', 'Children stay locked until a parent links'], 'Verifying parents'),
];
