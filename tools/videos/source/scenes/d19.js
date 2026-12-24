SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const sw = (t, on, at = '') => `<div class="row" style="font-size:23px;padding:8px 0" ${at}><span>${t}</span><span class="tg${on ? ' on' : ''}"></span></div>`;
// A row that says its setting; tapped open, what is under it.
const frow = (t, v, open = '', at = '') => `<div class="reg" ${at}><b>${t}</b><span class="mini">${v} ${open ? '⌃' : '⌄'}</span></div>${open ? `<div style="padding:4px 0 14px">${open}</div>` : ''}`;
const SCENES = [
  title(19, 'Injury and<br>conduct settings', 'The switches under<br>Safeguarding',
    'The settings that decide the code of conduct, club policies, injury photos, clearances and who sees injuries.'),
  {
    name: 'Policies and the code of conduct',
    html: hdr('Safety and conduct', 'Safeguarding', role('dana')) + body(adm(
      scr(`${back('Club')}<div class="app-h1" style="font-size:34px">Safeguarding</div>
        <b style="display:block;font-size:28px;margin:14px 0 8px">Contacts and policies</b>
        <div class="card" style="padding:4px 22px;font-size:22px">${frow('Governing body', 'State netball')}<div data-hl="0+0.5:2">${frow('Club policies', '3 of 3 linked', '<div class="k">Child safeguarding policy · Privacy policy · Code of conduct</div><div style="margin-top:6px">Policy version <b>2026.1</b></div>')}</div></div>
        <div class="btn" style="padding:14px;font-size:22px" data-hl="2:3">Save people, contacts and policies</div>
        <b style="display:block;font-size:28px;margin:18px 0 2px">Settings</b><div class="mini" style="margin-bottom:8px">Changes save as you make them.</div>
        <div class="card" style="padding:4px 22px" data-hl="3:5">${frow('Code of conduct each season', 'On', sw('Ask every member once a season', true))}</div>`)), 400),
    captions: [
      '**Safeguarding**, under **Safety and conduct**, also holds the club’s policy links: the child safeguarding policy, the privacy policy and the code of conduct.',
      'Members see them when they join, on **Your details**, and on the parents’ consent screen. Change the **policy version** whenever you change a policy: each consent is kept with the version in force.',
      'Tap **Save people, contacts and policies**. Each row under **Settings** says how it’s set. Tap one to change it, and it saves by itself.',
      '**Code of conduct each season** starts off. Turn it on to have every member accept the code of conduct in the app, once a season. It needs the code of conduct link.',
      'Leave it off if members already sign it another way, such as in their PlayHQ registration. **Code of conduct**, under **Safety and conduct**, lists who has accepted and who hasn’t.',
    ],
  },
  {
    name: 'Injury settings',
    html: hdr('Safeguarding', 'Injury settings', role('dana')) + flag('If your club uses Injuries', 0) + body(adm(
      scr(`${back('Club')}<b style="display:block;font-size:28px;margin:4px 0 8px">Settings</b>
        <div class="card" style="padding:4px 22px"><div data-hl="0+0.5:2">${frow('Photos of under 18s’ injuries', 'Off', sw('Allow photos of under 18s’ injuries', false))}</div>
          <div data-hl="2:4">${frow('Injury clearances', 'Coach or physio', sw('Only physios endorse clearances', false))}</div>
          <div data-hl="4:6">${frow('Concussion: earliest return', '21 days', '<span class="pill on">21 days</span><span class="pill">12 days (elite program)</span>')}</div>${frow('Injuries are seen by', 'Whole committee')}</div>`)), 400),
    captions: [
      '**Photos of under 18s’ injuries** starts off. Proof for an athlete under 18 is then the physio’s or doctor’s letter.',
      'Turn it on only if your club’s policy allows photos of injuries. Even then, only a verified parent can add one, after confirming their consent.',
      '**Only physios endorse clearances** starts off, so one of the athlete’s coaches, or a physio who looks after them, endorses a return to play.',
      'Turn it on only if every squad and team has a physio, or the club has a Head Physio. Otherwise, clearances wait with nobody to endorse them.',
      '**Concussion: earliest return** is 21 days, Netball Australia’s minimum for community netball. Choose 12 days only for an elite program.',
      'Either way, a suspected concussion needs a doctor’s clearance, and a physio’s endorsement.',
    ],
  },
  {
    name: 'Who sees injuries',
    html: hdr('Safeguarding', 'Injuries are seen by', role('dana')) + flag('If your club uses Injuries', 0) + body(adm(
      scr(`${back('Club')}<b style="display:block;font-size:28px;margin:4px 0 8px">Settings</b>
        <div class="card" style="padding:4px 22px">${frow('Injuries are seen by', '2 chosen', `<div data-hl="0+0.5:2" style="border-radius:16px"><span class="pill">Whole committee</span><span class="pill on" data-tap="1+0.6">Chosen committee members</span></div>
        <div data-hl="2:3" style="margin-top:8px">${sw('Morgan · President', true)}${sw('Taylor · Player welfare', true)}${sw('Blair · Treasurer', false)}</div>`)}</div>`)), 400),
    captions: [
      '**Injuries are seen by** starts as **Whole committee**: every committee member sees injuries, and accepts clearances.',
      'Choose **Chosen committee members** to keep injuries to the few who need them, such as the president and whoever looks after player welfare.',
      'Then switch on each one. Committee members left out see no injuries, and get no clearance to-dos.',
      'With nobody switched on, only admins accept clearances, and the screen warns you. Admins always see injuries, as admins.',
    ],
  },
  end(['Policy links and the version are under <b>Safeguarding</b>', 'Injury photos and physio-only clearances start off', 'Choose which committee members see injuries'], ''),
];
