SERIES.label = 'Getting help'; SERIES.total = 2;
const SCENES = [
  title(2, 'Installing HQ<br>and your version', 'Getting the app,<br>and which one you have',
    'How to install HQ, and where to find which version you have when the club asks.'),
  {
    name: 'Install',
    html: hdr('Getting the app', 'Install HQ') + body(stack(
      point('', 'iPhone and iPad', 'a link from the club, through TestFlight', '#2274A5', 0) +
      point('', 'Android', 'Become a tester, then the Play Store', '#4ADE80', 1) +
      point('1P', 'FirstPass HQ', 'one app, for every club that uses it', '#F1C40F', 3)), 400),
    captions: [
      'The club sends you a link to install HQ. On an iPhone or iPad, it comes through **TestFlight**.',
      'On Android, the club adds your Google account to its test group, and sends a link where you tap **Become a tester**, then install from the Play Store. Or it sends a link to install the app straight away.',
      'Use the Google account that’s signed in to the Play Store on your phone.',
      'The app is called FirstPass HQ. The first time it opens, it asks for your club, then shows the sign-in screen.',
      'Once you’re in, it switches to your club’s logo and colours, and remembers them.',
    ],
  },
  {
    name: 'Which version',
    html: hdr('Me tab', 'Which version you have', role('jordan')) + body(phone(
      scr(`<div class="app-h1">Me</div>
        <div class="card row"><span>Your details</span><span>›</span></div>
        <div class="card row"><span>My account</span><span>›</span></div>
        <div style="text-align:center;margin-top:300px;font-size:21px;color:#A3A3A3;line-height:1.6">
          <div data-hl="1:3">Version 1.0.0 (23) · Build 1060</div>
          <div data-hl="3:4">Update 1a2b3c4d · 20 Nov 2026</div></div>`), 'Me'), 400),
    captions: [
      'The app’s version and build are in small print at the foot of the **Me** tab, and of the opening screen, Find your club and the sign-in screen.',
      '**Version** is the version in the app store, with the store’s build in brackets.',
      '**Build** is the build of the club’s app code. It matches the build named on the user guides made from the same code.',
      'When the club has sent a fix over the air since you installed, a second line, **Update**, says when it was made.',
      'If something goes wrong, or the club asks which version you have, read these lines out, or send a screenshot of them.',
    ],
  },
  end(['The club sends the link to install HQ', 'Your version and build are at the foot of <b>Me</b>', 'Send a screenshot of them if something goes wrong'], ''),
];
