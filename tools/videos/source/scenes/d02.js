SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(2, 'Setting up<br>your club', 'The setup list,<br>password and invites',
    'The steps a new club takes, in the order they’re best done.'),
  {
    name: 'Set up your club',
    html: hdr('Club setup', 'Set up your club', role('dana')) + body(adm(
      scr(`${back('Club')}<div class="app-h1" style="font-size:34px">Set up your club</div><div class="mini">3 of 8 done</div>
        ${chk('Name, logo and colours')}${chk('Time zone and club options')}${chk('Features to start with')}
        ${chk('Club password', 'Next', '○', 'var(--app-accent)', 'data-hl="1:2"')}${chk('Squads and teams', '', '○', 'var(--app-muted)')}
        ${chk('Safeguarding contacts', 'Still to name: a Complaints Manager', '○', 'var(--app-muted)', 'data-hl="2:3"')}${chk('A second admin', '', '○', 'var(--app-muted)')}${chk('Invite members', '', '○', 'var(--app-muted)')}`)), 400),
    captions: [
      '**Set up your club**, under **Club setup**, lists what a new club needs, in the order it’s best done. Each step opens the screen that does it.',
      'The first step still to do is marked **Next**.',
      'A half-done step says what’s missing. You can do the steps in any order, and change any of them later.',
    ],
  },
  {
    name: 'The steps',
    html: hdr('Club setup', 'What each step does') + body(stack(
      point('🎨', 'Club brand', 'name, square logo and colours', '#F75C03', 0) +
      point('🔑', 'Club password', 'new members need it to ask to join', 'var(--app-accent)', 1) +
      point('🛡', 'Safeguarding contacts', 'Child Safety Officer, Complaints Manager, governing body', '#F472B6', 2) +
      point('2', 'A second admin', 'nobody checks their own record', '#94A3B8', 3)), 380),
    captions: [
      '**Club brand** sets the club’s name, logo and colours. Anything left empty uses the built-in FirstPass look.',
      'A **club password** stops strangers who find the app from asking to join. It can’t be shown once saved, only replaced.',
      'Name your Child Safety Officer, Complaints Manager and governing body under **Safeguarding**.',
      'Add a **second admin**, because nobody checks their own Working With Children Check or approves their own requests.',
    ],
  },
  {
    name: 'Invite members',
    html: hdr('Club setup', 'Invite members', role('dana')) + body(adm(
      scr(`${back('Club')}<div class="app-h1" style="font-size:34px">Invite members</div>
        <div style="width:300px;height:300px;margin:20px auto;background:repeating-conic-gradient(#fff 0 25%,#000 0 50%) 0 0/40px 40px;border:16px solid #fff;border-radius:12px" data-hl="0+0.5:1"></div>
        <div style="text-align:center;font-size:26px">Club code <b>BAYSIDE</b></div>
        <div class="btn" data-hl="1:2">Share invite</div><div class="btn2">Copy link</div>`)), 400),
    captions: [
      '**Invite members**, under **People**, shows the club’s QR code, club code and link. Put the QR code on a sign at training.',
      'Or tap **Share invite** to send it by message or email. The password isn’t part of the invite, so share it separately. People still ask to join, and you approve them.',
    ],
  },
  end(['<b>Set up your club</b> lists every step', 'A password keeps strangers out', 'Share the QR code, link or club code'], 'Club features and options'),
];
