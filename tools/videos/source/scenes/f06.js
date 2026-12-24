SERIES.label = 'For physios'; SERIES.total = 10;
const ptiles = (at = {}) => `<div class="row" style="gap:12px;align-items:stretch">
  <div class="card tile" ${at.i || ''}><b>Injuries</b><div class="big">2</div><div class="k">current injuries</div><div class="warn">ⓘ 1 waiting for you</div></div>
  <div class="card tile" ${at.c || ''}><b>Check-ins</b><div class="big">10/12</div><div class="k">athletes checked in today</div></div></div>`;
const ptop = (at = {}) => `<div class="row"><div class="app-h1">Team</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg)">🛡 Raise a concern</span></div>${ptiles(at)}`;
const field = (l, v, at = '') => `<div class="lbl">${l}</div><div class="inp" ${at}>${v}</div>`;
const SCENES = [
  title(6, 'Concussion', 'If in doubt,<br>sit them out',
    'How a possible concussion works in HQ, and what only a physio can do.'),
  {
    name: 'Possible concussion',
    html: hdr('Concussion', 'A possible concussion', role('finley') + role('ella')) + body(phone(
      scr(`${back('Injuries')}<div class="app-h1" style="font-size:38px">Head knock</div><div class="app-sub">Ella Brooks</div>
        <div class="card" style="font-size:22px" data-hl="0+0.6:1"><b>Possible concussion</b><div>If in doubt, sit them out. They need to see a doctor, and they can’t train or play until they’re cleared. Clearance needs a doctor’s clearance and only a physio can endorse it.</div></div>
        <div class="reg" data-hl="1:2"><span>Clearance from</span><span class="k">Sun 27 Dec</span></div>
        <div class="reg"><span>Restrictions</span><span class="k">No training or playing</span></div>`), 'Team'), 400),
    captions: [
      'Any knock to the head, face or neck, or any sign of concussion, is a possible concussion. If in doubt, sit them out.',
      'The injury shows **Possible concussion** at the top, and **Clearance from**: 21 days after the injury, or 12 if the club chose it for an elite program.',
      'HQ follows Netball Australia’s concussion policy.',
    ],
  },
  {
    name: 'Only a physio',
    html: hdr('Concussion', 'Only a physio') + body(stack(
      point('📄', 'A doctor’s clearance', 'attached, and marked as one', '#2274A5', 0) +
      point('✓', 'Only a physio endorses it', 'never a coach', '#4ADE80', 1) +
      point('✕', 'Only a physio rules it out', 'once a doctor says it isn’t one', '#F28B82', 2) +
      point('⏳', 'Clear to play waits', 'for the club’s minimum days', 'var(--app-accent)', 3)), 380),
    captions: [
      'To be cleared, the athlete needs a doctor’s clearance attached, marked **This is a doctor’s clearance**.',
      'Only a physio endorses a concussion clearance, never a coach. A committee member then accepts it for the record.',
      'Only a physio can switch **Possible concussion** off, in an update, once a doctor has ruled it out. Athletes and parents can mark one, but not unmark it.',
      '**Clear to play** after a suspected concussion waits for the club’s minimum days and needs a doctor’s clearance.',
    ],
  },
  end(['If in doubt, sit them out', 'A doctor’s clearance, then a physio endorses it', 'Only a physio rules it out'], 'Wellbeing flags'),
];
