SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const childRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const SCENES = [
  title(12, 'Raising a<br>concern', 'If something<br>worries you',
    'What to do if something worries you about a child, or how someone at the club behaves.'),
  {
    name: 'Raise a concern',
    html: hdr('Safety', 'Raise a concern', role('logan')) + body(fam(
      scr(`<div class="row"><div class="app-h1">Family</div><span class="pill" style="margin:0;border:2px solid #F1C40F;background:#000" data-hl="0+0.8:1" data-tap="1">🛡 Raise a concern</span></div>`) +
      scr(`${back('Family')}<div class="app-h1" style="font-size:36px">Raise a concern</div>
        <div class="sec">Who to talk to</div>
        <div class="reg"><span>Child Safety Officer</span><span class="app-back" style="margin:0">Call</span></div>
        <div class="reg"><span>Complaints Manager</span><span class="app-back" style="margin:0">Call</span></div>
        <div class="reg" data-hl="2:3"><span>Safe Sport Hotline</span><span class="app-back" style="margin:0">Call</span></div>
        <div class="reg"><span>Police · 000</span><span class="app-back" style="margin:0">Call</span></div>
        <div class="lbl">What happened?</div><div class="inp"><span data-type="3+0.5">Something I saw at training on Thursday</span></div>`, 'data-cap="1+0.6"')), 400),
    captions: [
      'Worried about a child, or how someone at the club behaves? You don’t need to be sure.',
      '**Raise a concern** is at the top of every tab.',
      'It starts with who to talk to: the club’s Child Safety Officer and Complaints Manager, and services such as Police and the Safe Sport Hotline. Tap to call.',
      'Then say what happened.',
    ],
  },
  {
    name: 'Send it',
    html: hdr('Safety', 'Send it to the club', role('logan')) + body(fam(
      scr(`<div class="lbl">Who is it about? (optional)</div><div class="inp mini">Start typing a name</div>
        <div class="mini" style="margin-top:6px" data-hl="0+1:1">Never lists athletes or parents</div>
        <div class="lbl">Is a child’s safety involved?</div><span class="pill on">Yes</span><span class="pill">No</span><span class="pill">Not sure</span>
        <div class="lbl">Your name</div><span class="pill on" data-hl="1:2">Show my name</span><span class="pill">Don’t show my name</span>
        <div class="btn" data-tap="2">Send to the club</div>
        <div class="card" style="margin-top:20px" data-cap="3"><b>Concerns you’ve raised</b><div class="reg"><span>C-0007</span><span class="k">Received</span></div></div>`)), 400),
    captions: [
      'You can name up to 10 adults it’s about. They never see it. Describe anyone else in your own words.',
      'Choose **Show my name**, or **Don’t show my name**. If you hide it, they can’t ask you more.',
      'Tap **Send to the club**. The Child Safety Officers, Complaints Managers and admins see it straight away.',
      '**Concerns you’ve raised** shows each one’s reference and where it’s up to.',
    ],
  },
  end(['<b>Raise a concern</b> is on every tab', 'Nobody you name sees it', 'Quote the reference, such as C-0007'], 'Code of conduct, training and surveys'),
];
