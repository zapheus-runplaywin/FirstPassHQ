SERIES.label = 'For statisticians'; SERIES.total = 1;
PEOPLE.riley = { n: 'Riley', r: 'Statistician', c: '#FDE68A' };
const tabBar = (names, on) => `<div class="tabs">${names.map((t) => `<div class="${t === on ? 'on' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[t]}</svg>${t}</div>`).join('')}</div>`;
const sphone = (screens, on) => `<div class="phone" style="left:220px; top:5px;"><div class="sb"><span>9:41</span><span>●●● ▮</span></div>${screens}${tabBar(['Today', 'Calendar', 'Messages'], on)}</div>`;
const SCENES = [
  title(1, 'Your role as<br>statistician', 'What HQ gives you,<br>and what it needs',
    'What a statistician sees in HQ, the check the role needs, and where the stats go.'),
  {
    name: 'What you see',
    html: hdr('Today', 'What you see in HQ', role('riley')) + body(sphone(
      scr(`<div class="mini">Mon Dec 7</div><div class="me-row" style="margin-top:14px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Riley</div><div class="app-sub">Statistician</div></div><span class="me-chev">›</span></div>
        <div class="card" data-hl="1:2"><div class="sec" style="margin-top:0">Next up</div><b>Round 6 v Comets</b> · Sat 2:00 PM<div class="k">17 & Under · Court 1</div></div>
        <div class="card" data-hl="1:2"><b>Round 6 v Storm</b> · Sat 3:30 PM<div class="k">Open A · Court 2 · Straight after</div></div>
        <div class="card" data-hl="2:3" style="font-size:22px"><b>✉ To Statisticians</b><div class="k">Morgan: Tablets are charged and in the office.</div></div>`), 'Today'), 400),
    captions: [
      'Statisticians record live game stats on a tablet, in FirstPass Vantage. Coaches watch them live in FirstPass Vision. This video covers what the role means in HQ.',
      'Your calendar shows every match the club brings in from PlayHQ, because you may record any of the club’s games.',
      'You get messages sent to the whole club, and to the Statistician role.',
      'Being a statistician doesn’t put you in a squad or team. On its own, it shows you no check-ins, injuries, attendance or game goals.',
    ],
  },
  {
    name: 'The check',
    html: hdr('Working With Children', 'The role needs a check') + body(stack(
      point('✓', 'A current check', 'or an application being assessed, or a volunteer exemption', 'var(--app-accent)', 0) +
      point('📹', 'Never with children?', 'an admin can exempt you, with the reason', '#2274A5', 1) +
      point('⏸', 'If it lapses', 'the role pauses, in HQ and in Vantage', '#F28B82', 2)), 380),
    captions: [
      'Statisticians often sit courtside at junior games, so the role needs a current Working With Children Check, an application being assessed, or a volunteer exemption, such as a parent recording their own child’s games.',
      'If you only record opens games, or code from video, and never work with children, an admin can exempt you with the reason.',
      'The day after a recorded check expires, the role pauses, in HQ and in Vantage, until a check, an application or an exemption is recorded. Today tells you, with **Add your card**.',
    ],
  },
  {
    name: 'Games and stats',
    html: hdr('Game day', 'Where the stats go') + body(stack(
      point('📊', 'Vantage', 'you record the game on a tablet, signed in with your HQ account', '#F75C03', 0) +
      point('👀', 'Vision', 'the game’s coaches and managers follow it live', '#2274A5', 1) +
      point('🤝', 'A helper', 'a second statistician can do substitutions and corrections', '#4ADE80', 2) +
      point('🔒', 'Who doesn’t see games', 'athletes, parents, physios and the committee', '#A78BFA', 3)), 380),
    captions: [
      'You record games in Vantage, signed in with the same account you use for HQ. Statisticians see every game the club records.',
      'A game’s coaches and managers follow their own team’s game live in Vision, and can open it afterwards.',
      'A game can have a second statistician as its helper. The recorder turns the helper on, and shares the game’s six-digit pair code. The helper does substitutions and corrections only.',
      'Athletes, parents, physios and the committee don’t see games. After a finished game, an athlete’s coaches see that athlete’s own figures beside their game goals.',
      'That’s why the line-up should hold each athlete’s name as HQ has it.',
    ],
  },
  {
    name: 'Good to know',
    html: hdr('Statisticians', 'Good to know') + body(stack(
      point('+', 'Alongside another role', 'such as a manager, or an athlete 18 or over who isn’t playing', 'var(--app-accent)', 0) +
      point('🏆', 'Awards', 'statisticians don’t vote, unless another role of theirs does', '#2274A5', 1) +
      point('⏹', 'Stand-downs', 'the role stops at once, even during a game', '#F28B82', 2)), 380),
    captions: [
      'Any member but a guest or temporary helper can be a statistician, alongside another role, such as a manager, or an athlete 18 or over who isn’t playing.',
      'Statisticians don’t vote in club awards, unless they also hold a role that votes.',
      'If an admin stands a statistician down, the role stops at once, even during a game. The stats saved so far stay with the game, and an admin can finish it.',
    ],
  },
  end(['Your calendar shows every PlayHQ match', 'The role needs a check, an application or an exemption', 'Record in Vantage, coaches watch in Vision'], ''),
];
