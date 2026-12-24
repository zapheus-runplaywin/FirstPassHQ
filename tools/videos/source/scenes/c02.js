SERIES.label = 'For Child Safety Officers'; SERIES.total = 10;
const SCENES = [
  title(2, 'Opening a<br>concern', 'And recording<br>what you did',
    'How a concern reaches you, what it shows, and how to record each step.'),
  {
    name: 'Where concerns come from',
    html: hdr('Concerns', 'How they reach you', role('jo')) + body(stack(
      point('🛡', 'Raise a concern', 'any member, from the top of every tab', 'var(--app-accent)', 0) +
      point('♥', 'From a check-in', 'Something worrying you? Tell the club safely', '#F472B6', 1) +
      point('✉', 'Report this message', 'with a copy of the message, kept for good', '#2274A5', 2) +
      point('C', 'A reference', 'such as C-0007, shown to whoever raised it', '#94A3B8', 3)), 380),
    captions: [
      'Any member can tap **Raise a concern**, at the top of every tab.',
      'An athlete can also use **Something worrying you? Tell the club safely** on their daily check-in.',
      'A concern raised with **Report this message** keeps its own copy of the message, so it stays the same even if the message is removed.',
      'Every concern gets a short reference, such as **C-0007**. The person who raised it sees that and its status.',
    ],
  },
  {
    name: 'Open it',
    html: hdr('Concerns', 'Open the concern', role('jo')) + body(cso(
      scr(`${back('Concerns')}<div class="app-h1" style="font-size:36px">Concern</div>
        <div class="redbox" data-hl="2:3"><b>ⓘ Child abuse or a serious crime?</b><div>Refer it to Police and the governing body straight away, and record it below. Don’t try to resolve it within the club.</div></div>
        <div class="card" data-hl="0+0.5:2"><b>C-0007 · Received · raised Fri, Dec 4</b>
          <div style="font-size:23px;margin:6px 0">At training on Thursday an adult kept messaging the 15s on their personal phones.</div>
          <div class="k" style="font-size:21px">Happened: 3/12/2026<br>Child’s safety involved: Yes<br>Raised by: Logan<br>Contact: 0400 000 000, after 5pm<br>Raised from: Raise a concern</div></div>`)), 400),
    captions: [
      'Tap a concern in the register to open it.',
      'It shows what was raised, by whom (unless they hid their name), how to contact them, and where it was raised from.',
      'While a concern that may involve a child’s safety is open and not referred, a red note says to refer child abuse or a serious crime to Police and the governing body straight away.',
    ],
  },
  {
    name: 'Record what you did',
    html: hdr('Concerns', 'Record what you did', role('jo')) + body(cso(
      scr(`<div class="sec">Record what you did</div>
        <div class="lbl">Note</div><div class="inp" style="min-height:110px"><span data-type="0+0.6">Spoke to Logan. Reported to State netball, ref SN-2231.</span></div>
        <div class="btn2" data-hl="1:2" data-tap="1+1.5">Referred to State netball</div>
        <div class="btn2" data-hl="1+0.4:2">Referred to Police</div>
        <div class="btn2" data-hl="2:3">Add note</div>
        <div class="lbl">Change status</div><span class="pill" data-on="3+0.6">Being looked into</span><span class="pill">Closed</span>
        <div class="card" style="margin-top:12px" data-cap="4"><b>What’s been done</b><div class="k" style="font-size:21px">Referred to State netball · Mon, Dec 7 by Jo</div></div>`)), 400),
    captions: [
      'Under **Record what you did**, type a note: who you spoke to, what was decided, any reference numbers.',
      'Then tap **Referred to** the governing body, or **Referred to Police**. Either sets the status to Referred.',
      'For anything else, tap **Add note**.',
      'Or **Change status** to **Being looked into**, or **Closed**, with a note saying why.',
      'Every step is kept with who did it and when, under **What’s been done**. Recording one also starts the concern’s clock again.',
    ],
  },
  {
    name: 'The register',
    html: hdr('Concerns', 'The register', role('jo')) + body(stack(
      point('1', 'Red to orange', 'the moment anyone records a step', '#F28C28', 0) +
      point('2', 'Orange to green', 'when it’s closed', '#30A46C', 1) +
      point('⇩', 'Export the register', 'every step, for the committee or an auditor', '#2274A5', 2)), 400),
    captions: [
      'A new concern stays red until someone records a step. Then it turns orange.',
      'It turns green when it’s closed.',
      '**Export the register as a PDF** gives every concern and every step, for the committee, the governing body or an auditor. It leaves out any concern about you.',
    ],
  },
  end(['Open a concern from the register', 'Refer child abuse to Police straight away', 'Record every step: who, what, when'], 'Who a concern is about'),
];
