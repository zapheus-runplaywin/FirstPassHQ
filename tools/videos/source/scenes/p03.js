SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const childRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const tog = (t, on, at = '') => `<div class="card row" ${at}><span style="font-size:24px"><b>${t}</b></span><span class="tg ${on ? 'on' : ''}"></span></div>`;
const ctog = (t, on, d, at = '') => `<div class="card" ${at} style="font-size:21px;padding:16px 18px"><div class="row" style="align-items:flex-start"><span><b style="font-size:24px">${t}</b><div class="k" style="margin-top:4px">${d}</div></span><span class="tg ${on ? 'on' : ''}" style="margin-left:12px"></span></div></div>`;
const SCENES = [
  title(3, 'Giving<br>consent', 'Who else sees your<br>child’s information',
    'How to give, or change, the consents the club asks for your child.'),
  {
    name: 'Consent',
    html: hdr('Consent', 'Choose who sees what', role('logan') + role('jordan')) + body(fam(
      scr(`<div class="sec" style="margin-top:0">Needs you</div>${todo('Give consent for Jordan', '', 'data-hl="0+0.5:1"')}`) +
      scr(`${back('Jordan')}<div class="app-h1" style="font-size:34px">Consent</div>
        ${ctog('Daily check-ins', true, 'Your child’s answers about sleep, soreness, stress and mood, any note they write, and the training sessions they log (minutes and how hard each felt), are seen by their coaches. When they score low, the club’s Child Safety Officer sees the day and the lowest score, and so do the physios who look after them if the club chooses, never their answers or note. Without this, none of them see their check-ins or sessions at all.', 'data-hl="1:2"')}
        ${ctog('Injuries and health information', true, 'Their injuries, restrictions, physio updates and the letters or reports you attach are seen by their coaches, the physios who look after them and the committee members cleared to work with children, who sign off clearances. The medical and emergency details you keep for them (emergency contacts, allergies, conditions, medications and an action plan) are seen by their coaches, managers and physios, and you see each time one of them opens them. Without this, none of them see your child’s injuries or medical details, and an injury can’t be cleared to play, because a coach or physio has to endorse the clearance first.', 'data-hl="2:3"')}`, 'data-cap="1"') +
      scr(`${ctog('Stats on live streams', false, 'When the club’s games are streamed with FirstPass Studio, your child can be named with their own game stats, such as goals, intercepts or Net Points, on screen and by the commentators. Without this, streams show only team totals, never your child’s own stats. Their name can still be in the team list, as it is on PlayHQ.', 'data-hl="3:4"')}
        <div class="mini" style="margin:6px 0 14px">Photos of injuries are separate: you’re asked each time you add one, if the club allows them.</div>
        <div class="btn" data-tap="4+0.5">Save</div>`, 'data-cap="3"')), 380),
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
