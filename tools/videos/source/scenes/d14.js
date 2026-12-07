SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid #333;background:#000;font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(14, 'Safeguarding<br>settings', 'The posts, concern<br>times and escalation',
    'Naming the safeguarding posts, and setting how long concerns can wait and where they go next.'),
  {
    name: 'The posts',
    html: hdr('Safety and conduct', 'Safeguarding', role('dana')) + body(adm(
      scr(`${back('Club')}<div class="app-h1" style="font-size:34px">Safeguarding</div>
        <div class="lbl">Child Safety Officer <span class="mini">1 of 5</span></div><div class="inp mini">Search by name or email</div><span class="pill on" data-hl="0+0.5:1">Jo ✕</span>
        <div class="lbl">Complaints Manager <span class="mini">1 of 5</span></div><span class="pill on">Robin ✕</span>
        <div class="lbl">WWC Registration Officer</div><span class="pill on">Morgan ✕</span>
        <div class="lbl">Governing body</div><div class="inp" data-hl="2:3">State netball · (08) 9123 4567</div>
        <div class="btn" data-hl="2:3">Save people, contacts and policies</div>`)), 400),
    captions: [
      '**Safeguarding**, under **Safety and conduct**, names the club’s Child Safety Officer, Complaints Manager and WWC Registration Officer. Up to 5 people each.',
      'Each must be an approved adult with a current check. Nobody can hold both the first two posts. The WWC Registration Officer reads the checks report, and records and checks members’ cards from it.',
      'Add the governing body’s phone and complaints link, and the club’s policy links. Everyone sees them on **Raise a concern**.',
    ],
  },
  {
    name: 'Acting',
    html: hdr('Safeguarding', 'An empty post') + body(stack(
      point('0', 'Nobody can act', 'none named, or none with a current check', '#E5484D', 0) +
      point('A', 'You act in it', 'shown as “(acting)”, with its full powers', '#F1C40F', 1) +
      point('!', 'Name someone', 'your to-do keeps asking', '#2274A5', 2)), 400),
    captions: [
      'While nobody named in a post can act, every admin with a current check acts in it, so the club is never without one.',
      'It shows as **(acting)** on Today, to members, and on any request you make.',
      'Your to-do list keeps asking you to name someone. Acting is a stopgap, so concerns don’t rest with admins alone.',
    ],
  },
  {
    name: 'Times and chains',
    html: hdr('Safeguarding', 'Concern times and escalation') + body(stack(
      point('⏱', 'Concern times', 'how long concerns and requests can wait', '#F1C40F', 0) +
      point('→', 'Escalation chains', 'up to 4 steps, ending with Admins', '#2274A5', 1) +
      point('🚫', 'No loops', 'the screen says why a step isn’t allowed', '#94A3B8', 2)), 400),
    captions: [
      '**Concern times and escalation** sets how long concerns, requests to read messages and clearances can wait before they’re Important or Urgent.',
      'Each post’s escalation chain has up to 4 steps, each a post or a named adult with a check. Admins are always the last stop.',
      'A chain can’t loop back, and it never reaches anyone a concern is about, or their parents.',
    ],
  },
  end(['Name up to 5 people per post', 'Admins act only while a post is empty', 'Set concern times and chains'], 'Answering requests to read messages'),
];
