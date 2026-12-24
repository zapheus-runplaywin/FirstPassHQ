SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const childRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const frow = (a, b) => `<div class="row" style="font-size:21px;margin-top:5px"><span class="k">${a}</span><b>${b}</b></div>`;
const cr = (t, sub) => `<div class="card row" style="padding:12px 20px;margin-bottom:8px"><span><b style="font-size:23px">${t}</b>${sub ? `<div class="k" style="font-size:19px">${sub}</div>` : ''}</span><span>›</span></div>`;
const SCENES = [
  title(2, 'The Family tab', 'Everything about<br>your child, in one place',
    'How the Family tab and your child’s page work.'),
  {
    name: 'Family tab',
    html: hdr('Family', 'One card per child', role('logan')) + body(fam(
      scr(`<div class="row"><div class="app-h1">Family</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg)">🛡 Raise a concern</span></div>
        <div class="card" style="padding:16px 20px" data-hl="0+0.6:2" data-tap="2+0.4"><div class="row"><b>Jordan Lee</b><span>›</span></div><div data-hl="1:1+4" style="border-radius:12px">${frow('Next', 'Training, today 6:00 pm')}${frow('Attendance, 4 weeks', '11 of 12 sessions')}${frow('Checked in', '5 of the last 7 days')}${frow('Injuries', 'None current')}</div>
          <div style="border-top:2px solid var(--app-line);margin-top:10px;padding-top:8px;font-size:21px;font-weight:700">ⓘ 2 changes since you last looked</div></div>
        <div class="card" style="padding:16px 20px"><div class="row"><b>Riley Lee</b><span>›</span></div>${frow('Next', 'Training, Wed 9 Dec 5:00 pm')}${frow('Injuries', 'None current')}
          <div style="border-top:2px solid var(--app-line);margin-top:10px;padding-top:8px;font-size:21px;font-weight:700" data-hl="1+4:2">ⓘ Choose who sees their check-ins<br>ⓘ Medical details to add</div></div>
        ${childRow('Add another child', 'With their link code, or a child who won’t use the app')}`)), 400),
    captions: [
      'The **Family** tab has one card for each child you’re linked to.',
      'It says how they’re going: what’s next, their attendance, check-ins and injuries. Anything for you to do is under that, in bold.',
      'Tap a card to open your child’s page.',
    ],
  },
  {
    name: 'Child page',
    html: hdr('Family', 'Your child’s page', role('logan') + role('jordan')) + body(fam(
      scr(`<div class="app-h1" style="font-size:40px">Jordan Lee</div>
        <div data-hl="0+0.5:1" style="border-radius:20px">${cr('Attendance', 'At 11 of 12 sessions in 4 weeks')}</div>
        <div data-hl="1:2" style="border-radius:20px">${cr('Game goals', 'Goals and reflections')}${cr('Check-ins', 'Check-ins and notes, last four weeks')}${cr('Injuries', 'No current injuries')}</div>
        <div data-hl="2:3" style="border-radius:20px">${cr('Consent', 'Check-ins: yes · Injuries: yes')}${cr('Medical and emergency', 'Emergency contacts and medical details')}</div>
        <div data-hl="3:4" style="border-radius:20px">${cr('What’s changed', '2 new')}${cr('Who has viewed their records', '')}</div>`)), 380),
    captions: [
      'It has everything for that one child, always in the same order. **Attendance** comes first.',
      'Then **Game goals**, **Check-ins** and **Injuries**.',
      'Then **Consent**, and **Medical and emergency** details.',
      'And **What’s changed** and **Who has viewed their records**. A row is left out if the club doesn’t use that feature.',
    ],
  },
  {
    name: 'Copies',
    html: hdr('Family', 'You see what they’re sent') + body(stack(
      point('✉', 'Every message', 'sent to your child, as your copy', '#2274A5', 0) +
      point('📅', 'Their calendar', 'you follow them into and out of squads and teams', 'var(--app-accent)', 1) +
      point('🩹', 'Injuries', 'report them and ask for clearance, as your child can', '#F28B82', 2) +
      point('🎂', 'At 18', 'your access to their records ends', '#4ADE80', 3)), 380),
    captions: [
      'You get a copy of every message sent to your child, saying it’s for them.',
      'You see their squads’ and teams’ calendars, and follow them in and out of squads and teams.',
      'You can report injuries and ask for clearance, just as your child can. The injury video shows how.',
      'When your child turns 18, these end and their records are theirs alone.',
    ],
  },
  end(['One card per child in <b>Family</b>', 'A bold line with <b>!</b> is something for you', 'Their page always has the same order'], 'Giving consent'),
];
