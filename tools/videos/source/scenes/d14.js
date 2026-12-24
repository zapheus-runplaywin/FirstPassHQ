SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const frow = (t, v, c = '⌄', at = '') => `<div class="reg" ${at}><b>${t}</b><span class="mini">${v} ${c}</span></div>`;
const SCENES = [
  title(14, 'Safeguarding<br>settings', 'The posts, concern<br>times and escalation',
    'Naming the safeguarding posts, and setting how long concerns can wait and where they go next.'),
  {
    name: 'The posts',
    html: hdr('Safety and conduct', 'Safeguarding', role('dana')) + body(adm(
      scr(`${back('Club')}<div class="app-h1" style="font-size:34px">Safeguarding</div>
        <b style="display:block;font-size:28px;margin:14px 0 8px">People</b>
        <div class="card" style="padding:4px 20px" data-hl="0+0.5:1">${frow('Child Safety Officer', 'Jo', '⌃')}<div style="padding:6px 0 12px"><div class="inp mini" style="min-height:0;padding:13px 20px">Search by name or email</div><span class="pill on" style="margin-top:10px">Jo ✕</span><span class="mini">1 of 5</span></div>${frow('Complaints Manager', 'Robin')}${frow('WWC Registration Officer', 'Morgan')}${frow('Concern times and escalation', '', '›')}</div>
        <b style="display:block;font-size:28px;margin:14px 0 8px">Contacts and policies</b>
        <div class="card" style="padding:4px 20px" data-hl="2:3">${frow('Governing body', 'State netball')}${frow('Club policies', '3 of 3 linked')}</div>
        <div class="btn" data-hl="2:3">Save people, contacts and policies</div>`)), 400),
    captions: [
      '**Safeguarding**, under **Safety and conduct**, names the club’s Child Safety Officer, Complaints Manager and WWC Registration Officer. Tap a post to search for people, up to 5 each.',
      'Each is an approved adult with a current check. Nobody holds both the first two posts. The WWC Registration Officer checks members’ cards, from the checks report.',
      'Add the governing body’s phone and complaints link, and the club’s policy links. Everyone sees them on **Raise a concern**.',
    ],
  },
  {
    name: 'Acting',
    html: hdr('Safeguarding', 'An empty post') + body(stack(
      point('0', 'Nobody can act', 'none named, or none with a current check', '#E5484D', 0) +
      point('A', 'You act in it', 'shown as “(acting)”, with its full powers', 'var(--app-accent)', 1) +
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
      point('⏱', 'Concern times', 'how long concerns and requests can wait', 'var(--app-accent)', 0) +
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
