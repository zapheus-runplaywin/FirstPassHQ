SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
// The Raise a concern screen as the app draws it (src/app/concern/new.tsx and
// SafeguardingContactsCard in src/components/safeguarding.tsx).
const link = (t) => `<div style="color:#F1C40F">${t}</div>`;
const line = (t, sub = '') => `<div style="margin-top:12px">${t}${sub ? ` <span class="k">· ${sub}</span>` : ''}</div>`;
const SCENES = [
  title(12, 'Raising a<br>concern', 'If something<br>worries you',
    'What to do if something worries you about a child, or how someone at the club behaves.'),
  {
    name: 'Raise a concern',
    html: hdr('Safety', 'Raise a concern', role('logan')) + body(fam(
      scr(`<div class="row"><div class="app-h1">Family</div><span class="pill" style="margin:0;border:2px solid #333;background:#000" data-hl="0+0.8:1" data-tap="1">🛡 Raise a concern</span></div>`) +
      scr(`${back('Family')}<div class="app-h1" style="font-size:36px;margin-bottom:14px">Raise a concern</div>
        <div class="card" style="font-size:23px">
          <b>If a child is in danger now, call 000.</b>
          ${line('Child Safety Officer: Jo')}${line('Complaints Manager: Robin')}
          ${line('State netball association')}${link('1800 000 000')}
          <div data-hl="2:3">${line('Police', 'If a child is in danger now')}${link('000')}
          ${line('Kids Helpline', 'For young people, any time, free')}${link('1800 55 1800')}
          ${line('Safe Sport Hotline', 'Abuse or harm in sport')}${link('1800 161 361')}</div>
        </div>
        <div class="lbl">What happened?</div><div class="inp"><span data-type="3+0.5">Something I saw at training on Thursday</span></div>`, 'data-cap="1+0.6"')), 400),
    captions: [
      'Worried about a child, or how someone at the club behaves? You don’t need to be sure.',
      '**Raise a concern** is at the top of every tab.',
      'It starts with who to talk to: the club’s Child Safety Officer and Complaints Manager, and services such as Police, Kids Helpline and the Safe Sport Hotline. Tap a number to call it.',
      'Then say what happened.',
    ],
  },
  {
    name: 'Send it',
    html: hdr('Safety', 'Send it to the club', role('logan')) + body(fam(
      scr(`<div data-hl="0:1" style="border-radius:16px"><div class="lbl" style="margin-top:0">Who is it about? (optional)</div>
        <div class="mini">Search the club’s coaches, managers, physios, committee and admins.</div>
        <div class="lbl" style="font-size:22px">Search by name</div><div class="inp" style="min-height:0;padding:12px 20px;color:#A3A3A3">Name</div>
        <div class="lbl">Anyone else, in your words (optional)</div><div class="inp" style="min-height:0;padding:12px 20px;color:#A3A3A3">A name or a description</div></div>
        <div class="lbl">Is a child’s safety involved?</div><span class="pill on">Yes</span><span class="pill">No</span><span class="pill">Not sure</span>
        <div data-hl="1:2" style="border-radius:16px"><div class="lbl">Your name</div><span class="pill on">Show my name</span><span class="pill">Don’t show my name</span>
        <div class="lbl">Can they contact you about it?</div><span class="pill on">Yes</span><span class="pill">No</span></div>
        <div class="btn" style="margin-top:20px" data-tap="2">Send to the club</div>`)), 400),
    captions: [
      'You can name up to 10 adults it’s about. They never see it. The list never shows athletes or parents, so describe anyone else in your own words.',
      'Choose **Show my name**, or **Don’t show my name**. If you hide it, they can’t ask you more. If you show it, say whether they can contact you.',
      'Tap **Send to the club**. The Child Safety Officers, Complaints Managers and admins see it straight away.',
    ],
  },
  {
    name: 'Follow it',
    html: hdr('Safety', 'Follow it by its reference', role('logan')) + body(fam(
      scr(`${back('Family')}<div class="app-h1" style="font-size:36px;margin-bottom:14px">Raise a concern</div>
        <div class="card"><b>Thank you for telling us</b><div class="k" style="font-size:22px">The club’s Child Safety Officers, Complaints Managers and admins can see it now. You can see where it’s up to below. If a child is in danger, call 000.</div></div>
        <div class="lbl">Concerns you’ve raised</div>
        <div class="card" data-hl="0:1" style="font-size:23px">C-0007 · Wed 9 Dec 2026<div class="k">Received</div></div>`)), 400),
    captions: [
      '**Concerns you’ve raised**, on the same screen, shows each one’s reference and where it’s up to.',
    ],
  },
  end(['<b>Raise a concern</b> is on every tab', 'Nobody you name sees it', 'Quote the reference, such as C-0007'], 'Code of conduct, training and surveys'),
];
