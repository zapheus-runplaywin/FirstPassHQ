SERIES.label = 'For Complaints Managers'; SERIES.total = 7;
const clockRow = (when, what, col, cap) => `<div class="big-card row" style="justify-content:flex-start;gap:24px;padding:20px 28px;font-size:30px;border-left:10px solid ${col}" data-cap="${cap}"><b style="min-width:180px">${when}</b><span>${what}</span></div>`;
const SCENES = [
  title(4, 'Concern clocks<br>and escalation', 'So no concern<br>sits untouched',
    'How HQ keeps every open concern moving, and what happens when one waits too long.'),
  {
    name: 'Who leads',
    html: hdr('Clocks', 'Who leads a concern', role('robin') + role('jo')) + body(stack(
      point('⚖', 'Most concerns', 'the Complaints Manager leads them', '#FCA5A5', 0) +
      point('🛡', 'Child’s safety involved', 'the Child Safety Officer leads it', '#F472B6', 1) +
      point('⏱', 'Every open concern', 'has a clock; any step starts it again', 'var(--app-accent)', 2)), 400),
    captions: [
      'You lead every concern that doesn’t involve a child’s safety.',
      'The Child Safety Officer leads those that do.',
      'Every open concern has a clock. Recording any step, a referral, a note or a status change, starts it again.',
    ],
  },
  {
    name: 'The clock',
    html: hdr('Clocks', 'When nothing is recorded') + body(stack(
      clockRow('24 hours', 'Nothing recorded on C-0007 yet', '#E5484D', 0) +
      clockRow('48 hours', 'Refer C-0007 or record why not · Urgent', '#E5484D', 1) +
      clockRow('7 days', 'C-0007 has had nothing recorded for a while · Important', 'var(--app-accent)', 2) +
      clockRow('14 days', 'C-0007 is urgent: nothing recorded for too long', '#E5484D', 3), 22), 400),
    captions: [
      'These are the club’s starting times. Admins can change them. After 24 hours with nothing recorded, the lead post sees **Nothing recorded on C-0007 yet**.',
      'After 48 hours, a concern about a child’s safety asks its lead to **refer it or record why not**, marked Urgent.',
      'After 7 days since the last step, it’s marked **Important**.',
      'After 14 days, it’s **Urgent**, and escalation starts. To-dos name the reference only, never what it says or who it’s about.',
    ],
  },
  {
    name: 'Escalation',
    html: hdr('Escalation', 'The next person in the chain', role('robin')) + body(cso(
      scr(`${back('Concern')}<div class="card" data-hl="1:3"><b>Escalation</b>
        <div style="font-size:22px;margin-top:6px">Mon, Nov 2: Escalated to Child Safety Officer</div>
        <div style="font-size:22px;margin-top:6px" data-hl="2:3">Mon, Nov 9: Passed over Chris Taylor: everyone in this step is named in the concern or can’t act</div>
        <div style="font-size:22px;margin-top:6px">Mon, Nov 9: Escalated to Admins</div>
        <div class="k" style="font-size:20px;margin-top:8px">Recording a step starts the clock again.</div></div>
`) + scr(`${robinTop()}${sgPanel(sgRow('C-0008 is urgent: nothing recorded for too long', 'Escalated to you', 'Urgent', '#E5484D', 'data-hl="3+0.6:4"'))}`, 'data-cap="3"'), 'Club'), 400),
    captions: [
      'An Urgent concern goes to the next person in your post’s **escalation chain**, one step at a time, each after its own wait. Admins set the chain.',
      'A chain has up to 4 steps, and **Admins** are always the last stop. A concern that has escalated shows an **Escalation** card.',
      'It never goes to anyone the concern names, or their parents. Those steps are **passed over**, with the reason.',
      'When one reaches you from the Child Safety Officer’s chain, you see **Escalated to you**. You and the lead post are chased until a step is recorded.',
    ],
  },
  end(['Any step starts the clock again', 'Urgent concerns climb the chain', 'Never to anyone the concern names'], 'Reading messages for a concern'),
];
