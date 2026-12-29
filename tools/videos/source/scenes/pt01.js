// Process guide: a team tour, from setting it up to the week after (Matt, 29 December 2026: "Use realistic
// scenarios for this one. Especially when it comes to tasks"). One made-up team's five days in Adelaide.
// Who has which job is JOBS below, the same list as tools/screenshots/fixtures/tour-guide.mjs: change both.
// The app screens are taken by ../retake-tour-shots.sh. Rules behind each line: docs/specs/tours.md.
STAGES = ['Set up', 'Who’s going', 'Jobs', 'Share out', 'On tour', 'After'];
SERIES.label = 'Process guide'; SERIES.total = 1;
document.head.insertAdjacentHTML('beforeend', `<style>
.tour { position:absolute; left:50px; width:980px; top:400px; }
.tour .r { display:grid; grid-template-columns:290px repeat(5,1fr); gap:8px; align-items:center; height:72px; border-bottom:1px solid #334155; color:#fff; }
.tour .r.h { height:50px; color:var(--muted); font-weight:700; font-size:24px; text-align:center; }
.tour .j { font-weight:700; font-size:23px; line-height:1.15; }
.tour .j small { display:block; font-weight:400; font-size:20px; color:var(--muted); }
.tour .c { position:relative; height:46px; border-radius:12px; }
.tour .c > span { position:absolute; inset:0; display:grid; place-items:center; border-radius:12px; font-size:23px; font-weight:700; }
.tour .dot::after { content:''; width:13px; height:13px; border-radius:50%; background:var(--muted); }
.tour .skip { color:var(--muted); font-size:20px !important; font-weight:400 !important; border:2px dashed #475569; }
.tour .grown { background:var(--orange); color:var(--navy); }
.tour .ath { background:var(--blue); color:#fff; }
.tnote { position:absolute; left:50px; width:980px; top:1415px; display:flex; gap:20px; justify-content:center; font-size:30px; font-weight:700; color:#fff; }
.tnote span { border-radius:14px; padding:12px 26px; }
.tpeople { position:absolute; left:60px; right:60px; top:1090px; display:flex; flex-wrap:wrap; gap:26px 20px; justify-content:center; }
.tpeople div { width:118px; text-align:center; font-size:24px; font-weight:600; }
.tpeople b { display:grid; place-items:center; width:84px; height:84px; border-radius:50%; margin:0 auto 8px; font-size:34px; }
.duo > div { position:absolute; top:10px; width:470px; }
.duo .who2 { font-size:28px; font-weight:700; text-align:center; margin-bottom:16px; }
.duo .phone { left:0; top:56px; transform:scale(.73); transform-origin:0 0; }
.tour .hl { outline-width:4px; outline-offset:0; }
.tcard { position:absolute; left:120px; top:1100px; width:840px; height:183px; border-radius:26px; border:3px solid #475569; overflow:hidden; }
.tcard img { position:absolute; left:0; top:-801px; width:840px; }
.wide .tcard { left:540px; top:640px; }
.wide .tour { left:60px; width:1800px; top:236px; }
.wide .tour .r { grid-template-columns:480px repeat(5,1fr); height:45px; }
.wide .tour .r.h { height:36px; }
.wide .tour .j small { display:inline; margin-left:12px; }
.wide .tour .c { height:36px; }
.wide .tnote { left:auto; right:60px; width:auto; top:140px; }
.wide .tnote.long { display:none; }
.wide .tpeople { top:620px; flex-wrap:nowrap; gap:10px; }
.wide .duo > div { top:230px; width:480px; }
.wide .duo .phone { left:0 !important; top:50px !important; transform:scale(.7) !important; }
</style>`);

