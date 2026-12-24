SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(15, 'Answering requests<br>to read messages', 'When a concern<br>needs it',
    'How an admin answers a safeguarding officer’s request to read a member’s messages.'),
  {
    name: 'The request',
    html: hdr('Concerns', 'A request comes in', role('dana')) + body(adm(
      scr(`${back('Message access')}<div class="app-h1" style="font-size:34px">Request R-0003</div>
        <div class="card" data-hl="0+0.5:1"><div class="k" style="font-size:21px">For concern C-0012 · open<br>Asked by Jo, Child Safety Officer<br>Whose messages: Sam Alder<br>Nov 8 to Dec 7, 2026</div><div style="font-size:22px;margin-top:6px">Why: check what Sam sent the under 16s after 9 pm.</div></div>
        <div class="lbl">Your justification</div><div class="inp" style="min-height:96px"><span data-type="1+0.4">Concern C-0012 is open and needs this to be looked into.</span></div>
        <div class="row" style="gap:10px"><div class="btn" style="flex:1" data-hl="2:3">Approve for 24 hours</div><div class="btn2" style="flex:1">Refuse</div></div>`)), 400),
    captions: [
      'A red **Answer requests to read messages** line appears in the Safeguarding panel on Today. Open the request: whose messages, the dates, who asked and why. You don’t need to open the concern.',
      'Write your justification to approve, or your reasons to refuse. At least 10 characters, kept for good.',
      'Tap **Approve for 24 hours**, or **Refuse**.',
    ],
  },
  {
    name: 'Rules',
    html: hdr('Concerns', 'Good to know') + body(stack(
      point('🔒', 'Only they read', 'the person who asked, for 24 hours', '#2274A5', 0) +
      point('🚫', 'Not your own', 'a request you made, or about you', '#E5484D', 1) +
      point('2', 'A second admin', 'so someone can always answer', 'var(--app-accent)', 2) +
      point('📜', 'Never removed', 'every list and message opened is logged', '#4ADE80', 3)), 400),
    captions: [
      'Approving opens the messages to the person who asked, read only, for 24 hours. Not to you.',
      'You can’t answer a request you made, one for your own messages, or one on a concern about you.',
      'If no admin is free, another safeguarding officer who isn’t involved answers. A club with one admin gets an **Add a second admin** to-do.',
      'Nobody is told, and every request and what was read is kept for good, apart from the record views parents see.',
    ],
  },
  end(['Approve for 24 hours, or refuse', 'Write why, and it’s kept for good', 'Only the person who asked reads them'], 'Reports and registers'),
];
