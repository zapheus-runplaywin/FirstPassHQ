SERIES.label = 'For the Head Physio'; SERIES.total = 3;
PEOPLE.harper = { n: 'Harper', r: 'Head Physio', c: '#F1C40F' };
const field = (l, v, at = '') => `<div class="lbl">${l}</div><div class="inp" ${at}>${v}</div>`;
const SCENES = [
  title(2, 'The clearance<br>backstop', 'When only you<br>can sign off',
    'Why some clearances can only come to you, once selections are done.'),
  {
    name: 'After selections',
    html: hdr('Clearances', 'After selections', role('harper') + role('priya')) + body(stack(
      point('1', 'Squad phase complete', 'coaches look after their own team only', '#2274A5', 0) +
      point('?', 'Left only in the squad', 'not picked for a team: no coach looks after them', '#F28C28', 1) +
      point('★', 'Physios carry on', 'the squad’s physio, and you, still look after them', 'var(--app-accent)', 2)), 380),
    captions: [
      'When an admin marks a squad’s phase complete, its coaches look after only their own team’s athletes.',
      'An athlete left only in the squad, not picked for a team, then has no coach to endorse a clearance.',
      'Physios carry on. The squad’s physio still looks after them, and so do you, because you look after everyone.',
    ],
  },
  {
    name: 'Your sign-off',
    html: hdr('Clearances', 'Only a physio can', role('harper') + role('priya')) + body(phone(
      scr(`<div class="sec" style="margin-top:0">Waiting for your sign-off</div>
        <div class="card" data-hl="0+0.5:1"><div class="row"><b>Priya Shah</b><span class="chip">Clearance to review</span></div><div class="k">Right hamstring · 20 & Under Squad</div></div>
        <div class="card row" data-hl="1:2"><span>📄 physio-letter.pdf</span><span class="app-back" style="margin:0">View</span></div>
        <div class="btn" data-hl="2:3">Clear to play</div><div class="btn2">Send back</div>`), 'Team'), 400),
    captions: [
      'So Priya’s request comes to you, under **Waiting for your sign-off** and on your **Today**.',
      'Check the proof, as you would for any clearance.',
      'Then **Clear to play** or **Send back**. Admins can’t endorse it for you.',
    ],
  },
  {
    name: 'Without one',
    html: hdr('Clearances', 'If there were no Head Physio', role('admin')) + body(phone(
      scr(`<div class="app-h1">Today</div><div class="sec">Needs you</div>
        <div data-hl="0+0.5:1" style="border-radius:20px">${todo('Nobody can endorse Priya Shah’s clearance', '<span style="color:var(--app-amber)">Stuck</span> · no physio looks after her')}</div>
        <div class="mini" style="margin-top:14px" data-hl="1:2">Make a physio Head Physio, or place one in her squad or team.</div>`), 'Today', undefined, 'Club'), 400),
    captions: [
      'Without a Head Physio, and with no physio in the athlete’s squad or team, every admin’s **Today** shows **Nobody can endorse** the clearance.',
      'It goes once an admin names a Head Physio or places a physio. That’s why a club with physios is wise to have a Head Physio.',
    ],
  },
  end(['After selections, coaches look after their own team only', 'Athletes left in the squad still have you', 'No Head Physio can mean <b>Nobody can endorse</b>'], 'Every athlete, every group'),
];