// Each job, its time, and who has it Wednesday to Sunday: "-" is a day it's skipped, "." isn't a day of it.
const JOBS = [
  ['Breakfast prep', '6:45 am', '- Jordan Mia Ava Zoe'], ['Breakfast cleanup', '7:30 am', '- Ruby Leah Holly Chloe'],
  ['Lunch prep', '7:45 am', '- Priya Grace Jordan Mia'], ['Dinner prep', '5:30 pm', 'Sam Alex Casey Finley -'],
  ['Dinner cleanup', '7:00 pm', 'Priya Grace Jordan Zoe -'], ['Dinner helper', '5:30 pm', 'Ruby Leah Holly Chloe -'],
  ['Pick up ice', '8:00 am', '- Finley Finley Finley Finley', 0], ['Wash the uniforms', '7:00 pm', '- Mia Ava Ruby -', 0],
  ['Pick up the hire van', '12:30 pm', 'Casey . . . .', 1], ['Collect the team bag', '12:30 pm', 'Ava . . . .', 1],
  ['Do the big shop', '2:00 pm', 'Sam . . . .', 1], ['Empty fridge and bins', '9:00 am', '. . . . Zoe', 2],
  ['Return the hire van', '4:00 pm', '. . . . Casey', 2],
];
const GROWN = ['Casey', 'Alex', 'Sam', 'Finley'];
// The five days as a grid. show says when each row comes in; cell draws one day of one job.
const grid = (show, cell) => `<div class="tour"><div class="r h"><span></span>${['Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<span>${d}</span>`).join('')}</div>${JOBS.map(([job, time, who, when]) =>
  `<div class="r" ${show(when)}><span class="j">${job}<small>${time}</small></span>${who.split(' ').map((k, d) => `<div class="c">${k === '.' ? '' : cell(k, d, job)}</div>`).join('')}</div>`).join('')}</div>`;
const DOT = '<span class="dot"></span>';
const inApp = (tag) => `${tag} · In the app`;

Object.assign(STEP, {
  tourSetup: {
    title: 'An admin sets up the tour',
    facts: [
      ['The flights are booked, so the tour goes in the app: **Tours**, in the **Club** tab.',
        'The flights are booked. Dana, a club admin, sets up the tour from the **Tours** card in the **Club** tab.'],
      ['Only an admin. If a flight moves to another day, they change the dates.',
        'Only an admin can set up or change a tour. If a flight moves to another day, Dana changes the dates.'],
      ['The touring team, its athletes’ parents and the club’s admins.',
        'The touring team sees it. So do its athletes’ parents and the club’s admins. Nobody else does.'],
      ['One entry on their calendars, across all five days.',
        'It goes on their calendars by itself, as one entry across all five days.'],
    ].map(([a, b]) => [a.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'), b]),
    app: ['The touring team, parents and admins', () => shot('trip-setup', { hl: [[24, 86, 342, 282, '0:1']] }) +
      shot('trip-setup', { y: 370, at: 'data-cap="1"', hl: [[20, 386, 350, 158, '1:2'], [20, 562, 350, 220, '2:3'], [20, 796, 350, 168, '3:4']] }), [
      'Dana gives the tour a name, then its first and last day.',
      'Then the touring team. A whole squad can tour too.',
      '**Bring in athletes** is on, in case someone can’t go. For this tour, they can only come from the same squad.',
      'Anyone brought in is in the team from two days before the tour to one day after it. Dana can change both.',
    ]],
  },
  tourChecks: { scenes: (tag, now) => [{
    name: 'Check the adults before you go',
    html: phead(now, tag, 'Check the adults before you go') + `<div class="plines" style="top:400px">${
      [['Casey', 'Head coach', 'March 2029'], ['Alex', 'Coach', 'August 2028'], ['Sam', 'Manager', 'November 2027'], ['Finley', 'Physio', 'February 2030']].map(([n, r, until], i) =>
        `<div class="pline" data-cap="0+${1 + i * 0.6}"><b style="background:#4ADE80;color:#0F172A">✓</b><span><strong>${n}</strong>, ${r.toLowerCase()}<br><span style="color:var(--muted);font-size:30px">Check current until ${until}</span></span></div>`).join('')}
      <div class="pline" data-cap="1" style="border-left:10px solid var(--orange)"><span>Parents volunteering in Western Australia need a check to stay overnight, even with an exemption</span></div>
      <div class="pline" data-cap="2" style="border-left:10px solid var(--orange)"><span>Going to another state? Check its rules too</span></div></div>`,
    captions: [
      'Every coach, manager and physio needs a current Working With Children Check. Dana looks at when each one expires.',
      'In Western Australia, a parent who volunteers under an exemption needs a check for an overnight trip. The app can’t tell that a trip is overnight, so Dana has to.',
      'Other states have their own rules. Check the ones for where you’re going.',
    ] }] },
  tourOut: { scenes: (tag, now) => [papp(now, tag, 'Someone can’t go', 'The team’s staff and the admins',
    shot('trip-going', { y: 620, hl: [[24, 864, 342, 110, '0:2']], tap: [[100, 934, '0+4']] }) +
    shot('trip-out', { y: 1450, at: 'data-cap="2"', hl: [[24, 1782, 342, 80, '2:3'], [250, 1798, 100, 48, '3:4']], tap: [[300, 1822, '3+1.5']] }), [
      'Ella can’t make the trip. Casey, the head coach, marks Ella **Not touring**.',
      'The head coach, the team’s managers or an admin can do this. The app never asks for a reason.',
      'The tour leaves Ella’s calendar and their parents’ calendars. Ella is still in the team.',
      'If plans change, **Put back** undoes it.',
    ])] },
  tourIn: {
    title: 'Two athletes join the tour',
    facts: [
      ['The team needs cover: Priya, a training partner, and Grace, from the 20 & Under B team.',
        'Casey needs cover. Priya is one of the team’s training partners, and Grace plays for the 20 & Under B team.'],
      ['The head coach or an admin. A manager can’t.', 'The head coach or an admin adds them. A manager can’t.'],
      ['Until they’re added, they and their parents don’t see the tour.',
        'Until then, Priya, Grace and their parents don’t see the tour at all.'],
      ['Grace keeps their own team. The place in this one ends by itself.',
        'Grace keeps their own team. The place in this one ends by itself the day after the tour.'],
    ],
    app: ['The head coach and the admins', () => shot('trip-out', { y: 1520, hl: [[224, 2036, 126, 48, '0:1']], tap: [[287, 2060, '0+2.5']] }) +
      shot('trip-bring-in', { at: 'data-cap="1"', hl: [[24, 324, 342, 79, '1:1+4.4']], tap: [[190, 363, '1+3.5']] }) +
      shot('trip-picked', { y: 1370, at: 'data-cap="1+4.4"', hl: [[24, 1802, 342, 110, '1+4.4:2']] }), [
      'On **Going**, Casey taps **Take on tour** beside Priya.',
      'Then **Bring in athletes**. It lists athletes from the rest of the squad, and Casey taps Grace.',
    ]],
  },
  tourMeals: {
    title: 'The manager lists the meals',
    facts: [
      ['Every job is listed before any is given out. Meals come first.',
        'Sam, the team’s manager, lists every job before giving any out. Meals come first.'],
      ['The team’s managers. Coaches and admins can read the jobs.',
        'Only the team’s managers can add jobs. Coaches and admins can read them.'],
      ['Everyone on the tour, and the athletes’ parents. Never put anything private in a job’s name.',
        'Everyone on the tour sees every job, and so do the athletes’ parents. So a job’s name never says anything private, such as who has an allergy.'],
      ['Each job, with its days and its time.', 'The app keeps each job with its days and its time.'],
    ],
    app: ['Everyone on the tour, and parents', () => shot('trip-meals', { hl: [[143, 216, 111, 48, '0:1']], tap: [[198, 240, '0+1']] }) +
      shot('trip-lunch', { y: 600, at: 'data-cap="1"', hl: [[40, 1049, 310, 48, '1:2']], tap: [[195, 1073, '1+3.5']] }) +
      shot('trip-time', { at: 'data-cap="2"', hl: [[20, 280, 350, 78, '2:3']] }) +
      shot('trip-helper', { at: 'data-cap="3"', hl: [[20, 84, 350, 84, '3:4']] }), [
      '**Add meals** adds breakfast, lunch and dinner for every day. Each one is split into prep and cleanup.',
      'Lunch is packed and eaten at the courts, so Sam deletes **Lunch cleanup**.',
      'Sam opens each job and gives it a time. Breakfast prep starts at 6:45 am.',
      'Each job goes to one person a day, but dinner for fourteen needs two. So Sam adds a second job, **Dinner helper**.',
    ]],
  },
  tourRest: { scenes: (tag, now) => [{
    name: 'Then everything else',
    html: phead(now, tag, 'Then everything else') + grid((when) => (when === undefined ? '' : `data-cap="${when}"`), () => DOT) +
      '<div class="tnote long" data-cap="3"><span style="background:var(--soft)">Allergies are in <b style="color:var(--gold)">Medical and emergency details</b></span></div>',
    captions: [
      'Every day, someone picks up ice at 8 am and someone washes the uniforms at 7 pm.',
      'On Wednesday, someone picks up the hire van, someone collects the team bag and someone does the big shop.',
      'On Sunday, someone empties the fridge and the bins, and someone returns the van.',
      'Before the shop, Sam checks the athletes’ allergies in **Medical and emergency details**. That stays out of the roster.',
    ] }] },
  tourSkip: { scenes: (tag, now) => [{
    name: 'Skip what nobody needs',
    html: phead(now, tag, 'Skip what nobody needs') + grid(() => '', (k) => (k === '-'
      ? '<span class="dot" data-hl="0:1" data-hide="1"></span><span class="skip" data-cap="1" data-move="none">Skipped</span>' : DOT)) +
      '<div class="tnote" data-cap="3" data-move="none"><span style="background:var(--orange);color:var(--navy)">36 jobs to share out</span></div>',
    captions: [
      'The team lands at lunchtime on Wednesday, so there’s no breakfast, packed lunch, ice or washing that day. On Sunday they fly home before dinner.',
      'Sam skips those days now. Sharing out passes over a skipped day, so it’s easier to do this first.',
      'The day shows as **Skipped** to everyone, and nobody is asked to do it.',
      'That leaves thirty-six jobs. **Put this day back** brings one back.',
    ] }] },
  tourShare: { scenes: (tag, now) => [{
    name: 'Share the jobs out',
    html: phead(now, tag, 'Share the jobs out') + grid(() => '', (k, d, job) => (k === '-' ? '<span class="skip">Skipped</span>'
      : `<span class="${GROWN.includes(k) ? 'grown' : 'ath'}" data-cap="0+${GROWN.includes(k) ? 0.4 + d * 0.3 : 4 + d * 0.3}" data-move="none"${/van/.test(job) ? ' data-hl="1:2"' : ''}>${k}</span>`)) +
      '<div class="tnote"><span style="background:var(--orange);color:var(--navy)">Adults</span><span style="background:var(--blue)">Athletes</span></div>',
    captions: [
      'The adults take the van, the shop, the ice and the cooking. The athletes share the rest, two or three each.',
      'Sam decides who suits each job. Some athletes are under 18, and the app won’t stop you giving them the van.',
      'Parents can see the roster, but they can’t be given a job.',
      'The app keeps who has each job on each day.',
    ] }, papp(now, inApp(tag), 'Share the jobs out', 'Everyone on the tour, and parents',
    shot('trip-share', { y: 360, hl: [[20, 472, 330, 306, '0:2']], tap: [[195, 928, '0+5.5']] }) +
    shot('trip-swap', { at: 'data-cap="2"', hl: [[20, 206, 330, 300, '2:3']] }), [
      'For breakfast prep, Sam picks Jordan, Mia, Ava and Zoe. Thursday to Sunday go to them in that order.',
      'The number beside each name is how many jobs they have, so it’s easy to keep it fair.',
      'To swap one person later, open that one day. Sharing out again deals out the whole job again.',
    ])] },
  tourAccept: { scenes: (tag, now) => [{
    name: 'Everyone accepts their jobs',
    beside: 'narrow',
    html: phead(now, tag, 'Everyone accepts their jobs') + body(`<div class="duo"><div style="left:${WIDE ? 760 : 55}px"><div class="who2">Jordan, 16</div>${
      rphone(shot('trip-todo-jordan', { hl: [[24, 471, 342, 94, '0:2']] }), '')}</div><div style="left:${WIDE ? 1320 : 555}px" data-cap="2"><div class="who2">Logan, Jordan’s parent</div>${
      rphone(shot('trip-todo-logan', { hl: [[24, 376, 342, 114, '2:4']] }), '')}</div></div>`, 420),
    captions: [
      'Jordan has three jobs: breakfast prep on Thursday, dinner cleanup on Friday and packing lunches on Saturday.',
      'Jordan accepts them. Nobody else can do that for Jordan, not even a parent.',
      'Jordan is 16, so Logan, Jordan’s parent, gets a to-do as well and can see all three jobs.',
      'The to-do says there are jobs to accept. It never says what they are.',
    ] }, papp(now, inApp(tag), 'Everyone accepts their jobs', 'Everyone on the tour, and parents',
    shot('trip-mine', { hl: [[247, 212, 118, 48, '0:1']], tap: [[306, 236, '0+1.5']] }) +
    shot('trip-mine-logan', { at: 'data-cap="1"', hl: [[24, 290, 342, 80, '1:2']] }), [
      'Jordan taps **Accept all 3**, or the tick beside one job.',
      'Logan sees the same jobs marked **(your child)**, with nothing to tap.',
    ])] },
  tourThursday: { scenes: (tag, now) => [papp(now, tag, 'Thursday: the jobs get done', 'Everyone on the tour, and parents',
    shot('trip-todo-today', { hl: [[24, 471, 342, 74, '0:1']] }) +
    shot('trip-thursday', { at: 'data-cap="1"', hl: [[40, 350, 71, 48, '1:2']], tap: [[75, 374, '1+2.5']] }) +
    shot('trip-by-day-thursday', { y: 130, at: 'data-cap="2"', hl: [[24, 272, 342, 183, '2:3']] }) +
    shot('trip-ice', { y: 90, at: 'data-cap="3"', hl: [[24, 612, 342, 47, '3:4']], tap: [[195, 636, '3+4']] }), [
      'On a day you have a job, the app gives you a to-do. Jordan’s up at 6:45 to start breakfast.',
      'When it’s finished, Jordan taps the job and then **Done**.',
      'Anyone on the tour can open **By day** to see who has each job and what’s done.',
      'Finley, the physio, picked up the ice but forgot to say so. Sam marks it done for them.',
    ])] },
  tourFriday: { scenes: (tag, now) => [papp(now, tag, 'Friday: the plan changes', 'Everyone on the tour, and parents',
    shot('trip-friday-before', { y: 130, hl: [[24, 455, 342, 183, '0:1']] }) +
    shot('trip-by-day-friday', { y: 130, at: 'data-cap="1"', hl: [[24, 455, 342, 183, '1:2']] }) +
    shot('trip-by-day-saturday', { y: 130, at: 'data-cap="2+3"', hl: [[24, 455, 342, 183, '2+3:3']] }), [
      'The team wins, and they all go out for dinner. Nobody needs to cook.',
      'Sam skips dinner prep, the dinner helper and dinner cleanup, for Friday only.',
      'Those jobs leave everyone’s to-dos. Saturday’s dinner stays as it was.',
    ])] },
  tourSaturday: { scenes: (tag, now) => [{
    name: 'Saturday: someone can’t do their job',
    html: phead(now, tag, 'Saturday: someone can’t do their job') + plines([
      ['Jordan is packing lunches on Saturday, but needs an ankle strapped', '0'],
      ['On Friday night, Jordan taps <strong>Can’t do it</strong>', '1'],
      ['Sam gets a to-do: <strong>Give out 1 tour task again</strong>', '2'],
      ['Leah has only two jobs. Sam gives it to Leah, who accepts it', '3'],
    ], 440) + '<div class="tcard" data-cap="2"><img src="shots/trip-todo-sam.png" alt=""></div>',
    captions: [
      'Jordan needs an ankle strapped on Saturday morning, so there’s no time to pack lunches.',
      'On Friday night, Jordan taps **Can’t do it**. There’s nothing to write and nobody to message.',
      'Sam gets a to-do to give the job out again. It doesn’t say why.',
      'Leah has only two jobs, so Sam gives it to Leah. Leah has to accept it too.',
    ] }, papp(now, inApp(tag), 'Saturday: someone can’t do their job', 'Everyone on the tour, and parents',
    shot('trip-cant', { hl: [[120, 350, 109, 48, '0:1']], tap: [[174, 374, '0+1.5']] }) +
    shot('trip-give', { at: 'data-cap="1"', hl: [[24, 375, 127, 47, '1:2']], tap: [[88, 398, '1+1.8']] }), [
      'Jordan taps the job, then **Can’t do it**.',
      'Sam opens that day and taps Leah.',
    ])] },
  tourAfter: { scenes: (tag, now) => [papp(now, tag, 'After the tour', 'Everyone on the tour, and parents',
    shot('trip-by-day-sunday', { y: 260, hl: [[24, 760, 342, 122, '0:1']] }) +
    shot('trip-earlier', { at: 'data-cap="2"', hl: [[24, 238, 342, 78, '2:4']] }), [
      'On Sunday the fridge is emptied, the van goes back and the team flies home.',
      'On Tuesday, Grace is only in their own team again. Nobody has to remember to do it.',
      'The tour moves to **Earlier tours**, with its roster of who did what.',
      'If the club removes old records, a tour is kept for a year after its last day, or longer if the club chooses.',
    ])] },
});
const LIST = [['tourSetup', 0], ['tourChecks', 0], ['tourOut', 1], ['tourIn', 1], ['tourMeals', 2], ['tourRest', 2], ['tourSkip', 2],
  ['tourShare', 3], ['tourAccept', 3], ['tourThursday', 4], ['tourFriday', 4], ['tourSaturday', 4], ['tourAfter', 5]];
const GOING = [...GROWN, 'Ava', 'Chloe', 'Grace', 'Holly', 'Jordan', 'Leah', 'Mia', 'Priya', 'Ruby', 'Zoe'];
const SCENES = [
  title(1, 'Running a team tour', 'From setting up the trip<br>to emptying the fridge',
    'Running a team tour. Five days away, from setting up the trip to emptying the fridge.'),
  { name: 'The trip',
    html: phead(-1, 'Before we start', 'The trip') + plines([
      ['The 20 & Under A team, in Adelaide from Wednesday to Sunday', '0'],
      ['Ten athletes, two coaches, a manager and a physio', '1'],
      ['Units with kitchens, so the team cooks, cleans and washes', '2'],
      ['One way to run a tour. Your club may do it differently', '3'],
    ], 400) + `<div class="tpeople">${GOING.map((n, i) => `<div data-cap="1+${i * 0.2}"><b style="${i < 4 ? 'background:var(--orange);color:var(--navy)' : 'background:var(--blue)'}">${n[0]}</b>${n}</div>`).join('')}</div>`,
    captions: [
      'Bayside’s 20 & Under A team is flying to Adelaide for a tournament, from Wednesday to Sunday.',
      'Fourteen people are going: ten athletes, two coaches, a manager and a physio.',
      'They’re staying in units with kitchens to keep the cost down. So the team cooks, cleans and washes its own uniforms.',
      'This is one way to run a tour. Your club may do it differently.',
    ] },
  wholeProcess([
    ['Set up', 'Dates, the touring team and current checks'],
    ['Who’s going', 'Who can’t make it, and who joins'],
    ['Jobs', 'Meals first, then everything else'],
    ['Share out', 'One person for each job each day'],
    ['On tour', 'Jobs get done, and plans change'],
    ['After', 'The tour ends and its roster is kept'],
  ], [
    'There are six stages. The bar along the top always shows which one you are in.',
    'For each step, this guide says what happens, who does it, who can see it and what is kept. Then it shows the step in the app.',
  ]),
  ...steps(LIST),
  { name: 'Recap',
    tail: 2.5,
    html: hdr('Recap', 'In short') + plines([
      ['An admin sets the dates and the team. The head coach settles who’s going', '0'],
      ['The manager lists the jobs, skips what isn’t needed, then shares them out', '1'],
      ['Everyone accepts their own jobs, and hands one back if they can’t do it', '2'],
    ], 420) + `<img src="assets/firstpass-hq-dark.svg" data-cap="3" data-move="none" style="position:absolute;width:480px;left:${WIDE ? 720 : 300}px;top:${WIDE ? 660 : 1150}px">`,
    captions: [
      'An admin sets the dates and the team. The head coach settles who’s going.',
      'The manager lists the jobs, skips what isn’t needed, then shares them out.',
      'Everyone accepts their own jobs, and hands one back if they can’t do it.',
      'The full guide is in HQ: tap your name on **Today**, then **Help**.',
    ] },
];
