SERIES.label = 'For everyone'; SERIES.total = 5;
const sw = (t, sub, on = true, at = '') => `<div class="reg" ${at}><span>${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span><span class="tg${on ? ' on' : ''}"></span></div>`;
const SCENES = [
  title(3, 'Notifications<br>and your details', 'What your phone tells you,<br>and what to call you',
    'What HQ sends to your phone, how to turn each kind off, and how to set your preferred name.'),
  {
    name: 'What you get',
    html: hdr('Notifications', 'What your phone gets') + body(stack(
      point('!', 'To-dos', 'something new on your to-do list', 'var(--app-accent)', 0) +
      point('✉', 'Messages and chat groups', 'who it’s from, never what it says', '#F75C03', 1) +
      point('📅', 'Event changes', 'cancelled, or a new day, time or place', '#2274A5', 2) +
      point('🌙', 'Quiet hours', 'nothing between 8 pm and 7 am, club time', '#A78BFA', 3)), 380),
    captions: [
      'With the app installed, your phone gets a notification when something new lands on your to-do list. Tap it to go straight there. The first time, tap **Allow**.',
      'You’re also told about a new message, or a post in one of your chat groups. It says who it’s from, never what it says, because notifications can show on a locked phone.',
      'And when an event on your calendar is cancelled, or moves to another day, time or place. It waits 15 minutes, in case more changes are coming, then sends one notification for them all.',
      'Nothing is sent between 8 pm and 7 am, club time. Anything new overnight arrives at 7 am, together in one notification.',
    ],
  },
  {
    name: 'Turn them off',
    html: hdr('Me', 'Your details', role('jordan')) + body(phone(
      scr(`${back('Me')}<div class="app-h1" style="font-size:38px">Your details</div>
        <div class="lbl">Preferred name</div><div class="inp" data-hl="4:6"><span data-type="4+0.6">Jordy</span></div>
        <div class="sec" style="margin-top:18px">Notifications</div>
        <div class="card" style="padding:6px 22px" data-hl="0+0.5:1">
          ${sw('To-do notifications', '', true, 'data-hl="1:2"')}
          ${sw('Messages', '', true, 'data-hl="2:3"')}
          ${sw('Chat group posts', '', false, 'data-hl="2:3"')}
          ${sw('Event changes', '', true, 'data-hl="2:3" style="border:0"')}</div>
        <div class="mini" data-hl="3:4">Your phone is blocking notifications. <b class="y">Open phone settings</b></div>
        <div class="btn" data-hl="5:6" data-tap="5+0.8">Save</div>`), 'Me'), 400),
    captions: [
      'To stop notifications, tap your name on **Today** and open **Your details**.',
      '**To-do notifications** turns off the ones for your to-do list. It saves straight away, and only changes your own.',
      '**Messages**, **Chat group posts** and **Event changes** each turn off on their own. A switch shows only while your club uses that feature.',
      'If your phone itself is blocking notifications, the screen says so. **Open phone settings** takes you there to allow them.',
      'Today greets you by name. To be called something else, such as a nickname, enter your **Preferred name**.',
      'Tap **Save**. Leave it blank to go back to your full name. Admins still see your full name too.',
    ],
  },
  {
    name: 'Titles',
    html: hdr('Today', 'Your roles and titles', role('casey')) + body(phone(
      scr(`<div class="mini">Mon Dec 7</div><div class="me-row" style="margin-top:20px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Casey</div></div><span class="me-chev">›</span></div>
        <div class="app-sub" data-hl="0+0.5:1" style="margin-bottom:6px">Coach · Head Coach, 17 & Under</div>
        <div class="mini" style="color:var(--app-accent);margin-bottom:18px" data-hl="1:2">WWC Registration Officer</div>
        <div class="card"><div class="sec" style="margin-top:0">Next up</div><b>Training</b> · Tonight 6:00 PM<div class="k">17 & Under · Main courts</div></div>`), 'Today'), 400),
    captions: [
      'Under your name, Today shows your roles. Coaches and managers get a title from the app, naming the teams they coach or manage.',
      'Captaincies and safeguarding posts show on their own line. They come from what admins and coaches set, so there’s nothing to fill in.',
      'Committee members and admins can add their own title, such as President or Treasurer, under **Your details**.',
    ],
  },
  end(['Notifications for to-dos, messages and event changes', 'Quiet from 8 pm to 7 am', 'Switches and your preferred name are in <b>Your details</b>'], 'Raising a concern'),
];
