SERIES.label = 'For staff and volunteers'; SERIES.total = 2;
const SCENES = [
  title(1, 'Your Working With<br>Children Check', 'Sending in your card,<br>and what else can count',
    'How to send in your own Working With Children Check, renew it, and what counts while you wait for a card.'),
  {
    name: 'Who needs one',
    html: hdr('Working With Children', 'Who needs a check') + body(stack(
      point('✓', 'Coaches, managers, physios', 'need a current check. The role pauses the day after it expires', 'var(--app-accent)', 0) +
      point('✓', 'Committee and statisticians', 'need one from the club’s start date, unless an admin exempts them', '#2274A5', 1) +
      point('✓', 'Admins', 'need one too, but the admin role never pauses', '#94A3B8', 2) +
      point('–', 'Guests', 'never need one, but can send one in', '#4ADE80', 3)), 380),
    captions: [
      'Coaches, managers and physios need a current Working With Children Check. Your role pauses the day after it expires.',
      'Committee members and statisticians need one from the date the club sets, unless an admin exempts you with a reason.',
      'Admins need one too, but an admin’s role never pauses, so the club is never locked out.',
      'A guest never needs one, though they can send one in.',
    ],
  },
  {
    name: 'Send in your card',
    html: hdr('Today', 'Send in your card', role('casey')) + body(phone(
      scr(`<div class="mini">Mon Dec 7</div><div class="me-row" style="margin-top:14px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Casey</div><div class="app-sub">Coach (paused)</div></div><span class="me-chev">›</span></div>
        <div class="redbox" data-hl="0+0.5:1"><b>Your coach role is paused</b><div class="k">Your Working With Children Check isn’t recorded.</div><div class="btn" style="padding:12px;font-size:22px;margin-top:10px" data-tap="1+1">Add your card</div></div>
        <div class="card todo" style="border-left:8px solid #E5484D"><span class="bang r">!</span><span>Add your Working With Children Check</span></div>`, 'data-hide="2"') +
      scr(`${back('Today')}<div class="app-h1" style="font-size:34px">Your Working With Children Check</div>
        <div class="lbl">Card number</div><div class="inp" data-hl="2:3"><span data-type="2+0.4">1234567</span></div>
        <div class="lbl">Expires</div><div class="inp" data-hl="2:3"><span data-type="2+1.6">14/08/2029</span></div>
        <div class="lbl">Name on the card</div><div class="inp" data-hl="2:3"><span data-type="2+2.8">Casey Coach</span></div>
        <div class="btn" data-hl="3:4" data-tap="3+0.8">Send to a club admin</div>
        <div class="mini" style="margin-top:12px" data-cap="4">Waiting to be checked · <b class="y">Change what you sent</b></div>`, 'data-cap="2"'), 'Today'), 400),
    captions: [
      'When your check is missing or expired, Today says your role is paused.',
      'Tap **Add your card**, or the red to-do, **Add your Working With Children Check**.',
      'Enter the **Card number**, the **Expires** date, and the **Name on the card**, exactly as printed.',
      'Tap **Send to a club admin**.',
      'It counts for nothing yet. An admin, or the WWC Registration Officer, checks it with the Screening Unit and accepts it. Your role then comes back straight away.',
      'If they send it back, you get a to-do with their note: **Send your Working With Children Check again**.',
    ],
  },
  {
    name: 'Renewing',
    html: hdr('Today', 'Renewing', role('casey')) + body(phone(
      scr(`<div class="mini">Mon Dec 7</div><div class="me-row" style="margin-top:14px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Casey</div><div class="app-sub">Coach · Head Coach, 17 & Under</div></div><span class="me-chev">›</span></div>
        <div class="row" style="justify-content:flex-start;gap:12px;margin:10px 0 10px"><b style="font-size:26px">Needs you</b><span class="pill on" style="margin:0;padding:4px 16px">1</span></div>
        <div class="card todo" style="border-left:8px solid var(--app-amber)" data-hl="0+0.5:2"><span class="bang y">!</span><span>Add your renewed Working With Children Check<div style="font-weight:700;color:var(--app-amber);font-size:22px">Expires in 42 days</div></span></div>`), 'Today'), 400),
    captions: [
      'From 60 days before your card expires, an amber to-do asks for the new one: **Add your renewed Working With Children Check**.',
      'Send the new card before the old one expires, and your role never pauses. Cards last three years.',
    ],
  },
  {
    name: 'Applied, or exempt',
    html: hdr('Working With Children', 'No card yet?') + body(stack(
      point('🧾', 'You’ve applied', 'show an admin the receipt, then confirm the declaration from your to-do list', 'var(--app-accent)', 0) +
      point('30', 'Checked every 30 days', 'it counts until your card is recorded, and lapses after 90 days', '#2274A5', 1) +
      point('👪', 'Volunteer exemptions', 'a parent at their own child’s club, or a volunteer under 18', '#4ADE80', 2) +
      point('✍', 'Accept the declaration', 'your role starts once you agree', '#F75C03', 3)), 380),
    captions: [
      'In WA, if you’ve applied and have the receipt, you can work while it’s assessed. Show an admin the receipt. Then tap the to-do, **Confirm your Working With Children Check application**, and agree to its declaration.',
      'An admin confirms it every 30 days. It counts until your card is recorded, and lapses if nobody confirms it for 90 days.',
      'In WA, a parent volunteering at their own child’s club, and any volunteer under 18, doesn’t need a check and can’t apply for one. An admin records an exemption instead.',
      'You get a to-do, **Accept the exemption declaration**. Tap **I agree** if it’s true. Your role starts once you agree.',
      'A parent’s exemption ends when the child turns 18 or leaves, and doesn’t cover overnight camps or trips.',
    ],
  },
  end(['Send your card from <b>Today</b>', 'It counts once an admin or the WWC officer accepts it', 'Renew from 60 days before it expires'], 'Integrity training, the code of conduct and conflicts'),
];
