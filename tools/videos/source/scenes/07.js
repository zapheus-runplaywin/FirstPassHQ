const SCENES = [
  title(7, 'Training<br>load', 'A prompt to talk,<br>not a diagnosis',
    'How training load flags help you notice when an athlete may be doing too much.'),
  {
    name: 'Worth a chat',
    html: hdr('Training load', 'Worth a chat', role('casey')) + flag('If your club has turned on Training load flags', 0) + body(phone(
      scr(`<div class="sec" style="margin-top:0">Needs you</div>${todo('Talk with 1 athlete about their training load', '', 'data-hl="1:2" data-tap="2"')}`) +
      scr(`<div class="app-h1" style="font-size:40px">Training load</div>
        <div class="sec">Worth a chat</div>
        <div class="card" data-hl="2+0.5:3"><div class="row"><b>Jordan Lee</b><span class="chip">Load jumped</span></div><div class="k">5 sessions · 390 minutes in 7 days</div><div class="mini">Load ratio 1.6</div></div>
        <div class="sec">Talked with this week</div><div class="card"><b>Ella Brooks</b><div class="k">3 sessions · 180 minutes</div></div>`, 'data-cap="2"'), 'Team'), 430),
    captions: [
      'Athletes log their training sessions: how long, and how hard, from 1 to 10.',
      'When one may be doing too much, Today says **Talk with N athletes about their training load**.',
      'Under **Worth a chat** is each flagged athlete, with their sessions, minutes and load ratio.',
    ],
  },
  {
    name: 'The four flags',
    html: hdr('Training load', 'Why an athlete is flagged') + body(stack(
      point('↗', 'Load jumped', 'last 7 days well above their last 4 weeks', '#F75C03', 0) +
      point('⏱', 'Hours over age', 'an under 18 did more hours in 7 days than their age', 'var(--app-accent)', 1) +
      point('✚', 'Training while injured', 'a session logged while not cleared', '#F28B82', 2) +
      point('☁', 'Low check-ins as well', 'only alongside another flag', '#60A5FA', 3)), 380),
    captions: [
      '**Load jumped**: their last 7 days are well above their last 4 weeks. Steady training is about 1.0.',
      '**Hours over age**: an athlete under 18 did more hours of sport in a week than their age in years.',
      '**Training while injured**: they logged a session while an injury isn’t cleared.',
      '**Low check-ins as well**: two low check-ins in the same week, added only alongside another flag.',
      'Every flag has **Why this flag**, which opens the study or website it rests on.',
    ],
  },
  {
    name: 'Talked with them',
    html: hdr('Training load', 'After you’ve talked', role('casey') + role('jordan')) + body(phone(
      scr(`${back('Training load')}<div class="app-h1" style="font-size:40px">Jordan Lee</div>
        <div class="card"><div class="row"><b>Load jumped</b><span class="k">ratio 1.6</span></div><div class="app-back" style="margin-top:8px">Why this flag ›</div></div>
        <div class="lbl">Note for coaches (optional)</div><div class="inp" style="min-height:110px"><span data-type="0+0.5">Extra school sport this week. Easing off gym.</span></div>
        <div class="btn" data-tap="1+0.4">Talked with them</div>`), 'Team'), 400),
    captions: [
      'After you’ve talked, add a **Note for coaches** if you like, and tap **Talked with them**.',
      'That closes their flags for 7 days, for all their coaches.',
      'Parents see that you checked in, and what about. Never your note.',
    ],
  },
  {
    name: 'A conversation starter',
    html: hdr('Training load', 'A conversation starter') + body(`<div class="big-card" style="margin:0 60px" data-cap="0">These figures come from what athletes report. They can’t predict injury or illness, and must not be used for <b style="color:var(--app-accent)">selection, medical or return-to-play decisions</b>.</div>
      <div class="big-card" style="margin:30px 60px 0" data-cap="1">Worried about an athlete’s health? Talk to a <b style="color:#4ADE80">qualified health professional</b>.</div>`, 600),
    captions: [
      'Training load is a conversation starter, not a diagnosis. Never use it for selection or medical decisions.',
      'If you’re worried about an athlete’s health, talk to a qualified health professional.',
    ],
  },
  end(['A flag means it may be worth a chat', '<b>Why this flag</b> shows the evidence', '<b>Talked with them</b> closes it for 7 days'], 'Messages'),
];
