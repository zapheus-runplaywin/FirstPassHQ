SERIES.label = 'For the committee'; SERIES.total = 10;
PEOPLE.morgan = { n: 'Morgan', r: 'Committee · Secretary', c: '#FFFFFF' };
const com = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const SCENES = [
  title(6, 'Checking training<br>certificates', 'Integrity training,<br>approved',
    'How to check the integrity training certificates members upload.'),
  {
    name: 'Check them',
    html: hdr('Integrity training', 'Check certificates', role('morgan')) + flag('If your club uses Integrity training', 0) + body(com(
      scr(`<div class="me-row" style="margin-top:8px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Morgan</div><div class="app-sub">Committee · Secretary</div></div><span class="me-chev">›</span></div>
        <div class="row" style="justify-content:flex-start;gap:12px;margin:10px 0"><b style="font-size:26px">Needs you</b><span class="pill on" style="margin:0;padding:4px 16px">1</span></div>
        <div data-hl="0+0.5:1" style="border-radius:20px">${todo('Check 3 training certificates', 'Approve them, or send them back with a note')}</div>`, '') +
      scr(`${back('Integrity training')}<div class="app-h1" style="font-size:34px">Check certificates</div>
        <div class="card" data-hl="1:2"><b>Alex Kim</b><div class="k" style="font-size:21px">Safeguarding Children and Young People · completed Thu, Dec 3 · uploaded by Alex</div><div class="y" style="font-size:22px">📎 certificate.pdf</div>
          <div class="row" style="gap:10px;margin-top:10px"><div class="btn" style="flex:1;margin:0" data-tap="2">Approve</div><div class="btn2" style="flex:1;margin:0" data-hl="3:4">Send back</div></div></div>`, 'data-cap="1"'), 'Today'), 400),
    captions: [
      'When someone uploads a certificate, **Check training certificates** appears on your to-do list.',
      'Open **Integrity training**, then **Check certificates**: the member, the course, the day and who uploaded it. Tap the 📎 file to read it.',
      'Tap **Approve** to mark that training complete.',
      'Or **Send back** with a note saying what to fix, such as a cut-off name.',
    ],
  },
  {
    name: 'Progress',
    html: hdr('Integrity training', 'Everyone’s progress') + body(stack(
      point('☰', 'Everyone’s progress', 'approved and waiting, for each course', '#2274A5', 0) +
      point('⇩', 'Export CSV', 'for Sports Integrity Australia or the club', '#4ADE80', 1) +
      point('👪', 'Not your own', 'nor your child’s: they wait for someone else', '#94A3B8', 2)), 400),
    captions: [
      '**Everyone’s progress** shows each course for the season: who is approved, and who is still to do it.',
      '**Export CSV** for Sports Integrity Australia or the club’s records.',
      'Nobody checks their own certificate or their own child’s.',
    ],
  },
  end(['Certificates come to your to-do list', 'Approve, or send back with a note', 'Export progress as a CSV'], 'Attendance'),
];
