SERIES.label = 'For the committee'; SERIES.total = 10;
PEOPLE.morgan = { n: 'Morgan', r: 'Committee · Secretary', c: '#FFFFFF' };
const com = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid #333;background:#000;font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const SCENES = [
  title(7, 'Attendance', 'Whole-club sessions,<br>and everyone’s records',
    'What the committee can do with attendance.'),
  {
    name: 'Take it',
    html: hdr('Attendance', 'Take attendance', role('morgan')) + flag('If your club uses Attendance', 0) + body(com(
      scr(`${back('Club')}<div class="app-h1" style="font-size:36px">Attendance</div>
        <div class="lbl">Who is it for?</div><span class="pill on" data-hl="0+0.6:1">Whole club</span><div class="lbl">Whole squad</div><span class="pill">17 & Under Squad</span><span class="pill">Open Squad</span>
        <div class="card" style="margin-top:10px"><b>Club fitness night · Thu, Dec 3</b>
        <div class="reg"><span>Ella Brooks</span><span class="pm"><span class="on">Present</span><span class="off">Absent</span></span></div>
        <div class="reg"><span>Jordan Lee</span><span class="pm"><span class="on" data-on="1">Present</span><span class="off">Absent</span></span></div>
        <div class="reg"><span>Mia Chen <span class="away">Away · reported</span></span><span class="pm"><span>Present</span><span class="off on">Absent</span></span></div></div>
        <div class="btn" data-tap="1+1">Save attendance</div>`)), 400),
    captions: [
      'Open **Attendance** under **People**. You can take attendance for the whole club, or any whole squad.',
      'Tap each athlete as Present or Absent, then save. Anyone who reported an absence shows as away.',
      'You can change a whole-club session anyone took, or one you took, but not another person’s squad session.',
    ],
  },
  {
    name: 'Records',
    html: hdr('Attendance', 'Everyone’s records') + body(stack(
      point('☰', 'Every session', 'and every athlete’s attendance', '#2274A5', 0) +
      point('📅', 'Away in the next 4 weeks', 'everyone’s reported absences', '#F1C40F', 1) +
      point('✓', 'Reviewing absences', 'stays with each group’s coaches and managers', '#94A3B8', 2)), 400),
    captions: [
      'You see every session and every athlete’s attendance.',
      '**Away in the next 4 weeks** lists everyone’s reported absences.',
      'Reviewing new absences stays with each squad’s or team’s coaches and managers.',
    ],
  },
  end(['Take whole-club or whole-squad attendance', 'See every athlete’s record', 'Coaches review absences'], 'Season KPIs for coaches and managers'),
];
