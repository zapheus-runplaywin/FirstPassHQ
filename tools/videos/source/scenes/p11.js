SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const childRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const SCENES = [
  title(11, 'A child who won’t<br>use the app', 'No phone? You do<br>everything for them',
    'How the club can add a child who has no phone, or won’t use the app, and what you do for them.'),
  {
    name: 'Add them',
    html: hdr('No app', 'Ask the club to add them', role('pat')) + body(fam(
      scr(`<div class="app-h1" style="font-size:38px">Your child</div>
        <div class="lbl">Will your child use the app?</div><span class="pill">Yes, they’ll ask to join</span><span class="pill on" data-hl="1:2">No, they won’t use the app</span>
        <div class="lbl">Their name</div><div class="inp">Tom Ward</div><div class="lbl">Date of birth</div><div class="inp">02/05/2012</div><div class="lbl">Squad or team</div><span class="pill on">17 & Under</span>
        <div class="btn" data-hl="2:3">Next</div>`)), 400),
    captions: [
      'If your child under 18 has no phone, or won’t use the app, the club can add them without a sign-in of their own.',
      'When you ask to join as **Guardian**, answer **No, they won’t use the app**. Already in? **Add another child**, then **Add a child who won’t use the app**.',
      'Give their name, date of birth and squad or team. An admin checks them against PlayHQ, then adds your child, linked to you.',
    ],
  },
  {
    name: 'What you do',
    html: hdr('No app', 'You do it for them', role('pat')) + body(stack(
      point('✓', 'Consent, absences, injuries', 'medical details and the code of conduct', '#4ADE80', 0) +
      point('✉', 'Their messages come to you', 'and you answer surveys for them', '#2274A5', 1) +
      point('✕', 'Left out', 'check-ins, logged training, game goals, award votes', '#F28B82', 2) +
      point('🎂', 'At 18', 'they join with their own account if they want to', 'var(--app-accent)', 3)), 380),
    captions: [
      'Your child never signs in. You give consent, report absences and injuries, and keep their medical details.',
      'Messages sent to them come to you. On a survey, tap **Answer for** with their name.',
      'What only an athlete does in person is left out: check-ins, logged training, game goals and award votes. Coaches see **No app** beside their name.',
      'When they get their own account, they join as usual and see a link code. Enter it under **Your children**. Under **Whose code is it?** choose their new account. Their teams and records stay as they were.',
      'When they turn 18, your access ends. They join with their own account if they want to.',
    ],
  },
  end(['Choose <b>No, they won’t use the app</b>', 'You act for them in everything', 'Coaches see <b>No app</b>'], 'Raising a concern'),
];
