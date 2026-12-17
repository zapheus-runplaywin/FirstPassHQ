SERIES.label = 'For everyone'; SERIES.total = 5;
const SCENES = [
  title(1, 'Your<br>to-do list', 'What needs you,<br>and your own tasks',
    'How your to-do list works, what its colours mean, and how to add tasks of your own.'),
  {
    name: 'Needs you',
    html: hdr('Today', 'Needs you', role('jordan')) + body(phone(
      scr(`<div class="mini">Mon Dec 7</div><div class="me-row" style="margin-top:14px"><span class="me-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg></span><div style="flex:1"><div class="app-h1" style="margin-top:0">Hi Jordan</div><div class="app-sub">Athlete · 17 & Under</div></div><span class="me-chev">›</span></div>
        <div class="row" style="justify-content:flex-start;gap:12px;margin:10px 0 10px" data-hl="0+0.4:1"><b style="font-size:26px">Needs you</b><span class="pill on" style="margin:0;padding:4px 16px">4</span></div>
        <div data-hl="3:4" style="border-radius:20px"><div class="card todo" style="border-left:8px solid #E5484D;color:#F28B82"><span class="bang">!</span><span style="color:#fff">Complete: Integrity induction<div style="font-weight:700;color:#F28B82;font-size:22px">Overdue · was due Fri 4 Dec</div></span></div></div>
        <div data-hl="2:3" style="border-radius:20px"><div class="card todo" style="border-left:8px solid #F1C40F;color:#F1C40F"><span class="bang">!</span><span style="color:#fff">Set your goals for Round 6 v Comets<div style="font-weight:700;color:#F1C40F;font-size:22px">Due soon · Sun 13 Dec</div></span></div></div>
        <div data-hl="1:2" style="border-radius:20px">${todo('Do your daily check-in', '', 'data-tap="1+1.6"')}${todo('Answer: End of season survey')}</div>`), 'Today'), 400),
    captions: [
      '**Needs you**, on **Today**, is your to-do list. It holds what the club needs from you, with how many things are on it.',
      'Tap an item to go straight to the job. It leaves the list by itself once the job is done.',
      'Anything due today or in the next 3 days turns amber, marked **Due soon**.',
      'Anything overdue turns red, marked **Overdue**, and moves to the top of the list.',
      'A list of six or more, with warnings in it, splits in two: **Now**, for anything urgent, overdue or due soon, and **When you can**, for the rest.',
    ],
  },
  {
    name: 'Add a task',
    html: hdr('Your own tasks', 'Add a task', role('jordan')) + body(phone(
      scr(`${back('Today')}<div class="app-h1" style="font-size:38px">Add a task</div>
        <div class="lbl">Task</div><div class="inp" data-hl="1:2"><span data-type="1+0.4">Wash my training kit</span></div>
        <div class="lbl">Due</div><div class="row" data-hl="2:3" style="border-radius:16px">${['M 7', 'T 8', 'W 9', 'T 10', 'F 11'].map((d, i) => `<span class="pill${i === 2 ? ' on' : ''}" style="margin:0;padding:12px 14px;font-size:21px" ${i === 2 ? 'data-tap="2+0.8"' : ''}>${d}</span>`).join('')}</div>
        <div class="mini" style="margin-top:10px">Remove due date</div>
        <div class="btn" data-hl="3:4" data-tap="3+0.8">Add task</div>`, 'data-hide="4"') +
      scr(`<div class="mini">Mon Dec 7</div><div class="row" style="justify-content:flex-start;gap:12px;margin:18px 0 10px"><b style="font-size:26px">Needs you</b><span class="pill on" style="margin:0;padding:4px 16px">5</span></div>
        ${todo('Do your daily check-in')}
        <div class="card row" data-hl="4:6" style="justify-content:flex-start;gap:16px"><span style="width:34px;height:34px;border-radius:50%;border:3px solid #A3A3A3;flex:none" data-tap="5+0.8"></span><span><b>Wash my training kit</b><div class="k" style="font-size:21px">Personal · Due Wed 9 Dec</div></span></div>
        <div class="row" style="margin-top:6px"><span class="y" style="font-weight:700;font-size:24px">+ Add a task</span><span class="mini">Your tasks ›</span></div>`, 'data-cap="4"'), 'Today'), 400),
    captions: [
      'You can add your own tasks too. Under the list, tap **+ Add a task**.',
      'Say what it is.',
      'To give it a due date, tap a day. Leave it for no due date.',
      'Tap **Add task**.',
      'It sits in the same list, marked **Personal**, and gets the same amber and red warnings.',
      'To tick it off, tap its circle. **Undo** puts it back if you tapped by mistake.',
    ],
  },
  {
    name: 'Your tasks',
    html: hdr('Your own tasks', 'Private to you') + body(stack(
      point('☰', 'Your tasks', 'on Today and in Me: everything still to do, and the last 30 you ticked off', '#2274A5', 0) +
      point('✎', 'Change a task', 'tap it, change it and Save, or Mark as done', '#F1C40F', 1) +
      point('🔒', 'Only you see them', 'not coaches, parents, the committee or admins', '#4ADE80', 2) +
      point('100', 'Up to 100 tasks', 'kept until you finish or delete them', '#F75C03', 3)), 380),
    captions: [
      '**Your tasks**, on Today and in **Me**, lists everything still to do, and the last 30 you ticked off.',
      'Tap a task to change it and **Save**, or tap **Mark as done** when you’ve finished it.',
      'Only you can see your tasks. Coaches, parents, the committee and admins can’t, and a task can’t be shared or sent to anyone.',
      'You can have up to 100 tasks still to do. Members under 18 can add tasks too, with the same privacy.',
    ],
  },
  end(['<b>Needs you</b> is your to-do list: tap an item to do it', 'Amber is due soon, red is overdue', 'Your own tasks are private to you'], 'Your Inbox'),
];
