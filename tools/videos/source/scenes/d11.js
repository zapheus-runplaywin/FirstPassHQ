SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(11, 'Messages, captains<br>and chat groups', 'Reaching the club,<br>safely',
    'Messaging the club or a role, choosing club captains, and setting up chat groups.'),
  {
    name: 'Messages',
    html: hdr('Messages', 'To everyone, a role or a team', role('dana')) + flag('If your club uses Messages', 0) + body(stack(
      point('✉', 'Everyone, a role, or a squad or team', 'such as all coaches or all guardians', '#2274A5', 0) +
      point('✓', 'Read receipts', 'and answers to your question', '#4ADE80', 1) +
      point('🔒', 'Not other people’s', 'admins don’t read messages they didn’t get', '#94A3B8', 2)), 400),
    captions: [
      'Admins can message **Everyone**, **A role** such as all coaches or all guardians, or **A squad or team**. Parents get a copy of anything to their child.',
      'You see who has read it, and their answers.',
      'You don’t read other people’s messages. When a concern needs it, you answer the safeguarding officer’s request instead.',
    ],
  },
  {
    name: 'Club captains',
    html: hdr('People', 'Club captains') + body(stack(
      point('C', 'Club captains', 'can message everyone, for one season', 'var(--app-accent)', 0) +
      point('U18', 'Under 18s marked', 'parents get a copy of everything they send', '#F472B6', 1)), 400),
    captions: [
      '**Club captains**, under **People**, lists this season’s athletes. Tap the club captains and save. They can message everyone until the season is archived.',
      'Under 18s are marked, and their parents get a copy of everything they send.',
    ],
  },
  {
    name: 'Chat groups',
    html: hdr('Club setup', 'Chat groups', role('dana')) + body(stack(
      point('⏻', 'Switch on Chat groups', 'everyone, or pilot teams only', '#2274A5', 0) +
      point('👥', 'Squad and team groups', 'turned on one at a time, with a warning', 'var(--app-accent)', 1) +
      point('🛡', 'Children’s rules', 'post only with a coach in it; parents copied', '#F472B6', 2) +
      point('⚠', 'Turning one off', 'keeps every post', '#94A3B8', 3)), 400),
    captions: [
      'Chat groups are set up under **Club setup**, **Chat groups**. Switch them on, for everyone or pilot teams only. Every squad and team gets its automatic groups.',
      '**Squad and team groups** turns on a group for a whole squad or team, one at a time. A group with under 18s warns you first.',
      'A child posts only while a coach is in the group, and every post is copied to their parents. Blocks come to the safeguarding officers and admins.',
      '**Reactions** lets members react to a post with one of seven emoji. It starts off. **Leave out groups with under 18s** starts on, so no group with a child in it has reactions.',
      'Switching groups off hides them and keeps every post.',
    ],
  },
  {
    name: 'Files, photos and icons',
    html: hdr('Club setup', 'Files, photos and icons', role('dana')) + body(stack(
      point('📎', 'Files and photos', 'off until you turn it on', '#2274A5', 0) +
      point('🛡', 'Groups with under 18s', 'Leave out, Adults send, or Under 18s send too', '#F472B6', 1) +
      point('●', 'Icon and colour', 'for any group, from its pill', 'var(--app-accent)', 2)), 400),
    captions: [
      '**Files and photos**, also under **Chat groups**, lets members add photos and files to their posts. It starts off. Never video or audio, and up to 10 MB each.',
      '**Groups with under 18s** starts at **Leave out**: no files in any group with a child in it. You can choose **Adults send**, or **Under 18s send too**. Every photo is redrawn on the phone, so its location never leaves it.',
      'To give a group its own look, open its pill and tap **Icon and colour**, or open a group you set up. Everyone in the group sees it.',
    ],
  },
  end(['Message everyone, a role or a team', 'Choose club captains each season', 'Chat groups follow the children’s rules'], 'Awards'),
];
