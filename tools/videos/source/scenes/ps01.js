// Process guide: session plans, from switching them on to the club's record (Matt, 29 December 2026).
// Its steps are its own, in the shape process-steps.js gives (four facts, then the app's screens).
STAGES = ['Set up', 'Write', 'Share', 'Session', 'After', 'Record'];
SERIES.label = 'Process guide'; SERIES.total = 1;
Object.assign(STEP, {
  planSetup: {
    title: 'The club gets ready',
    facts: [
      ['An admin checks that Session plans is on, and that every coach is in the squads and teams they coach.',
        'An admin checks that session plans are switched on and that every coach is in the squads and teams they coach.'],
      ['A club admin. Each coach needs a current Working With Children Check or an exemption.',
        'A club admin does this. Each coach also needs a current Working With Children Check or an exemption before they can add a plan.'],
      ['Head coaches and assistant coaches then see Session plans in their Team tab.',
        'Head coaches and assistant coaches then see **Session plans** in their **Team** tab. Both can add plans.'],
      ['Every plan already written. Switching the feature off hides plans, it doesn’t delete them.',
        'If the club ever switches session plans off, the plans are hidden. They aren’t deleted.'],
    ],
    app: ['Admins', () => shot('plan-switch', { y: 480, hl: [[24, 848, 342, 53, '0:1']] }), [
      'The switch is in **Club features**, in the **Club** tab. It starts on.',
    ]],
  },
  planStart: {
    title: 'A coach starts a plan',
    facts: [
      ['A coach starts a plan for one session. It can be written before the session or after it.',
        'A coach starts a plan for one session. It can be written before the session or after it.'],
      ['The head coach or an assistant coach, for a squad or team they coach.',
        'The head coach or an assistant coach does this, for a squad or team they coach.'],
      ['Nobody else yet. Nothing is saved until the coach saves it.',
        'Nobody else can see it yet. Nothing is saved until the coach saves it.'],
      ['The session’s name, day, times and place, copied from the calendar.',
        'The plan keeps its own copy of the session’s name, day, times and place. If the calendar changes later, the plan doesn’t.'],
    ],
    app: ['The squad’s or team’s coaches, and admins', () => shot('plan-session', { hl: [[24, 426, 342, 94, '0:1']] }) +
      shot('plan-new', { at: 'data-cap="1"', hl: [[24, 170, 342, 345, '1:2']] }), [
      'The quickest way is from the calendar. Open the session and tap **Add a session plan**. The details are already filled in.',
      'Or start from **Session plans** and pick a session under **Fill in from the calendar**.',
    ]],
  },
  planWrite: {
    title: 'The coach writes the plan',
    facts: [
      ['The coach writes what the session will cover, or attaches the plan they already have.',
        'The coach writes what the session will cover. If the plan is already on paper or in a document, they can attach that instead.'],
      ['The coach. One plan can hold up to 5 photos, PDFs or Word documents.',
        'The coach does this. One plan can hold up to 5 photos, PDFs or Word documents.'],
      ['Whoever the plan is shared with sees all of it. Leave out anything private about one athlete.',
        'Whoever the plan is shared with sees all of it, so leave out anything private about one athlete, such as an injury.'],
      ['The writing, and each photo and file. Photos are of the plan or whiteboard, never of athletes.',
        'The app keeps the writing and every photo and file. Take photos of the plan or the whiteboard, never of athletes.'],
    ],
    app: ['The coach writing it', () => shot('plan-write', { y: 560, hl: [[24, 935, 342, 180, '0:1']] }) +
      shot('plan-files', { y: 900, at: 'data-cap="1"', hl: [[24, 1137, 342, 365, '1:2']] }), [
      'Write as much or as little as you need: warm up, drills, focus areas.',
      'Then open **Photos and files**. Choose photos, take one of the whiteboard, or attach a PDF or Word document.',
    ]],
  },
  planShare: {
    title: 'The coach chooses who sees it',
    facts: [
      ['Before saving, the coach chooses who the plan is shared with.',
        'Before saving, the coach chooses who the plan is shared with.'],
      ['The coach. To start with, it is shared with the other coaches of that squad or team and nobody else.',
        'The coach decides. To start with, it is shared with the other coaches of that squad or team and nobody else.'],
      ['Athletes, only if the coach ticks them. Then the parents of under 18s see it too. Admins see every plan.',
        'Athletes only see it if the coach ticks them. When they do, the parents of athletes under 18 see it too. Admins can always see every plan.'],
      ['Who it is shared with. Only the coach and the admins see the names of coaches chosen one by one.',
        'The app keeps who it is shared with. If the coach picks coaches of other teams by name, only that coach and the admins see those names.'],
    ],
    app: ['The coach writing it', () => shot('plan-share', { y: 1060, hl: [[32, 1331, 326, 72, '0:1']] }) +
      shot('plan-share-ticked', { y: 1100, at: 'data-cap="1"', hl: [[32, 1459, 326, 92, '1:2'], [32, 1557, 326, 120, '2:3']] }), [
      'Open **Share with**. The other coaches are already ticked.',
      'Tick **Its athletes** to share it with the squad or team.',
      'Then add any coaches of other squads and teams by name, and tap **Save session plan**.',
    ]],
  },
  planTold: {
    title: 'They are told once',
    facts: [
      ['Everyone the plan is shared with can read it straight away.',
        'Everyone the plan is shared with can read it straight away.'],
      ['The app tells each person once, if their phone gets its notifications. Never between 8 pm and 7 am.',
        'The app tells each person once, if their phone gets its notifications. A plan shared between 8 pm and 7 am waits until 7 in the morning, so nobody is woken.'],
      ['Coaches and athletes find it in the Team tab. Parents find it in the Family tab.',
        'Coaches and athletes find it in the **Team** tab. Parents find it in the **Family** tab. They can read it, but nobody can reply to it.'],
      ['The plan is marked New until each person opens it. A coach isn’t shown who has read it.',
        'The plan is marked **New** until that person opens it. The coach isn’t shown who has read it, so tell the team in person if something matters.'],
    ],
    app: ['An athlete it is shared with', () => shot('plan-athlete', { hl: [[24, 88, 342, 124, '0:1']] }) +
      shot('plan-read', { at: 'data-cap="1"', hl: [[24, 300, 342, 265, '1:2']] }), [
      'This is what an athlete sees. **New** means they haven’t opened it yet.',
      'They open it to read the plan and its photos and files.',
    ]],
  },
  planSession: {
    title: 'The session is run',
    facts: [
      ['On the day, the plan is one tap from the session in the calendar.',
        'On the day, the plan is one tap from the session in the calendar.'],
      ['The coaches run the session. An assistant coach can step in and follow the same plan.',
        'The coaches run the session. If the head coach is away, an assistant coach can open the same plan and follow it.'],
      ['Each person sees the plan on the session’s page only if it is shared with them.',
        'Each person sees the plan on the session’s page only if it is shared with them.'],
      ['The plan says what was planned. Attendance, kept separately, says who was there.',
        'The plan says what was planned. Attendance is kept separately and says who was there.'],
    ],
    app: ['The squad’s or team’s coaches', () => shot('plan-session-has', { hl: [[24, 324, 342, 176, '0:1']] }), [
      'The coach opens the session. **Take attendance** and **Session plan** are together.',
    ]],
  },
  planChange: {
    title: 'The coach updates it afterwards',
    facts: [
      ['Sessions don’t always go to plan. The coach changes it to say what was really covered.',
        'Sessions don’t always go to plan. Afterwards, the coach changes it to say what was really covered.'],
      ['The coach who wrote it, or an admin. Other coaches can read it but can’t change it.',
        'Only the coach who wrote it or an admin can change it. Other coaches can read it but can’t change it.'],
      ['The same people as before. They aren’t told again when a plan changes.',
        'The same people see the new version. They aren’t told again when a plan changes. Anyone added for the first time is told then.'],
      ['When it was last changed, and by whom. The older wording isn’t kept.',
        'The app keeps when it was last changed and who changed it. It doesn’t keep the older wording.'],
    ],
    app: ['The coach who wrote it, and admins', () => shot('plan-own', { hl: [[24, 204, 342, 116, '0:1']] }) +
      shot('plan-own', { y: 300, at: 'data-cap="1"', hl: [[24, 794, 342, 48, '1:2']] }), [
      'The plan says who added it and when. If it has been changed, it says that too.',
      'Tap **Change this plan** to update it, add a photo or share it with someone else.',
    ]],
  },
  planAdmin: {
    title: 'Someone else ran the session',
    facts: [
      ['Some sessions aren’t run by a coach, such as conditioning with an outside trainer. They need a plan too.',
        'Some sessions aren’t run by one of the club’s coaches. Conditioning with an outside trainer is one example. Those need a plan too.'],
      ['An admin adds it for any squad or team, and writes who ran the session.',
        'An admin adds it. They can do that for any squad or team, and they write who ran the session.'],
      ['Whoever the admin shares it with, in the same way as a coach’s plan.',
        'It is shared in the same way as a coach’s plan, so the coaches can see what their athletes did.'],
      ['Who ran the session, and that an admin added the plan.',
        'The app keeps who ran the session and shows that an admin added the plan.'],
    ],
    app: ['Admins', () => shot('plan-admin', { y: 560, hl: [[24, 980, 342, 82, '0:1']] }), [
      'The form is the same one coaches use, with one more box: **Run by**.',
    ]],
  },
  planAgain: {
    title: 'A good plan is used again',
    facts: [
      ['A coach can start a new plan from an old one, instead of writing it out again.',
        'A coach can start a new plan from an old one instead of writing it out again.'],
      ['Any coach who can read the plan, for a squad or team they coach. Admins can too.',
        'Any coach who can read the plan can do this, for a squad or team they coach. So can an admin.'],
      ['The new plan has its own sharing. Check it before saving.',
        'The new plan starts with the old one’s sharing choices, so check them before saving.'],
      ['Both plans. The old one doesn’t change, and the photos and files are copied across.',
        'The app keeps both plans. The old one doesn’t change, and its photos and files are copied across.'],
    ],
    app: ['Coaches, and admins', () => shot('plan-shared', { hl: [[126, 160, 190, 36, '0:1']] }) +
      shot('plan-shared-open', { y: 150, at: 'data-cap="1"', hl: [[24, 666, 342, 48, '1:2']] }), [
      'Plans from other coaches are under **Shared with me**.',
      'Open one and tap **Use again for another session**. Set the day, change what you need and save it.',
    ]],
  },
  planReport: {
    title: 'An admin checks the record',
    facts: [
      ['An admin opens the Session plans report to see which squads and teams have plans, and for which days.',
        'An admin opens the session plans report to see which squads and teams have plans and for which days.'],
      ['A club admin. Once a month is a good habit.',
        'A club admin does this. Once a month is a good habit.'],
      ['Only admins can open it. They can save it as a PDF for a committee meeting.',
        'Only admins can open the report. They can save it as a PDF to take to a committee meeting.'],
      ['Who added each plan, who ran it, when it was added and when it was last changed.',
        'The report lists who added each plan, who ran the session, when the plan was added and when it was last changed. What the plan says isn’t in the report.'],
    ],
    tablet: ['plan-report-tablet', [
      [0, 0, [46, 84, 768, 54]], [220, 0, [46, 598, 768, 136], 'plan-report-groups'], [130, 0, [46, 318, 768, 276], 'plan-report-groups'],
    ], [
      'The admin picks the period and the squads and teams.',
      'A squad or team with no plans has a warning mark beside its name. That is a reason to ask, not proof that nothing was planned.',
      'The report doesn’t check plans against the calendar, so the admin compares the days with the sessions that were held.',
    ]],
  },
  planKeep: {
    title: 'Plans are kept',
    facts: [
      ['Plans stay as the club’s record of what was coached, even after a coach leaves.',
        'Plans stay as the club’s record of what was coached, even after a coach leaves the club.'],
      ['Coaches can’t delete a plan. Only an admin can, for one added by mistake.',
        'Coaches can’t delete a plan. Only an admin can, for example if one was added by mistake. It can’t be undone.'],
      ['Athletes and coaches keep reading the plans shared with them while they are in the squad or team.',
        'Athletes and coaches can keep reading the plans shared with their squad or team while they are in it.'],
      ['Every plan, unless the club turns on Remove old records. Then plans go when attendance does.',
        'The app keeps every plan unless the club turns on **Remove old records**. Then plans are kept for as long as attendance is, and the club chooses how long that is.'],
    ],
  },
});
const LIST = [['planSetup', 0], ['planStart', 1], ['planWrite', 1], ['planShare', 2], ['planTold', 2], ['planSession', 3],
  ['planChange', 4], ['planAdmin', 4], ['planAgain', 4], ['planReport', 5], ['planKeep', 5]];
