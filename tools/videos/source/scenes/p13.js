SERIES.label = 'For parents and guardians'; SERIES.total = 13;
const SCENES = [
  title(13, 'Code of conduct,<br>training<br>and surveys', 'Three things the club<br>may ask of your child',
    'How you accept the code of conduct for your child, send in their training certificates, and what you see of their surveys.'),
  {
    name: 'Code of conduct',
    html: hdr('Each season', 'The code of conduct', role('logan')) + flag('If your club asks for it in the app', 0) + body(phone(
      scr(`${back('Today')}<div class="app-h1" style="font-size:34px">Code of conduct for Jordan</div>
        <div class="btn2" data-hl="1:2">Read the code of conduct</div>
        <div class="card" style="margin-top:16px;font-size:22px" data-hl="2:3">I’ve read the club’s code of conduct and gone through it with my child. We’ll both follow it at training, at games and online, and I’ll follow it as a parent or guardian.</div>
        <div class="btn" data-hl="2:3" data-tap="2+1.4">I agree</div>`), 'Today', undefined, 'Family'), 400),
    captions: [
      'If the club asks for it in the app, each season your to-do list shows **Accept the code of conduct for** your child. A child under 18 doesn’t accept it themselves.',
      'Read it, and go through it with your child.',
      'Then tap **I agree**. You accept it for both of you.',
      'Once one parent has accepted, it’s done for the season for all of you. Until an admin has verified you, you can’t accept it, and your child’s screen says **Waiting for verification**.',
    ],
  },
  {
    name: 'Training certificates',
    html: hdr('Each season', 'Integrity training', role('logan')) + flag('If your club uses integrity training', 0) + body(phone(
      scr(`${back('Today')}<div class="app-h1" style="font-size:36px">Integrity training</div>
        <div class="card" data-hl="0+0.5:1"><b>Anti-doping for juniors</b><div class="k">For Jordan · Due Fri 18 Dec</div>
          <div class="btn2" style="padding:12px;font-size:22px" data-hl="1:2">Open the course</div>
          <div class="btn" style="padding:12px;font-size:22px" data-hl="2:4" data-tap="2+1">Add a certificate</div></div>
        <div class="mini" data-cap="4">Waiting to be checked</div>`), 'Today', undefined, 'Family'), 400),
    captions: [
      'If your child’s role has integrity training to complete, it shows on your to-do list too, naming your child.',
      'Your child does the course on the provider’s website, from **Open the course**. Save or photograph the certificate.',
      'Either of you can send it in. Tap **Add a certificate**, and tick each course your child completed.',
      'Choose the day, attach the certificate, and tap **Send for checking**.',
      'It shows **Waiting to be checked** until a committee member or admin approves it.',
    ],
  },
  {
    name: 'Surveys',
    html: hdr('Surveys', 'Your child’s surveys') + flag('If your club uses surveys', 0) + body(stack(
      point('📋', 'You get a copy', 'naming your child, so you see what they’re asked', '#2274A5', 0) +
      point('✍', 'Only your child answers', 'except a child who doesn’t use the app', 'var(--app-accent)', 1) +
      point('👁', 'Named surveys', 'you can read your child’s answers once sent', '#4ADE80', 2) +
      point('🔒', 'Anonymous surveys', 'nobody sees their answers, including you', '#A78BFA', 3)), 380),
    captions: [
      'When a survey is sent to your child under 18, you get a copy naming your child, so you can see what they’re asked.',
      'Only your child answers it. The one exception is a child who doesn’t use the app: tap **Answer for** with their name.',
      'If the survey is named, you can read your child’s answers once they’ve sent them.',
      'If it’s anonymous, or your child chose not to give their name, nobody can see their answers, including you.',
      'A survey sent to parents and guardians themselves is yours to answer.',
    ],
  },
  end(['Accept the code of conduct with your child', 'Send in their training certificates', 'Surveys: your child answers, you get a copy'], ''),
];
