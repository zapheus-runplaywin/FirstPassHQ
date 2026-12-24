SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const SCENES = [
  title(12, 'Raising a<br>concern', 'If something<br>worries you',
    'What to do if something worries you about a child, or how someone at the club behaves.'),
  {
    name: 'Raise a concern',
    html: hdr('Safety', 'Raise a concern', role('logan')) + body(fam(
      scr(`<div class="row"><div class="app-h1">Family</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg)" data-hl="0+0.8:1" data-tap="1">🛡 Raise a concern</span></div>`) +
      scr(`${back('Family')}<div class="app-h1" style="font-size:36px;margin-bottom:14px">Raise a concern</div>
        ${call000('data-hl="2:2+2.5"', `<div style="font-size:22px;margin-top:10px">Child Safety Officer: Jo<br>Complaints Manager: Robin</div>${helpline('State netball association', '', '1800 000 000')}${helpline('Kids Helpline', 'For young people, any time, free', '1800 55 1800')}${helpline('Safe Sport Hotline', 'Abuse or harm in sport', '1800 161 361')}`, 'data-hl="2+2.5:3"')}
        ${cstep(1, 'What happened?')}<div class="inp" style="min-height:90px"><span data-type="3+0.5">Something I saw at training on Thursday</span></div>`, 'data-cap="1+0.6"')), 400),
    captions: [
      'Worried about a child, or how someone at the club behaves? You don’t need to be sure.',
      '**Raise a concern** is at the top of every tab.',
      'A child in danger now? Tap **Call 000**. **Helplines and club contacts** lists the club’s safeguarding people, and helplines you can tap to call.',
      'Then there are three short steps. First, say what happened, and whether a child’s safety is involved.',
    ],
  },
  {
    name: 'Send it',
    html: hdr('Safety', 'Send it to the club', role('logan')) + body(fam(
      scr(`${cstep(2, 'Who and when?')}<div data-hl="0:1" style="border-radius:16px"><div class="lbl" style="margin-top:0">Who is it about? (optional)</div>
        <div class="mini">Search the club’s coaches, managers, physios, committee and admins.</div>
        <div class="lbl" style="font-size:22px">Search by name</div><div class="inp" style="min-height:0;padding:12px 20px;color:var(--app-muted)">Name</div>
        <div class="lbl">Anyone else, in your words (optional)</div><div class="inp" style="min-height:0;padding:12px 20px;color:var(--app-muted)">A name or a description</div></div>
        <div class="lbl">When did it happen? (optional)</div>${dfield('Thu 3 Dec 2026')}
        ${foot('<div class="btn2">Back</div><div class="btn" data-tap="0+4">Next: your name</div>')}`) +
      scr(`${cstep(3, 'Show your name?')}<div data-hl="1:2" style="border-radius:16px"><span class="pill on">Show my name</span><span class="pill">Don’t show my name</span>
        <div class="lbl">Can they contact you about it?</div><span class="pill on">Yes</span><span class="pill">No</span></div>
        ${foot('<div class="btn2">Back</div><div class="btn" data-tap="2">Send to the club</div>')}`, 'data-cap="1"')), 400),
    captions: [
      'Next, who it’s about and when, if you know. You can name up to 10 adults. They never see it. The list never shows athletes or parents, so describe anyone else in your own words.',
      'Last, choose **Show my name**, or **Don’t show my name**. If you hide it, they can’t ask you more. If you show it, say whether they can contact you.',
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