const SCENES = [
  title(1, 'How session plans work', 'From a coach’s idea<br>to the club’s record',
    'How session plans work, from a coach’s idea to the club’s record.'),
  { name: 'Why keep a plan?',
    html: phead(-1, 'Before we start', 'Why keep a plan?') + plines([
      ['A session plan says what a squad or team worked on, on one day', '0'],
      ['Coaches share ideas, and someone can step in when a coach is away', '1'],
      ['Athletes know what is coming, and parents of under 18s can see it too', '2'],
      ['The club has a record of what was coached, and who ran it', '3'],
    ], 420),
    captions: [
      'A session plan says what a squad or team worked on, on one day.',
      'It helps coaches share ideas, and it means someone can step in when a coach is away.',
      'When a coach shares it with athletes, they know what is coming. The parents of those under 18 can see it too.',
      'And the club has a record of what was coached and who ran it.',
    ] },
  wholeProcess([
    ['Set up', 'Session plans are on, and coaches are in their teams'],
    ['Write', 'A plan for one session, with photos and files'],
    ['Share', 'With coaches, athletes and parents of under 18s'],
    ['Session', 'The plan is on the session’s page on the day'],
    ['After', 'Updated, added for others, and used again'],
    ['Record', 'An admin checks the report, and plans are kept'],
  ], [
    'There are six stages. The bar along the top always shows which one you are in.',
    'For every step, this guide says what happens, who does it, who can see it and what is kept. Then it shows the step in the app.',
  ]),
  ...steps(LIST),
  end(['Write a plan <b>for every session</b>, before or after it', 'Choose <b>who sees it</b>, and leave out anything private',
    'Update it to say what was <b>really covered</b>', 'An admin checks the <b>report</b> for gaps'], ''),
];
