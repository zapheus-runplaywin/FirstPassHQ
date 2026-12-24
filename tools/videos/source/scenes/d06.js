SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(6, 'Working With<br>Children Checks', 'Checking cards, and<br>the other rules',
    'How to record and check a member’s Working With Children Check, and what else can count.'),
  {
    name: 'The to-do',
    html: hdr('Checks', 'Sort out checks', role('dana')) + body(stack(
      point('!', 'One to-do', 'Sort out Working With Children Checks', '#E5484D', 0) +
      point('#', 'Counted once each', 'missing, expiring, to validate, to register', 'var(--app-accent)', 1) +
      point('→', 'Opens the member', 'at the button that starts the steps', '#2274A5', 2)), 400),
    captions: [
      'Every card problem shares one to-do: **Sort out Working With Children Checks**. It’s red when anyone’s check is missing or expired.',
      'It counts each person once, and says how many are missing, expiring within 60 days, waiting to be validated, or to be registered with the Screening Unit.',
      'Tap it and the member’s **Checks** tab opens at the button that starts the steps.',
    ],
  },
  {
    name: 'Check a card',
    html: hdr('Checks', 'Four short steps', role('dana')) + body(stack(
      point('1', 'The card', 'number and expiry, as printed', 'var(--app-accent)', 0) +
      point('2', 'Check it', 'online, card sighted, or the Screening Unit’s letter', '#2274A5', 1) +
      point('3', 'Register them', 'with the Screening Unit, for your club', '#F472B6', 2) +
      point('4', 'Confirm', 'Record check saves the card and your check', '#4ADE80', 3)), 380),
    captions: [
      'Checking a card takes four steps. First, enter the **Card number** and **Expires** date as printed. Cards last three years.',
      'Second, check it: on the Screening Unit’s website, by sighting the card, or from the Unit’s letter. Enter the name on the card.',
      'Third, register them with the Screening Unit as doing child-related work with your club. Choose **Not yet** to come back to it.',
      'Fourth, check what the screen reads back and tap **Record check**. Do it when someone joins, renews, and at least once a year.',
    ],
  },
  {
    name: 'Other ways',
    html: hdr('Checks', 'Sent in, applied for, exempt') + body(stack(
      point('📨', 'Cards members send in', 'count only once you check them', '#2274A5', 0) +
      point('🧾', 'Applied for a check', 'with the receipt; confirm it every 30 days', 'var(--app-accent)', 1) +
      point('?', 'Which rule applies?', 'parent volunteer, under-18 volunteer, visitor…', '#4ADE80', 2) +
      point('⏸', 'Roles pause', 'the day after a check expires; admins’ don’t', '#E5484D', 3)), 380),
    captions: [
      'Members can send in their own card from Today. It doesn’t count until you tap **Check the card they sent in** and go through the steps, or send it back with a note. The WWC Registration Officer can do this too.',
      'Someone who has applied and has the receipt can work while it’s assessed. Record the application; every 30 days you confirm it’s still being assessed. It lapses after 90 days.',
      'Not everyone needs a card. **Which rule applies?** shows what can apply to their roles, such as a parent volunteer, or an exemption with a reason for a committee member who never works with children.',
      'A coach’s, manager’s or physio’s role pauses the day after their check expires, and comes back when you or the WWC Registration Officer record the renewal. An admin’s role never pauses.',
    ],
  },
  end(['One to-do for every check problem', 'Four steps to check a card', 'Applications and exemptions can count'], 'Stand-downs and Screening Unit notices'),
];
