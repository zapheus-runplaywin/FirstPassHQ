SERIES.label = 'For the committee'; SERIES.total = 10;
PEOPLE.morgan = { n: 'Morgan', r: 'Committee · Secretary', c: '#FFFFFF' };
const com = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const SCENES = [
  title(5, 'Accepting<br>clearances', 'The committee’s<br>sign-off',
    'How the committee signs off an athlete’s return to play.'),
  {
    name: 'Waiting for you',
    html: hdr('Injuries', 'Waiting for your sign-off', role('morgan')) + flag('If your club uses Injuries', 0) + body(com(
      scr(`${back('Club')}<div class="app-h1" style="font-size:36px">Injuries</div><div class="sec">Waiting for your sign-off</div>
        <div class="card" data-hl="0+0.6:2" data-tap="2"><b>Priya Shah · Right hamstring</b><div><span class="chip" style="border-color:var(--app-amber);color:var(--app-amber)">Waiting for the committee</span></div><div class="k" style="font-size:21px">Endorsed by Finley, physio</div><div class="y" style="font-size:21px">ⓘ Waiting for your sign-off</div></div>
        <div class="sec">Injured athletes</div><div class="card"><b>Jordan Lee · Left ankle</b><div><span class="chip">Injured</span></div></div>`)), 400),
    captions: [
      'When a coach endorses a clearance, or HQ leaves a physio’s with you, it shows under **Waiting for your sign-off** in **Injuries**, and on the to-do list of every committee member who sees injuries.',
      'It turns **Important** after 3 days, and **Urgent** after 7.',
      'Open it.',
    ],
  },
  {
    name: 'Accept',
    html: hdr('Injuries', 'Check, then accept', role('morgan')) + body(com(
      scr(`<div class="card" data-hl="0+0.4:1"><b>Getting cleared to play</b><div class="k" style="font-size:21px">1. Injury confirmed ✓<br>2. Clearance asked for ✓<br>3. Endorsed by a coach or physio ✓</div><div style="font-size:22px"><b>4. Accepted by the committee</b> <span class="y">Your turn</span></div></div>
        <div class="card" data-hl="1:2"><b>Asked for clearance</b><div class="k" style="font-size:21px">GP has cleared me to return.</div><div class="y" style="font-size:22px">📎 GP clearance.pdf · View · Share</div></div>
        <div class="btn" data-hl="2:3" data-tap="2+1">Accept clearance</div><div class="btn2" data-hl="3:4">Send back</div>`)), 400),
    captions: [
      '**Getting cleared to play** shows the four steps, and says **Your turn**.',
      'Tap **View** to read the proof in the app. **Share** saves it to the club’s records, and every share is recorded.',
      'Tap **Accept clearance** to clear them to train and play.',
      'Or **Send back** with a note.',
    ],
  },
  {
    name: 'HQ checks physio clearances',
    html: hdr('Injuries', 'Accepted by HQ', role('morgan')) + body(com(
      scr(`${back('Club')}<div class="app-h1" style="font-size:36px">Injuries</div><div class="sec" data-hl="0+0.4:1">Accepted by HQ, to look over</div>
        <div class="card" data-tap="1"><b>Priya Shah · Right hamstring</b><div><span class="chip ok">Cleared to play</span></div><div class="k" style="font-size:21px">Cleared by Finley, physio</div></div>`) +
      scr(`<div class="card" data-hl="1+0.4:2"><b>Governance checks</b><div class="k" style="font-size:21px">Every check passed, so HQ accepted this clearance for the record.</div>
        <div style="font-size:21px;color:var(--ok)">✓ Cleared by one of the athlete’s physios</div><div style="font-size:21px;color:var(--ok)">✓ Proof is attached</div><div style="font-size:21px;color:var(--ok)">✓ Not a suspected concussion</div></div>
        <div class="btn" data-hl="2:3" data-tap="2+1">Looked over</div><div class="btn2" data-hl="3:4">Send back</div>`, 'data-cap="1"')), 400),
    captions: [
      'When the athlete’s physio clears them, HQ runs the governance checks for you. If every one passes, HQ accepts it for the record, with no to-do, and lists it under **Accepted by HQ, to look over**.',
      'Open it to see each check: their own physio, proof attached, and not a concussion. For an under 18, also the physio’s current check, the letter and not a photo of the injury, and a parent’s consent.',
      'Happy with it? Tap **Looked over**.',
      'Or **Send back** with a note, which makes them injured again. Once someone has looked it over, it can’t be sent back.',
      'If a check fails, it waits for you as before, and **Governance checks** shows which one. A coach’s endorsement and a concussion always wait for you.',
    ],
  },
  {
    name: 'Rules',
    html: hdr('Injuries', 'Good to know') + body(stack(
      point('⚡', 'Physio cleared them?', 'they’re cleared at once; HQ or you accept for the record', '#4ADE80', 0) +
      point('U18', 'Under 18s', 'only committee members with a current check', '#F472B6', 1) +
      point('👪', 'Not your own child', 'someone else accepts', '#94A3B8', 2) +
      point('☰', 'The club may choose', 'which committee members see injuries', '#2274A5', 3)), 400),
    captions: [
      'When the athlete’s physio cleared them, they’re already **Cleared to play**. If HQ’s checks didn’t all pass, accepting records the committee’s sign-off, **for the record**.',
      'An under 18’s injuries and clearances are only for committee members with a current check or a parent volunteer exemption.',
      'Nobody accepts their own child’s clearance.',
      'Your club may choose which committee members see injuries. If you aren’t one, you have no Injuries card.',
    ],
  },
  end(['Endorsed clearances wait for you', 'View the proof, then accept or send back', 'Physio clearances: HQ checks, you look over'], 'Checking training certificates'),
];
