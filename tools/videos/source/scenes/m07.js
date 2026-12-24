SERIES.label = 'For managers'; SERIES.total = 10;
const SCENES = [
  title(7, 'Logging<br>an injury', 'When someone’s hurt<br>at training or a game',
    'How to log an injury at training or a game, and what the Injured and Cleared markers mean.'),
  {
    name: 'Log an injury',
    html: hdr('Injuries', 'Hurt at training?', role('sam')) + flag('If your club has turned on Injuries', 0) + body(phone(
      scr(`<div class="row"><div class="app-h1">Team</div></div><div class="row" style="gap:12px;align-items:stretch">
        <div class="card tile"><b>Attendance</b><div class="k">Take attendance and see past sessions</div></div>
        <div class="card tile" data-hl="0+0.6:1" data-tap="1"><b>Injuries</b><div class="k">Log an injury at training or a game</div></div></div>`) +
      scr(`${back('Team')}<div class="app-h1" style="font-size:40px">Log an injury</div>
        <div class="lbl">Athlete</div><div class="inp" data-hl="2:2+1.5">Mia Chen</div>
        <div class="lbl">Where is the injury?</div><div class="inp"><span data-type="2+1">Right wrist</span></div>
        <div class="lbl">What happened?</div><div class="inp" style="min-height:110px"><span data-type="2+2">Fell on it at training. Iced.</span></div>
        <div class="lbl">When did it happen?</div><span class="pill on">Today</span><span class="pill">Yesterday</span>`, 'data-cap="1"') + scr(`<div class="lbl" style="margin-top:0">Restrictions (optional)</div><div class="inp" style="color:var(--app-muted)">For example, no jumping or tumbling</div><div class="lbl">Expected back</div><div class="inp"></div><div class="card row" style="margin-top:16px" data-hl="3:4"><span style="font-size:22px">Possible concussion: a knock to the head, face or neck, or any sign of concussion</span><span class="tg"></span></div><div class="btn" data-tap="4+0.4">Log injury</div>`, 'data-cap="3"'), 'Team'), 400),
    captions: [
      'When an athlete is hurt at training or a game, log it there and then.',
      'In the **Team** tab, tap **Injuries**: **Log an injury at training or a game**.',
      'Choose the athlete. Say where it is and what happened, including any first aid, and when.',
      'For a knock to the head, face or neck, or any sign of concussion, switch on **Possible concussion**. If in doubt, sit them out.',
      'Tap **Log injury**.',
    ],
  },
  {
    name: 'What happens next',
    html: hdr('Injuries', 'What happens next', role('mia') + role('finley')) + body(stack(
      point('🔔', 'Told straight away', 'the athlete and their parents', 'var(--app-accent)', 0) +
      point('📋', 'On their injury record', 'they add the physio’s updates and ask for clearance', '#2274A5', 1) +
      point('🔒', 'Private', 'managers don’t see injury records, even ones they log', '#F28B82', 2)), 400),
    captions: [
      'The athlete and their parents or guardians are told straight away.',
      'It goes on the athlete’s injury record. From there, they add the physio’s updates and ask for clearance.',
      'Injury records are private. Managers don’t see them, including the ones they log.',
    ],
  },
  {
    name: 'Injured and Cleared',
    html: hdr('Your team', 'Who can train?', role('sam')) + body(phone(
      scr(`<div class="sec" style="margin-top:4px">People</div><div class="mini">12 athletes · 3 staff</div>
        <div class="reg" data-hl="0+0.5:1"><span>Priya Shah <span class="mini">Athlete</span></span><span class="y">ⓘ Injured</span></div>
        <div class="reg" data-hl="1:2"><span>Jordan Lee <span class="mini">Athlete</span></span><span class="g">Cleared</span></div>
        <div class="reg"><span>Mia Chen <span class="mini">Athlete</span></span></div>
        <div class="reg"><span>Ella Brooks <span class="mini">Athlete</span></span></div>`), 'Team'), 400),
    captions: [
      'In your team’s people, **Injured** beside a name means they’re not cleared yet.',
      '**Cleared** shows in green for 14 days after they’re cleared, so you know who can train.',
      'It never says more, and tapping the name opens nothing.',
    ],
  },
  end(['<b>Injuries</b> in the Team tab, then log it', 'Switch on <b>Possible concussion</b> if in doubt', '<b>Injured</b> and <b>Cleared</b> show who can train'], 'Medical and emergency details'),
];
