SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(7, 'Stand-downs and<br>Screening Unit notices', 'Keeping someone away<br>from children at once',
    'What to do when someone must be kept away from children straight away.'),
  {
    name: 'Stand down',
    html: hdr('Checks', 'Stand down', role('dana')) + body(adm(
      scr(`${back('Members')}<div class="mini" style="color:#E5484D;font-weight:700" data-cap="2">Stood down since Mon, 7 Dec 2026. Paused: Coach.</div>
        <div class="seg"><div>Overview</div><div>Roles</div><div class="on">Checks</div></div>
        <div class="sec">Stand down</div>
        <div class="lbl">Reason</div><span class="pill">Interim negative notice</span><span class="pill on" data-hl="0+0.5:1">Allegation being looked into</span><span class="pill">Other</span>
        <div class="btn" style="background:#E5484D;color:#fff" data-hl="1:2" data-tap="1+1">Stand down now</div>`)), 400),
    captions: [
      '**Stand down**, on a member’s **Checks** tab, is for when someone must be kept away from children straight away, such as an allegation being looked into. Choose the reason.',
      'Tap **Stand down now**. Their coach, manager, physio, committee, admin, statistician and temporary helper roles stop at once, and they leave the squads and teams they coach, manage or treat.',
      'Their athlete and parent roles carry on. Today tells them their role is paused; only admins see the reason. **Lift stand-down** puts their places back.',
    ],
  },
  {
    name: 'Notices',
    html: hdr('Checks', 'Screening Unit notices') + body(stack(
      point('1', 'Who it’s about', 'check the name and date of birth', '#2274A5', 0) +
      point('2', 'What it says', 'interim negative, negative, cancelled…', '#E5484D', 1) +
      point('3', 'When it arrived', 'and what the club did', 'var(--app-accent)', 2) +
      point('4', 'Confirm', 'most kinds stand them down at once', '#4ADE80', 3)), 380),
    captions: [
      'When a letter arrives from the Screening Unit, open **Screening Unit notice** under **Safety and conduct**. First, find the member and check the name and date of birth.',
      'Then choose what it says: an interim negative notice, a negative notice, an interstate decision, a cancelled or suspended card, or other.',
      'Enter when it arrived and what the club did.',
      'The screen reads it back and says exactly what recording will do. Any kind but Other stands them down straight away. Every notice and stand-down is kept, even if the member is deleted.',
    ],
  },
  end(['<b>Stand down now</b> stops roles at once', 'Record every Screening Unit notice', 'Both stay on record for good'], 'A member’s page'),
];
