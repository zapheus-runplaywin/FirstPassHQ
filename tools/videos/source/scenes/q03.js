SERIES.label = 'For the committee'; SERIES.total = 10;
PEOPLE.morgan = { n: 'Morgan', r: 'Committee · Secretary', c: '#FFFFFF' };
const com = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const SCENES = [
  title(3, 'Surveys for<br>the club', 'Asking members,<br>and reading results',
    'How to send a club survey and read its results.'),
  {
    name: 'New survey',
    html: hdr('Surveys', 'Make a survey', role('morgan')) + flag('If your club uses Surveys', 0) + body(com(
      scr(`${back('Club')}<div class="app-h1" style="font-size:36px">New survey</div>
        <div class="lbl">Title</div><div class="inp"><span data-type="0+0.5">End of season survey</span></div>
        <div class="lbl">Answers</div><span class="pill on" data-hl="1:2">Anonymous</span><span class="pill">Named</span><span class="pill">Name optional</span>
        <div class="lbl">Send to</div><span class="pill on" data-hl="2:3">Everyone</span><span class="pill">A role</span><span class="pill">A squad or team</span>
        <div data-hl="3:4" style="border-radius:16px"><div class="row" style="gap:12px"><div style="flex:1"><div class="lbl">Opens</div><div class="inp">Mon 7 Dec 2026</div></div><div style="flex:1"><div class="lbl">Closes at the end of</div><div class="inp">Mon 21 Dec 2026</div></div></div></div>
        <div class="btn" data-hl="4:5" data-tap="4+1">Send survey</div>`)), 400),
    captions: [
      'Open **Surveys** in the **Club** tab and tap **New survey**. Give it a title.',
      'Choose how answers are kept: **Anonymous**, **Named** or **Name optional**. This can’t change once it’s sent.',
      'Choose who gets it: everyone, a role, or a squad or team. Parents of under 18s get a copy, but only the child answers.',
      'Choose when it opens and closes, then add up to 30 questions: choices, ratings or written answers.',
      'Tap **Send survey**. Questions can’t change once it’s sent, so everyone answers the same survey.',
    ],
  },
  {
    name: 'Results',
    html: hdr('Surveys', 'Results', role('morgan')) + body(stack(
      point('3', 'Anonymous: once closed', 'and only with at least 3 answers', '#2274A5', 0) +
      point('👤', 'Named: from your target', 'until then, who still has to answer', 'var(--app-accent)', 1) +
      point('⇩', 'PDF or spreadsheet', 'files with names: keep them safe', '#4ADE80', 2)), 400),
    captions: [
      'Open it from **Club surveys** and tap **See results**. An anonymous survey shows results only once it’s closed, or everyone has answered, and at least 3 have.',
      'A named survey shows each person’s answers once it reaches its target. Until then you see who hasn’t answered, so you can remind them.',
      'Download a PDF summary or a spreadsheet. Files with members’ names leave the app, so keep them safe and delete them when you’re done.',
    ],
  },
  end(['Anonymous can’t be changed later', 'Questions are fixed once sent', 'Results keep anonymous answers safe'], 'Check-in averages'),
];
