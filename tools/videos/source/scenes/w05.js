SERIES.label = 'For WWC Registration Officers'; SERIES.total = 5;
PEOPLE.taylor = { n: 'Taylor', r: 'WWC Registration Officer', c: '#F472B6' };
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const club = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(5, 'Helping members<br>with their checks', 'What they see,<br>and what counts',
    'What members see about their own checks, so you can help them.'),
  {
    name: 'Who needs one',
    html: hdr('Checks', 'Who needs a check', role('taylor')) + body(stack(
      point('✓', 'Coaches, managers, physios', 'their role pauses the day after it expires', '#2274A5', 0) +
      point('C', 'Committee and statisticians', 'from the club’s checks dates', '#FFFFFF', 1) +
      point('A', 'Admins', 'need one too, but their role never pauses', '#94A3B8', 2)), 380),
    captions: [
      'Coaches, managers and physios need a current check. Their role pauses the day after it expires, and comes back when you or an admin record the renewal.',
      'Committee members and statisticians need one from the club’s **checks required from** dates, unless an admin exempts them with a reason.',
      'Admins need one too, but their role never pauses, so the club is never locked out.',
    ],
  },
  {
    name: 'Sending in a card',
    html: hdr('Members', 'Sending in their card', role('alex')) + body(phone(
      scr(`<div class="app-h1" style="font-size:34px">Your Working With Children Check</div>
        <div class="lbl">Card number</div><div class="inp">1234567</div><div class="lbl">Expires</div><div class="inp">14/03/2029</div>
        <div class="lbl">Name on the card</div><div class="inp">Alexandra Kim</div>
        <div class="btn" data-hl="0+0.5:1" data-tap="0+1.2">Send to a club admin</div>`), 'Today'), 400),
    captions: [
      'A member whose card is missing or expired gets **Add your Working With Children Check** on Today. From 60 days before expiry, they get a reminder to send the renewal.',
      'They enter the card and tap **Send to a club admin**. It counts for nothing until you or an admin checks it, or sends it back with a note.',
    ],
  },
  {
    name: 'Applied for',
    html: hdr('Members', 'Applied, but no card yet', role('alex')) + body(stack(
      point('🧾', 'Show the receipt', 'an admin records the application', 'var(--app-accent)', 0) +
      point('✓', 'They confirm it', 'a declaration from their to-do list', '#4ADE80', 1) +
      point('30', 'Every 30 days', 'an admin confirms it’s still being assessed', '#2274A5', 2)), 380),
    captions: [
      'In WA, someone who has applied, with the receipt, can work while it’s assessed. An admin records the application.',
      'The member confirms a declaration from their to-do list, and their role starts once they agree.',
      'Every 30 days an admin confirms it’s still being assessed. It counts until their card is recorded, and lapses after 90 days.',
    ],
  },
  {
    name: 'Volunteers',
    html: hdr('Members', 'Volunteers who can’t apply', role('logan')) + body(stack(
      point('P', 'A parent volunteer', 'at the club their own child is in', 'var(--app-accent)', 0) +
      point('18', 'A volunteer under 18', 'who can’t apply for a check', '#2274A5', 1) +
      point('✓', 'Accept the declaration', 'from their to-do list', '#4ADE80', 2)), 380),
    captions: [
      'In WA, a parent volunteering at their own child’s club, and any volunteer under 18, doesn’t need a check and can’t apply for one.',
      'An admin records an exemption instead, from **Which rule applies?** on the member’s Checks tab.',
      'The member accepts the declaration from their to-do list. It counts only while it applies, such as until the child turns 18.',
    ],
  },
  end(['Roles pause when a check lapses', 'Members send in cards; you check them', 'Applications and volunteer exemptions can count'], ''),
];
