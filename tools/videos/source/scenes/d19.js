SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const sw = (t, sub, on, at = '') => `<div class="reg" ${at}><span>${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span><span class="tg${on ? ' on' : ''}"></span></div>`;
const SCENES = [
  title(19, 'Injury and<br>conduct settings', 'The switches under<br>Safeguarding',
    'The settings that decide the code of conduct, club policies, injury photos, clearances and who sees injuries.'),
  {
    name: 'Policies and the code of conduct',
    html: hdr('Safety and conduct', 'Safeguarding', role('dana')) + body(adm(
      scr(`${back('Club')}<div class="app-h1" style="font-size:34px">Safeguarding</div>
        <div class="sec" data-hl="0+0.5:2">Club policies</div>
        <div class="card" style="padding:8px 22px;font-size:22px" data-hl="0+0.5:2"><div class="reg">Child safeguarding policy<span class="k">https://…</span></div><div class="reg">Privacy policy<span class="k">https://…</span></div><div class="reg">Code of conduct<span class="k">https://…</span></div><div class="reg" style="border:0">Policy version<span class="k">2026.1</span></div></div>
        <div class="btn" style="padding:14px;font-size:22px" data-hl="2:3">Save people, contacts and policies</div>
        <div class="sec">Settings</div>
        <div class="card" style="padding:6px 22px">${sw('Code of conduct each season', '', true, 'data-hl="3:5" style="border:0"')}</div>`)), 400),
    captions: [
      '**Safeguarding**, under **Safety and conduct**, also holds the club’s policy links: the child safeguarding policy, the privacy policy and the code of conduct.',
      'Members see them when they join, on **Your details**, and on the parents’ consent screen. Change the **policy version** whenever you change a policy: each consent is kept with the version in force.',
      'Tap **Save people, contacts and policies**. The switches under **Settings** save the moment you change them.',
      '**Code of conduct each season** starts off. Turn it on to have every member accept the code of conduct in the app, once a season. It needs the code of conduct link.',
      'Leave it off if members already sign it another way, such as in their PlayHQ registration. **Code of conduct**, under **Safety and conduct**, lists who has accepted and who hasn’t.',
    ],
  },
  {
    name: 'Injury settings',
    html: hdr('Safeguarding', 'Injury settings', role('dana')) + flag('If your club uses Injuries', 0) + body(adm(
      scr(`${back('Club')}<div class="sec" style="margin-top:0">Settings</div>
        <div class="card" style="padding:6px 22px">${sw('Photos of under 18s’ injuries', '', false, 'data-hl="0+0.5:2" style="border:0"')}</div>
        <div class="sec">Injury clearances</div>
        <div class="card" style="padding:6px 22px">${sw('Only physios endorse clearances', '', false, 'data-hl="2:4"')}
          <div class="reg" style="border:0" data-hl="4:6"><span>Concussion: earliest return</span></div><div data-hl="4:6" style="padding-bottom:10px"><span class="pill on">21 days</span><span class="pill">12 days (elite program)</span></div></div>`)), 400),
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
      scr(`${back('Club')}<div class="sec" style="margin-top:0">Injuries are seen by</div>
        <div data-hl="0+0.5:2" style="border-radius:16px"><span class="pill">Whole committee</span><span class="pill on" data-tap="1+0.6">Chosen committee members</span></div>
        <div class="card" style="padding:6px 22px;margin-top:12px" data-hl="2:3">${sw('Morgan · President', '', true)}${sw('Taylor · Player welfare', '', true)}${sw('Blair · Treasurer', '', false, 'style="border:0"')}</div>`)), 400),
    captions: [
      '**Injuries are seen by** starts as **Whole committee**: every committee member sees injuries, and accepts clearances.',
      'Choose **Chosen committee members** to keep injuries to the few who need them, such as the president and whoever looks after player welfare.',
      'Then switch on each one. Committee members left out see no injuries, and get no clearance to-dos.',
      'With nobody switched on, only admins accept clearances, and the screen warns you. Admins always see injuries, as admins.',
    ],
  },
  end(['Policy links and the version are under <b>Safeguarding</b>', 'Injury photos and physio-only clearances start off', 'Choose which committee members see injuries'], ''),
];
