SERIES.label = 'For everyone'; SERIES.total = 5;
const concernTop = () => `${back('Team')}<div class="app-h1" style="font-size:36px;margin-bottom:14px">Raise a concern</div>`;
const SCENES = [
  title(4, 'Raising<br>a concern', 'For anything<br>that worries you',
    'How anyone at the club can raise a concern, who sees it, and how to follow it.'),
  {
    name: 'Where it is',
    html: hdr('Always there', 'Raise a concern', role('sam')) + body(phone(
      scr(`<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg)" data-hl="0+0.5:2" data-tap="2+1.2">🛡 Raise a concern</span></div>
        <div class="sec">My squads and teams</div><span class="pill on">17 & Under · Team</span><div class="mini">Team · Manager</div>
        <div class="card" style="margin-top:20px" data-cap="2"><b>Also on</b><div class="k">the daily check-in, every injury, and every message, as <b style="color:#fff">Report this message</b></div></div>`), 'Team'), 400),
    captions: [
      '**Raise a concern** is at the top of every tab, and under **Safety** in **Me**.',
      'It’s for anyone signed in. Use it for anything that worries you about a child, or about how someone at the club behaves. You don’t need to be sure.',
      'The same link is on the daily check-in, on every injury, and on every message, as **Report this message**.',
    ],
  },
  {
    name: 'Who to talk to',
    html: hdr('Raise a concern', 'If you need to talk now', role('sam')) + body(phone(
      scr(`${concernTop()}
        ${call000('data-hl="0+0.5:1"', `<div style="font-size:22px;margin-top:10px">Child Safety Officer: Jo<br>Complaints Manager: Robin</div>${helpline('State netball association', '<span class="y">Complaints form</span>', '1800 000 000')}${helpline('Kids Helpline', 'For young people, any time, free', '1800 55 1800')}${helpline('Safe Sport Hotline', 'Abuse or harm in sport', '1800 161 361')}<div class="y" style="margin-top:10px;font-size:22px">The club’s safeguarding policy</div>`, 'data-hl="1:3"')}
        ${cstep(1, 'What happened?')}`), 'Team'), 400),
    captions: [
      'At the top is **Call 000**, for a child in danger now. It stays there on every step.',
      'Under it, **Helplines and club contacts** opens in one tap: the club’s Child Safety Officer and Complaints Manager, and the sport’s governing body if the club has added it.',
      'Then services anyone can call: Kids Helpline, and the Safe Sport Hotline. Tap a number to call it.',
    ],
  },
  {
    name: 'Say what happened',
    html: hdr('Raise a concern', 'Say what happened', role('sam')) + body(phone(
      scr(`${cstep(1, 'What happened?')}<div class="lbl">In your own words</div><div class="inp" data-hl="0+0.5:1" style="min-height:160px"><span data-type="0+0.8">A parent shouted at an umpire after the game.</span></div>
        <div data-hl="1:2" style="border-radius:16px"><div class="lbl">Is a child’s safety involved?</div><span class="pill">Yes</span><span class="pill" data-on="1+1">No</span><span class="pill">Not sure</span></div>
        ${foot('<div class="btn" data-tap="1+3.4">Next: who it’s about</div>')}`) +
      scr(`${cstep(2, 'Who and when?')}<div data-hl="2:3" style="border-radius:16px"><div class="lbl">Who is it about? (optional) <span style="font-weight:400;color:var(--app-muted)">1 of 10</span></div>
        <div class="mini">Search the club’s coaches, managers, physios, committee and admins.</div>
        <div class="lbl" style="font-size:22px">Search by name</div><div class="inp" style="min-height:0;padding:12px 20px;color:var(--app-muted)">Name</div>
        <div style="border:2px solid var(--app-line);border-radius:16px;padding:10px;margin-top:10px"><span class="pill on" style="margin:0">Alex Kim ✕</span></div></div>
        <div data-hl="3:4" style="border-radius:16px"><div class="lbl">Anyone else, in your words (optional)</div><div class="inp" style="min-height:0;padding:12px 20px"><span data-type="3+0.5">A parent of a player from the other team</span></div></div>
        <div data-hl="4:5" style="border-radius:16px"><div class="lbl">When did it happen? (optional)</div>${dfield('Sat 5 Dec 2026', 'style="min-height:0;padding:12px 20px"')}</div>
        ${foot('<div class="btn2">Back</div><div class="btn" data-tap="4+2">Next: your name</div>')}`, 'data-cap="2"'), 'Team'), 400),
    captions: [
      'Then three short steps. First, say what happened, in your own words.',
      'Say whether a child’s safety is involved: **Yes**, **No** or **Not sure**. Then tap **Next**.',
      'Under **Who is it about?** search by name and tap to add up to 10 coaches, managers, physios, committee members, admins or helpers. The list never shows athletes or parents.',
      'Describe anyone else under **Anyone else, in your words**.',
      'You can say when it happened, too.',
    ],
  },
  {
    name: 'Send it',
    html: hdr('Raise a concern', 'Your name, then send', role('sam')) + body(phone(
      scr(`${cstep(3, 'Show your name?')}<div data-hl="0:1" style="border-radius:16px;padding:6px"><span class="pill on">Show my name</span><span class="pill">Don’t show my name</span></div>
        <div data-hl="1:2" style="border-radius:16px"><div class="lbl">Can they contact you about it?</div><span class="pill on">Yes</span><span class="pill">No</span>
        <div class="lbl">Best way to reach you (optional)</div><div class="inp" style="min-height:0;padding:12px 20px"><span data-type="1+0.8">After 5 pm is best</span></div></div>
        ${foot('<div class="btn2">Back</div><div class="btn" data-tap="2+0.6">Send to the club</div>')}`), 'Team'), 400),
    captions: [
      'Last, choose **Show my name** or **Don’t show my name**. If you hide it, the people who look into it won’t see who you are, so they can’t ask you more.',
      'If you show your name, say whether they can contact you, and how.',
      'Tap **Send to the club**.',
    ],
  },
  {
    name: 'What happens next',
    html: hdr('Raise a concern', 'What happens next', role('sam')) + body(phone(
      scr(`${concernTop()}
        <div class="card" data-hl="0:2"><b>Thank you for telling us</b><div class="k" style="font-size:22px">The club’s Child Safety Officers, Complaints Managers and admins can see it now. You can see where it’s up to below. If a child is in danger, call 000.</div></div>
        <div class="lbl" data-cap="2">Concerns you’ve raised</div>
        <div class="card" data-hl="2:4" style="font-size:23px">C-0007 · Wed 9 Dec 2026 · A parent of a player from the other team<div class="k" data-hl="3:4">Received</div></div>`), 'Team'), 400),
    captions: [
      'The Child Safety Officers, the Complaints Managers and admins see it straight away. Nobody you named ever does, even if they’re one of them.',
      'Your own list shows only what you gave, never names added later by the people looking into it.',
      '**Concerns you’ve raised**, on the same screen, shows each one with its reference, such as C-0007.',
      'It shows where it’s up to: Received, Referred, Being looked into, or Closed. Quote the reference if you talk to the club about it.',
    ],
  },
  end(['<b>Raise a concern</b> is on every tab', 'Nobody you name sees it', 'Follow it by its reference, such as C-0007'], 'More than one club, and deleting your account'),
];
