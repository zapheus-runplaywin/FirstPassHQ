SERIES.label = 'For the committee'; SERIES.total = 10;
PEOPLE.morgan = { n: 'Morgan', r: 'Committee · Secretary', c: '#FFFFFF' };
const com = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const SCENES = [
  title(1, 'Your role on<br>the committee', 'What you look after,<br>and where to start',
    'What HQ gives you as a committee member, and what it needs from you first.'),
  {
    name: 'A check first',
    html: hdr('Your role', 'A check first', role('morgan')) + body(stack(
      point('✓', 'A current check', 'a Working With Children Check, recorded by an admin', '#4ADE80', 0) +
      point('📅', 'The committee checks date', 'without one, your role pauses from that day', 'var(--app-accent)', 1) +
      point('✎', 'Your title', 'such as President or Secretary, under Your details', '#2274A5', 2)), 400),
    captions: [
      'Like coaches, committee members need a current Working With Children Check, recorded by an admin or the WWC Registration Officer, unless an admin exempts you with a reason.',
      'Without one, your committee role pauses from the club’s **committee checks date**. Today tells you when. If your check expires, add the renewed card from **Today**.',
      'Add your title, such as President, Secretary or Treasurer, under **Your details**. Today shows it under your roles.',
    ],
  },
  {
    name: 'The Club tab',
    html: hdr('Every day', 'The Club tab', role('morgan')) + body(com(
      scr(`${clubTop()}
        ${clubRow('People', 'Check-ins, attendance, injuries and 1 more', 'data-hl="0+0.5:1"')}
        ${clubRow('Integrity training', 'Certificates and everyone’s progress', 'data-hl="1:2"')}
        ${clubRow('Season KPIs', 'Coaches’ and managers’ KPIs', 'data-hl="1:2"')}
        ${clubRow('Reports and registers', 'Checks, medical details, training, attendance and awards', 'data-hl="2:3"')}`)), 400),
    captions: [
      'Your **Club** tab groups what you look after. **People** holds check-ins, attendance, injuries and surveys.',
      'Then integrity training and Season KPIs, where your club uses them.',
      'And **Reports**, with the registers if the club keeps them. Each part has its own video in this set.',
    ],
  },
  {
    name: 'What you don’t see',
    html: hdr('Your role', 'Private stays private') + body(stack(
      point('🔒', 'No one’s check-in answers', 'only squad and team averages', '#94A3B8', 0) +
      point('👪', 'Not your own child', 'someone else signs off for them', '#F472B6', 1) +
      point('⏸', 'Paused means paused', 'cards go until a check is recorded', '#E5484D', 2)), 400),
    captions: [
      'You oversee the club’s athletes without seeing anyone’s private check-in answers.',
      'You never accept your own child’s clearance or check their training certificate, and a concern naming your child is never shown to you.',
      'While your role is paused, Today reads **Committee (paused)**, and the committee’s cards go until a check or exemption is recorded. Raise a concern always stays.',
    ],
  },
  end(['A current check keeps your role', 'The <b>Club</b> tab holds your work', 'Averages, never anyone’s answers'], 'Messages to the club'),
];
