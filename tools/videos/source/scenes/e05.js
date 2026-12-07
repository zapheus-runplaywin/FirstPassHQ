SERIES.label = 'For everyone'; SERIES.total = 5;
const SCENES = [
  title(5, 'More than one club,<br>and deleting<br>your account', 'Switching clubs,<br>and leaving one',
    'How to belong to two clubs in HQ, and what deleting your account does.'),
  {
    name: 'Switch club',
    html: hdr('Me tab', 'Switch club', role('sam')) + body(phone(
      scr(`${back('Me')}<div class="app-h1" style="font-size:38px">Find your club</div>
        <div class="sec">Your clubs</div>
        <div class="card row" data-hl="2:3" data-tap="2+1"><span><b>⚡ Thunder Netball Club</b><div class="k" style="font-size:21px">Used last</div></span><span>›</span></div>
        <div class="card row" data-hl="2:3"><span><b style="background:#334155;border-radius:50%;padding:6px 10px;font-size:20px">PP</b> <b>Perth Pumpkins</b></span><span>›</span></div>
        <div class="reg" data-hl="3:4"><span>Remember my choice</span><span class="tg"></span></div>
        <div class="sec">Another club</div><div class="inp" data-hl="0+0.5:2"><span data-type="1+0.3">PUMPKINS</span></div>`), 'Me'), 400),
    captions: [
      'If you’re in two clubs that both use HQ, tap **Switch club** in the **Me** tab, and enter the other club’s code.',
      'You ask to join each club separately. Each club only sees what you do in that club.',
      'After that, **Your clubs** lists them. Tap one to go straight in, with no new sign-in. With more than one, the app asks which club each time it opens.',
      'To skip that, turn on **Remember my choice** before you tap a club.',
      'To take a club off this phone’s list, swipe it left and tap **Remove**. Your membership there stays as it was.',
    ],
  },
  {
    name: 'Delete my account',
    html: hdr('Me tab', 'My account', role('sam')) + body(phone(
      scr(`${back('Me')}<div class="app-h1" style="font-size:38px">My account</div>
        <div class="card"><b>Google</b><div class="k">sam@example.com</div><div class="k">Thunder Netball Club</div></div>
        <div class="btn2">Switch club</div><div class="btn2">Sign out</div>
        <div class="btn2" style="margin-top:120px;border-color:#E5484D;color:#F28B82" data-hl="0+0.6:2" data-tap="2+1">Delete my account</div>`, 'data-hide="3"') +
      scr(`${back('My account')}<div class="app-h1" style="font-size:38px">Delete account</div>
        <div class="card" style="font-size:22px" data-hl="3:4"><b>This permanently deletes</b><div class="k">your profile, squad and team places, guardian links, personal tasks and messages inbox, at this club</div></div>
        <div class="card" style="font-size:22px" data-hl="5:6"><b>The club keeps</b><div class="k">injury records for its keep period, code of conduct acceptances, and concerns you raised</div></div>
        <div class="btn2" style="border-color:#E5484D;color:#F28B82" data-hl="4:5" data-tap="4+0.8">Delete my account permanently</div>`, 'data-cap="3"'), 'Me'), 400),
    captions: [
      '**My account**, under **Account** in the **Me** tab, shows the Apple or Google account you sign in with, and your club.',
      '**Delete my account** sits on its own at the bottom, in red.',
      'It deletes your account at the club you’re in. Any other club you belong to in HQ keeps yours.',
      'It permanently deletes your profile, your squad and team places, guardian links, your personal tasks and your messages inbox.',
      'Tap **Delete my account**, then **Delete my account permanently** to confirm. If you sign in with Apple, Apple asks you to confirm once more.',
      'The club keeps some records under your name: injury records for its keep period, code of conduct acceptances, and concerns you raised, unless you hid your name.',
    ],
  },
  {
    name: 'Before you delete',
    html: hdr('Delete account', 'Before you delete') + body(stack(
      point('👪', 'Parents', 'if you’re a child’s only verified parent, their app locks until another is linked', '#F1C40F', 0) +
      point('↩', 'Coming back', 'sign in again and ask to join again', '#2274A5', 1) +
      point('⚖', 'Sometimes it waits', 'the club may need to keep an account for a legal matter', '#F28B82', 2)), 380),
    captions: [
      'If you’re the only verified parent or guardian linked to a child under 18, the screen warns you first: your child’s app locks until another parent is linked, and every admin is told.',
      'If you sign in again later, you’ll need to ask to join again. Your PlayHQ registration and club membership don’t change.',
      'Now and then, a club has to keep an account for a legal matter. The app then says it can’t be deleted at the moment, and asks you to contact a club admin.',
    ],
  },
  end(['<b>Switch club</b> in the Me tab adds a second club', '<b>Delete my account</b> is under My account', 'It deletes your account at this club only'], ''),
];
