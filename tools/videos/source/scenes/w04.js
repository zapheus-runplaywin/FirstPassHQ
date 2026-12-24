SERIES.label = 'For WWC Registration Officers'; SERIES.total = 5;
PEOPLE.taylor = { n: 'Taylor', r: 'WWC Registration Officer', c: '#F472B6' };
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const club = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(4, 'Screening Unit notices<br>and stand-downs', 'When a letter<br>arrives',
    'What to do when the Screening Unit sends a notice about a member.'),
  {
    name: 'A letter arrives',
    html: hdr('Notices', 'When a letter arrives', role('taylor') + role('dana')) + body(stack(
      point('✉', 'It comes to the club', 'because you registered the card holder', '#F472B6', 0) +
      point('A', 'An admin records it', 'Safety and conduct, Screening Unit notice', '#94A3B8', 1) +
      point('!', 'Straight away', 'most notices stand the member down', '#E5484D', 2)), 380),
    captions: [
      'Because you registered card holders, the Screening Unit writes to the club if a card stops counting.',
      'An admin records it in HQ: **Club**, **Safety and conduct**, then **Screening Unit notice**. If you’re not an admin, pass it to an admin straight away. You’ll then see it in the checks report.',
      'Do it the same day. Most kinds of notice stand the member down at once.',
    ],
  },
  {
    name: 'Four steps',
    html: hdr('Notices', 'Four short steps', role('dana')) + body(stack(
      point('1', 'Who it’s about', 'check the name and date of birth', '#2274A5', 0) +
      point('2', 'What it says', 'interim negative, negative, cancelled…', '#E5484D', 1) +
      point('3', 'When it arrived', 'and what the club did', 'var(--app-accent)', 2) +
      point('4', 'Confirm', 'read back, then record and stand down', '#4ADE80', 3)), 380),
    captions: [
      'First, find the member and check the name and date of birth match the letter.',
      'Then what it says: an interim negative notice, a negative notice, an interstate decision, a cancelled or suspended card, or other.',
      'Enter when it arrived and what the club did.',
      'The screen reads it back and says what recording will do. Any kind but **Other** stands them down at once.',
    ],
  },
  {
    name: 'Tell the governing body',
    html: hdr('Notices', 'Tell the governing body', role('dana')) + body(club(
      scr(`<div class="app-h1" style="font-size:36px">Next: tell the governing body</div>
        <div class="mini" style="margin:10px 0" data-hl="0+0.5:1">Tell the governing body in writing that the club has this notice and what it did. Then record the day you told them. Until you do, it stays on your to-do list.</div>
        <div class="lbl">Date you told them</div><div class="inp"><span data-type="1+0.4">07/12/2026</span></div>
        <div class="btn" data-tap="1+1.4">Governing body told</div><div class="btn2">I’ll do this later</div>`)), 400),
    captions: [
      'Next, tell the sport’s governing body in writing that the club has the notice and what it did. Until that’s recorded, it stays on the to-do list.',
      'Enter the date you told them and tap **Governing body told**. The notice on their **Checks** tab has the same button.',
    ],
  },
  {
    name: 'Stand down',
    html: hdr('Checks', 'Stand down without a notice', role('dana')) + body(club(
      scr(`${back('Members')}<div class="seg"><div>Overview</div><div>Roles</div><div class="on">Checks</div></div>
        <div class="sec">Stand down</div>
        <div class="lbl">Reason</div><span class="pill">Interim negative notice</span><span class="pill on" data-hl="0+0.5:1">Allegation being looked into</span><span class="pill">Other</span>
        <div class="btn" style="background:#E5484D;color:#fff" data-hl="1:2">Stand down now</div>`)), 400),
    captions: [
      'An admin can also stand someone down with no notice, such as an allegation being looked into: **Stand down now** on their **Checks** tab.',
      'Their coach, manager, physio, committee, admin, statistician and temporary helper roles stop at once. Their athlete and parent roles carry on. **Lift stand-down** ends it.',
      'Every notice and stand-down is kept for good, on their page and in the checks report, even if the member is deleted.',
    ],
  },
  end(['Record a notice the day it arrives', 'Most notices stand them down at once', 'Then record when the governing body was told'], 'Helping members with their checks'),
];
