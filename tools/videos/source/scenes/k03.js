SERIES.label = 'For Complaints Managers'; SERIES.total = 7;
const SCENES = [
  title(3, 'Who a concern<br>is about', 'And seeing a<br>child’s parents',
    'How to name who a concern is about, and how to find a child’s parents.'),
  {
    name: 'Who it’s about',
    html: hdr('Concerns', 'Who it’s about', role('robin')) + body(cso(
      scr(`${back('Concern')}<div class="lbl">Who it’s about</div>
        <div class="inp"><span data-type="0+0.6">Jor</span></div>
        <div class="card" style="margin-top:8px" data-cap="0+1.6" data-hide="1+0.6"><div class="reg" style="border:0" data-tap="1">Jordan Lee <span class="mini">Athlete</span></div></div>
        <div class="row" style="justify-content:flex-start;gap:10px;flex-wrap:wrap;margin-top:12px" data-cap="1+0.6">
          <span class="pill on">Jordan Lee ✕</span><span class="pill on" data-cap="2">Mia Chen ✕</span></div>
        <div class="mini" style="margin-top:8px" data-cap="2+0.4">2 of 10</div>
        <div class="card" style="margin-top:14px" data-cap="3"><b>History</b><div class="k" style="font-size:21px">Added: Jordan Lee · Mon, Dec 7 by Robin<br>Added: Mia Chen · Mon, Dec 7 by Robin</div></div>`)), 400),
    captions: [
      'On the concern, type a name under **Who it’s about**. Every approved member can be found: athletes, parents and guests too.',
      'Tap the person. They show in the box at once, with a ✕ to take them off.',
      'You can name up to 10 people.',
      'Each change is saved at once and kept in the history.',
    ],
  },
  {
    name: 'What naming does',
    html: hdr('Concerns', 'What naming someone does') + body(stack(
      point('🚫', 'They never see it', 'even if they’re an admin or handle concerns', '#E5484D', 0) +
      point('👪', 'Nor their parents', 'nor the parents of whoever raised it', '#F28C28', 1) +
      point('🔒', 'Their records are kept', 'nothing removed while the concern names them', '#2274A5', 2)), 400),
    captions: [
      'From then on, nobody named can see the concern, even an admin or someone who handles concerns.',
      'Nor can the parents of anyone named, or of whoever raised it.',
      'While a concern names someone, nothing about them is removed under the club’s record keeping, even once it’s closed. Their records are kept as a legal hold.',
    ],
  },
  {
    name: 'A child’s parents',
    html: hdr('Concerns', 'A child’s parents', role('robin')) + body(cso(
      scr(`<div class="card" data-hl="0+0.5:1"><b>Jordan Lee’s parents and guardians</b>
          <div style="font-size:23px">Logan Lee · logan@example.com</div>
          <div class="sec">Mia Chen’s parents and guardians</div>
          <div style="font-size:23px">Kim Chen · kim@example.com</div>
          <div class="k" style="font-size:21px;margin-top:10px" data-hl="1:2">Verified parents and guardians only. Think before contacting them if the concern may be about home.</div>
          <div class="k" style="font-size:21px;margin-top:10px" data-hl="2:3">Looked at by Robin · Mon, Dec 7, 2026</div></div>`)), 400),
    captions: [
      'When a concern names a child under 18, it shows the child’s verified parents and guardians, with their email.',
      'So you know who the right parent is without asking an admin. Think before contacting them if the concern may be about home.',
      'Each look is kept with the concern as **Looked at by**, never in the child’s record views, because parents read those.',
      'Looking doesn’t count as acting: a new concern stays red until you record a step.',
    ],
  },
  end(['Name up to 10 people it’s about', 'They and their parents never see it', 'A child’s verified parents show on it'], 'Concern clocks and escalation'),
];
