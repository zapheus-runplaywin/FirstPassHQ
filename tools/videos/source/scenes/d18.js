SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(18, 'Guests, temporary<br>helpers and<br>statisticians', 'Three roles with<br>their own rules',
    'How to approve a guest, set up a temporary helper, and look after your statisticians.'),
  {
    name: 'Guests',
    html: hdr('People', 'Guests', role('dana')) + body(stack(
      point('18+', 'Adults only', 'a guest under 18 can’t be approved', 'var(--app-accent)', 0) +
      point('📅', 'What they see', 'the club calendar, and calendars you share with Guests', '#2274A5', 1) +
      point('✓', 'No check needed', 'record one only for a safeguarding post', '#4ADE80', 2) +
      point('🛡', 'An independent officer', 'a guest with a check can be Child Safety Officer or Complaints Manager', '#F472B6', 3)), 380),
    captions: [
      'A guest is an adult the club invites in, such as a partner or sponsor. Check their date of birth before you approve them: a guest must be 18 or over.',
      'Guests see only the club calendar, and any calendar you share with **Guests** under **Who sees it**. They get no messages, and are never in a squad or team.',
      'Guests don’t need a Working With Children Check, and can’t be stood down.',
      'A guest with a current check can be named Child Safety Officer, Complaints Manager or WWC Registration Officer, such as an independent person from outside the club. Record their card on their member page first.',
    ],
  },
  {
    name: 'Temporary helpers',
    html: hdr('People', 'Temporary helpers', role('dana')) + body(adm(
      scr(`${back('Members')}<div class="app-h1" style="font-size:36px">Jamie Helper</div><div class="app-sub">Asked to join as Temporary helper</div>
        <div class="card" data-hl="1:2"><b>What they’ll help with</b><div class="k">Bench helper, Summer carnival</div><div class="row" style="margin-top:8px"><span>First day <b>Sat 12 Dec</b></span><span>Last day <b>Sun 13 Dec</b></span></div></div>
        <div class="card" style="padding:8px 22px" data-hl="2:4">${chk('Who they are', 'Code checked')}${chk('Working With Children Check', 'Card 1234567 · expires Aug 2028')}${chk('Club policies', 'Accepted Mon 7 Dec', '✓', '#4ADE80', 'style="border:0"')}</div>
        <div class="btn2" data-hl="4:5">Save for now</div>
        <div class="btn" data-hl="5:6" data-tap="5+0.8">Approve</div>`)), 400),
    captions: [
      '**Temporary helper** is for someone helping for a day or a short time, such as a bench helper at a carnival. In WA, they still need a check or an exemption. Being supervised doesn’t count.',
      'Their request opens on their full record. On **Roles**, check **What they’ll help with**, and their **First day** and **Last day**.',
      'On **Checks**, check their card as for any member, or choose the exemption that applies under **Which rule applies?**',
      'The page also shows when they accepted the club’s code of conduct and safeguarding policy.',
      '**Save for now** keeps their card or exemption while you wait for them to accept the declaration.',
      'Then tap **Approve**. HQ refuses if their card or exemption doesn’t cover every day they help.',
      'A helper sees one screen, and nothing of the club’s members, calendar or messages. Their access ends by itself after their last day.',
    ],
  },
  {
    name: 'Statisticians',
    html: hdr('People', 'Statisticians', role('dana')) + body(stack(
      point('+', 'Add the role', 'on a member’s page, alongside another role', 'var(--app-accent)', 0) +
      point('✓', 'They need a check', 'or an application, a volunteer exemption, or an exemption with a reason', '#4ADE80', 1) +
      point('📆', 'Statistician checks required from', 'under Safeguarding. You can bring it forward, not push it back', '#2274A5', 2) +
      point('⏹', 'Stand-downs', 'stop the role at once, in HQ and in Vantage', '#F28B82', 3)), 380),
    captions: [
      'Statisticians record live game stats in FirstPass Vantage. A member can ask to join as one, or you add the role on their member page, alongside another role.',
      'A new statistician isn’t approved without a current check, an application being assessed, or a volunteer exemption. One who never works with children can be exempted, with the reason.',
      '**Statistician checks required from**, under **Safeguarding**, is the day statisticians approved earlier need one too. You can bring it forward, but not push it back.',
      'Standing a statistician down stops the role at once, in HQ and in Vantage, even during a game. An admin can finish the game.',
      '**Games**, under **Season**, lists every game they’ve recorded, and who recorded it.',
    ],
  },
  end(['Guests are adults, and see the club calendar', 'Helpers need a check or an exemption for every day', 'Statisticians need a check, like coaches'], 'Injury and conduct settings'),
];
