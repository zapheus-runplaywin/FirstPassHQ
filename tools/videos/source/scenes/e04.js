SERIES.label = 'For everyone'; SERIES.total = 5;
const SCENES = [
  title(4, 'Raising<br>a concern', 'For anything<br>that worries you',
    'How anyone at the club can raise a concern, who sees it, and how to follow it.'),
  {
    name: 'Where it is',
    html: hdr('Always there', 'Raise a concern', role('sam')) + body(phone(
      scr(`<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid #F1C40F;background:#000" data-hl="0+0.5:2" data-tap="2+1.2">🛡 Raise a concern</span></div>
        <div class="sec">My squads and teams</div><span class="pill on">17 & Under · Team</span><div class="mini">Team · Manager</div>
        <div class="card" style="margin-top:20px" data-cap="2"><b>Also on</b><div class="k">the daily check-in, every injury, and every message, as <b style="color:#fff">Report this message</b></div></div>`), 'Team'), 400),
    captions: [
      '**Raise a concern** is at the top of every tab, and under **Safety** in the **Me** tab.',
      'It’s for anyone signed in. Use it for anything that worries you about a child, or about how someone at the club behaves. You don’t need to be sure.',
      'The same link is on the daily check-in, on every injury, and on every message, as **Report this message**.',
    ],
  },
  {
    name: 'Who to talk to',
    html: hdr('Raise a concern', 'Who to talk to first', role('sam')) + body(phone(
      scr(`${back('Team')}<div class="app-h1" style="font-size:38px">Raise a concern</div>
        <div class="redbox" data-hl="1:2">If a child is in danger now, call Police on <b>000</b></div>
        <div class="card" data-hl="0+0.5:1"><b>Child Safety Officer</b><div class="k">Jo · tap to call</div></div>
        <div class="card" data-hl="0+0.5:1"><b>Complaints Manager</b><div class="k">Robin · tap to call</div></div>
        <div class="card" data-hl="1:2"><b>Kids Helpline</b><div class="k">1800 55 1800</div></div>
        <div class="card" data-hl="1:2"><b>Safe Sport Hotline</b></div>`), 'Team'), 400),
    captions: [
      'The screen starts with who to talk to: the club’s Child Safety Officer and Complaints Manager.',
      'Then services anyone can call: Police on 000, Kids Helpline, and the Safe Sport Hotline. Tap a number to call it.',
    ],
  },
  {
    name: 'Say what happened',
    html: hdr('Raise a concern', 'Say what happened', role('sam')) + body(phone(
      scr(`${back('Team')}<div class="lbl" style="margin-top:0">What happened?</div><div class="inp" data-hl="0+0.5:1" style="min-height:110px"><span data-type="0+0.8">A parent shouted at an umpire after the game.</span></div>
        <div class="lbl">Who is it about?</div><div class="inp" data-hl="1:2" style="min-height:0;padding:12px 20px;color:#A3A3A3">Search coaches, managers, helpers…</div>
        <div class="lbl">Is a child’s safety involved?</div><div data-hl="2:3" style="border-radius:16px"><span class="pill">Yes</span><span class="pill on">No</span><span class="pill">Not sure</span></div>
        <div data-hl="3:4" style="border-radius:16px"><span class="pill on">Show my name</span><span class="pill">Don’t show my name</span></div>
        <div class="btn" data-hl="4:5" data-tap="4+0.8">Send to the club</div>`), 'Team'), 400),
    captions: [
      'Say what happened, in your own words.',
      'Under **Who is it about?** you can name up to 10 coaches, managers, physios, committee members, admins or helpers. The list never shows athletes or parents. Describe anyone else in your words.',
      'Say when it happened, and whether a child’s safety is involved.',
      'Choose **Show my name** or **Don’t show my name**. If you hide it, the people who look into it won’t see who you are, so they can’t ask you more.',
      'Tap **Send to the club**.',
    ],
  },
  {
    name: 'What happens next',
    html: hdr('Raise a concern', 'What happens next', role('sam')) + body(phone(
      scr(`${back('Team')}<div class="sec" style="margin-top:0">Concerns you’ve raised</div>
        <div class="card" data-hl="2:4"><div class="row"><b>C-0007</b><span class="chip ok" data-hl="3:4">Received</span></div><div class="k">Sent today, 4:12 pm</div></div>
        <div class="card" data-cap="0" style="font-size:22px"><b>Seen by</b><div class="k">Child Safety Officers, Complaints Managers and admins. Never anyone you named.</div></div>
        <div class="card" data-cap="1" style="font-size:22px"><b>Your list</b><div class="k">shows only the names you gave</div></div>`), 'Team'), 400),
    captions: [
      'The Child Safety Officers, the Complaints Managers and admins see it straight away. Nobody you named ever does, even if they’re one of them.',
      'Your own list shows the names you gave, never names added later by the people looking into it.',
      '**Concerns you’ve raised**, on the same screen, shows each one with its reference, such as C-0007.',
      'It shows where it’s up to: Received, Referred, Being looked into, or Closed. Quote the reference if you talk to the club about it.',
    ],
  },
  end(['<b>Raise a concern</b> is on every tab', 'Nobody you name sees it', 'Follow it by its reference, such as C-0007'], 'More than one club, and deleting your account'),
];
