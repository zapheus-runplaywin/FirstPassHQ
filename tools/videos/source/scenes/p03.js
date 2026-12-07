SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const childRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const tog = (t, on, at = '') => `<div class="card row" ${at}><span style="font-size:24px"><b>${t}</b></span><span class="tg ${on ? 'on' : ''}"></span></div>`;
const SCENES = [
  title(3, 'Giving<br>consent', 'Who else sees your<br>child’s information',
    'How to give, or change, the consents the club asks for your child.'),
  {
    name: 'Consent',
    html: hdr('Consent', 'Choose who sees what', role('logan') + role('jordan')) + body(fam(
      scr(`<div class="sec" style="margin-top:0">Needs you</div>${todo('Give consent for Jordan', '', 'data-hl="0+0.5:1"')}
        <div class="app-h1" style="font-size:36px;margin-top:30px">Consent · Jordan</div>
        <div data-hl="1:2" style="border-radius:20px">${tog('Daily check-ins', true)}<div class="mini" style="padding:0 10px 10px">Seen by their coaches. A low score shows the Child Safety Officer the day and the lowest score only.</div></div>
        <div data-hl="2:3" style="border-radius:20px">${tog('Injuries and health information', true)}<div class="mini" style="padding:0 10px 10px">Seen by their coaches, physios and the committee members who clear injuries. Medical details: coaches, managers and physios.</div></div>
        <div data-hl="3:4" style="border-radius:20px">${tog('Stats on live streams', false)}<div class="mini" style="padding:0 10px 10px">Optional. Without it, streams show only team totals.</div></div>
        <div class="btn" data-tap="4+0.5">Save</div>`)), 380),
    captions: [
      'Once you’re verified, your to-do list says **Give consent for Jordan**. It’s also **Consent** on their page.',
      '**Daily check-ins**: their answers, notes and logged training are seen by their coaches.',
      '**Injuries and health information**: their injuries are seen by their coaches, physios and the committee members who clear them. Their medical details, by coaches, managers and physios.',
      '**Stats on live streams** is optional: whether streams may name your child with their own stats.',
      'Tap **Save**.',
    ],
  },
  {
    name: 'Without consent',
    html: hdr('Consent', 'Without it') + body(stack(
      point('🔒', 'Check-ins', 'only your child and you see them', '#2274A5', 0) +
      point('🔒', 'Injuries', 'only your child, you and admins, and they can’t be cleared to play', '#F28B82', 1) +
      point('↺', 'Change your mind', 'switch it off and save, any time', '#4ADE80', 2) +
      point('📜', 'History', 'every change, who made it and when', '#F1C40F', 3)), 380),
    captions: [
      'Until you give a consent, only your child and you see their check-ins.',
      'And only your child, you and admins see their injuries. An injury can’t be cleared to play, because a coach or physio endorses clearance first.',
      'You can change your mind at any time: switch it off and tap **Save**. Any of your child’s parents can.',
      'Every change is kept, with who made it and when, under **History**.',
    ],
  },
  end(['<b>Give consent</b> from your to-do list', 'Injuries consent lets the club clear your child to play', 'Change it any time'], 'Absences and attendance'),
];
