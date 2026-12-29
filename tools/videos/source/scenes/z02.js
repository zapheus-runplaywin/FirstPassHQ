SERIES.label = 'More for admins'; SERIES.total = 2;
PEOPLE.dana = { n: 'Dana', r: 'Admin', c: '#94A3B8' };
const SCENES = [
  title(1, 'Session plans<br>for admins', 'Plans for sessions<br>a coach didn’t run',
    'How an admin adds a session plan for any squad or team, finds every plan, and deletes one added by mistake.'),
  {
    name: 'Add a plan',
    html: hdr('Club tab', 'Add a session plan', role('dana')) + body(phone(
      scr(`${back('Session plans')}<div class="app-h1" style="font-size:38px">Add a session plan</div>
        <div class="lbl">Squad or team</div><div class="inp" data-hl="0+0.5:1">20 & Under</div>
        <div class="lbl">Session</div><div class="inp">Strength and conditioning</div>
        <div class="lbl">Run by (optional)</div><div class="inp" data-hl="1:2"><span data-type="1+0.5">Peak Performance Gym</span></div>
        <div class="lbl">Plan</div><div class="inp" style="height:130px">Warm-up, landing drills, core circuit</div>
        <div class="btn" data-hl="2:3" data-tap="2+0.8">Save session plan</div>`), 'Club', undefined, 'Club'), 400),
    captions: [
      'Admins can add a session plan for any squad or team, for example a conditioning session that the club’s strength and conditioning partner runs.',
      'It works like a coach’s plan, with a **Run by** field for whoever ran the session.',
      'The plan shows that an admin added it and is shared the same way a coach shares one.',
    ],
  },
  {
    name: 'Every plan',
    html: hdr('Reports', 'Every plan', role('dana')) + body(stack(
      point('📄', 'Plans, in the report', 'every plan the club has', '#2274A5', 0) +
      point('🗑', 'Delete this plan', 'for everyone, with its photos and files', '#E5484D', 1) +
      point('!', 'It can’t be undone', 'so check it’s the right one', 'var(--app-accent)', 2)), 400),
    captions: [
      'Admins can open every plan, from **Plans** in the **Session plans** report.',
      '**Delete this plan** removes a plan, and its photos and files, for everyone, such as one added by mistake.',
      'It can’t be undone.',
    ],
  },
  end(['Add a plan for any squad or team', '<b>Run by</b> names who ran it', 'Every plan is under <b>Plans</b> in the report'], 'The injury report'),
];
