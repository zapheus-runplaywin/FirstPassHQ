// Process guide: a season of KPIs, as a way to help each person grow (Matt, 29 December 2026). One team, one season:
// an athlete, an assistant coach, a head coach and a manager each work on something of their own.
// Its steps are its own, in the shape process-steps.js gives. The app screens are taken by ../retake-kpi-shots.sh.
// Rules behind each line: docs/specs/goals-kpis-stats.md. What to say in a talk is advice, not a rule the app holds.
STAGES = ['Set up', 'Talk', 'Set', 'Progress', 'Review', 'Result'];
SERIES.label = 'Process guide'; SERIES.total = 1;
// Numbered lines, one for each caption: [on screen, spoken].
const said = (now, tag, heading, lines) => ({
  name: heading,
  html: phead(now, tag, heading) + plines(lines.map(([text], i) => [text, String(i)]), 420),
  captions: lines.map(([, caption]) => caption),
});
Object.assign(STEP, {
  kpiReady: {
    title: 'The club gets ready',
    facts: [
      ['The club turns on season KPIs and chooses the dates when everyone will stop and talk.',
        'The club turns on season KPIs and chooses the dates when everyone will stop and talk.'],
      ['A club admin. The feature is off until then.', 'A club admin does both. The feature is off until then.'],
      ['Anyone with KPIs sees the review dates on their own page. So does whoever set them.',
        'Anyone with KPIs sees the review dates on their own page, and so does the person who sets them.'],
      ['The dates for that season. Two is a good start: one in the middle and one at the end.',
        'The app keeps the dates for that season. Two is a good start: one in the middle and one at the end.'],
    ],
    app: ['Admins, in the Club tab', () => shot('kpi-feature', { hl: [[24, 318, 342, 174, '0:1'], [154, 436, 138, 38, '1:2']] }) +
      shot('kpi-dates', { at: 'data-cap="2"', hl: [[24, 307, 342, 250, '2:3']] }), [
      'Dana opens **Club features**, finds **Season KPIs** and turns it on.',
      'It can start with pilot teams only.',
      'Then **Season KPI reviews**. Dana taps **Add a review date**, names it Mid-season review and picks the date.',
    ]],
  },
  kpiTalk: {
    scenes: (tag, now) => [said(now, tag, 'Start with a talk', [
      ['“What would you like to be better at by the end of the season?”',
        'Before anything goes in the app, Casey asks each athlete one question. What would you like to be better at by the end of the season?'],
      ['The coach starts the talk. The athlete does most of it', 'The coach starts the talk and the athlete does most of it.'],
      ['At training, in person. Nothing is in the app yet', 'It happens at training, in person. Nothing is in the app yet.'],
      ['“I see the pass into the circle, but I don’t back myself to throw it.”',
        'Jordan says: I see the pass into the circle, but I don’t back myself to throw it. That is what they will work on.'],
    ])],
  },
  kpiAthlete: {
    title: 'An athlete’s plan',
    facts: [
      ['Casey turns the talk into an OKR for Jordan.', 'Casey turns the talk into an OKR for Jordan.'],
      ['Any of the team’s coaches with a current Working With Children Check. Athletes can’t add their own.',
        'Any of the team’s coaches with a current Working With Children Check can set one for its athletes. Athletes can’t add their own in the app, which is why the talk comes first.'],
      ['Jordan, the team’s coaches, admins, and parents of those under 18. Not teammates or the committee.',
        'Jordan can see it, and so can the team’s coaches, the club’s admins and the parents of those under 18. Teammates and the committee can’t.'],
      ['The plan, and the name of the coach who set it.', 'The app keeps the plan and the name of the coach who set it.'],
    ],
    app: ['The team’s coaches, in the Team tab', () => shot('kpi-list-casey', { y: 560, hl: [[24, 948, 342, 94, '0:0+2.6']] }) +
      shot('kpi-jordan-empty', { at: 'data-cap="0+2.6"', hl: [[24, 288, 342, 48, '0+2.6:1']] }) +
      shot('kpi-add', { y: 110, at: 'data-cap="1"', hl: [[24, 344, 342, 84, '1:2'], [24, 444, 342, 178, '2:3']] }) +
      shot('kpi-add', { y: 620, at: 'data-cap="3"', hl: [[24, 644, 342, 476, '3:4']] }) +
      shot('kpi-add', { y: 1130, at: 'data-cap="4"', hl: [[24, 1146, 342, 476, '4:5']] }) +
      shot('kpi-add', { y: 1730, at: 'data-cap="5"', hl: [[24, 1730, 342, 186, '5:5+3'], [24, 2240, 342, 48, '5+3:6']] }), [
      'Casey opens **Season KPIs**, taps Jordan, then **Add a KPI or OKR**.',
      'The objective uses Jordan’s own idea: Back myself to feed the circle.',
      'Under **Details**, Casey writes why it matters: You see the pass early. Now trust it.',
      'The first key result is a number: good feeds out of 20 at training. The target is 16 and the starting point is 11.',
      'The second is extra passing sessions, with a target of 10.',
      'The third is to lead a team warm-up, which is **Done or not done**. Then **Add OKR**.',
    ]],
  },
  kpiAssistant: {
    title: 'An assistant coach’s plan',
    facts: [
      ['Coaches grow too. Casey asks Alex the same question. Alex wants to run a whole session without help.',
        'Coaches grow too. Casey asks Alex the same question, and Alex wants to run a whole session without help.'],
      ['A head coach, for the assistants of their team. The committee and admins can add to them.',
        'A head coach sets KPIs for the assistant coaches of their team. The committee and admins can add to them.'],
      ['Alex, Casey, the committee and admins. Not athletes or parents.',
        'Alex can see the plan, and so can Casey, the committee and the club’s admins. Athletes and parents can’t.'],
      ['Alex’s development plan for the season.', 'The app keeps it as Alex’s development plan for the season.'],
    ],
    app: ['Alex, Casey, the committee and admins', () => shot('kpi-alex', { y: 170, hl: [[36, 252, 318, 58, '0:1'], [36, 322, 318, 320, '1:2']] }), [
      'The objective is: Run a full session on my own.',
      'The key results are six sessions led and asking two athletes what worked.',
    ]],
  },
  kpiHeadCoach: {
    title: 'The head coach and the manager',
    facts: [
      ['Someone looks out for Casey and Sam as well. Morgan sits down with each of them.',
        'Someone should be looking out for Casey and Sam as well. Morgan sits down with each of them.'],
      ['The committee and admins set them for head coaches and managers. Nobody can set their own.',
        'The committee and admins set KPIs for head coaches and managers. Nobody can set their own.'],
      ['Casey sees Casey’s, and Sam sees Sam’s. The committee and admins see both.',
        'Casey can see Casey’s, and Sam can see Sam’s. The committee and admins can see both.'],
      ['Each one, under that person’s name in that team.', 'The app keeps each one under that person’s name in that team.'],
    ],
    app: ['The committee and admins, in the Club tab', () => shot('kpi-list-morgan', { hl: [[24, 226, 342, 94, '0:0+2.6']] }) +
      shot('kpi-casey', { y: 170, at: 'data-cap="0+2.6"', hl: [[36, 252, 318, 180, '0+2.6:1']] }) +
      shot('kpi-sam-edit', { y: 110, at: 'data-cap="1"', hl: [[24, 344, 342, 84, '1:2']] }) +
      shot('kpi-sam-edit', { y: 620, at: 'data-cap="2"', hl: [[36, 686, 318, 372, '2:3']] }) +
      shot('kpi-sam-edit', { y: 1090, at: 'data-cap="3"', hl: [[24, 1146, 342, 266, '3:4']] }), [
      'Casey wants to know every athlete better. Morgan adds a KPI: One-to-one talks with athletes, with a target of 20.',
      'Sam spends every Friday night answering the same questions. The objective is: Make game day calmer for everyone.',
      'One key result is late changes to the plan. It starts at 6 a month, the target is 2, and **Lower is better** is ticked.',
      'The other is to teach a parent to run the scorebench. Next season, Sam won’t have to do it all.',
    ]],
  },
  kpiProgress: {
    title: 'Progress through the season',
    facts: [
      ['As the season goes, each person records where they are up to.', 'As the season goes, each person records where they are up to.'],
      ['They can, and so can the people who set their KPIs.', 'They can do it themselves, and so can the people who set their KPIs.'],
      ['The same people who see the plan.', 'The same people who see the plan see the progress.'],
      ['The latest figure, who recorded it and when. A bar shows how close it is to the target.',
        'The app keeps the latest figure, who recorded it and when. A bar shows how close it is to the target.'],
    ],
    app: ['The same people who see the plan', () => shot('kpi-list-jordan', { hl: [[24, 226, 342, 94, '0:1']] }) +
      shot('kpi-progress', { y: 460, at: 'data-cap="1"', hl: [[36, 660, 318, 88, '1:2'], [36, 750, 318, 142, '2:3']] }), [
      'Jordan opens **Season KPIs**, then the team under **Yours**.',
      'After an extra passing session, Jordan changes 3 to 4 and taps **Save**.',
      'After leading the warm-up, it is **Mark as done**.',
      'It takes a few seconds, and it is a good way to notice your own effort.',
    ]],
  },
  kpiReview: {
    title: 'The mid-season review',
    facts: [
      ['Half way through, each person hears how they are going. It is a talk first and a note second.',
        'Half way through, each person hears how they are going. It is a talk first and a note second.'],
      ['Everyone who set a KPI for someone writes their review. Alex could hear from Casey and the committee.',
        'Everyone who set a KPI for someone writes their review. Alex could hear from both Casey and the committee, and would see both notes.'],
      ['The same people who see the plan.', 'The same people who see the plan see the reviews.'],
      ['Each note, with the name of the person who wrote it.', 'The app keeps each note with the name of the person who wrote it.'],
    ],
    app: ['The same people who see the plan', () => shot('kpi-own-view', { y: 860, hl: [[24, 1034, 342, 234, '0:1']] }) +
      shot('kpi-todo-casey', { at: 'data-cap="1"', hl: [[24, 294, 342, 94, '1:2']] }) +
      shot('kpi-review', { y: 1090, at: 'data-cap="2"', hl: [[24, 1454, 342, 98, '2:2+2'], [24, 1214, 342, 232, '2+2:4']] }), [
      'Jordan goes first and fills in **Your own view**: I still hold the ball when it’s crowded. I like the extra sessions.',
      'A week before the date, Casey’s to-do list says **Write 11 KPI reviews**. That is ten athletes and Alex.',
      'Casey reads Jordan’s view, then writes: Your feeds went from 11 to 12. Your timing has changed much more than that.',
      'And one thing to try: Next, throw it on the first look.',
    ]],
  },
  kpiConfirm: {
    title: 'Confirm that you talked',
    facts: [
      ['After the talk, each person confirms that their review was done.', 'After the talk, each person confirms that their review was done.'],
      ['Only they can. A coach or a parent can’t do it for them.', 'Only they can. A coach or a parent can’t do it for them.'],
      ['The people who see the review see that it was confirmed.', 'The people who see the review can see that it was confirmed.'],
      ['The date. If the note changes later, it asks them to confirm again.',
        'The app keeps the date. If the note changes later, it asks them to confirm again.'],
    ],
    app: ['The same people who see the plan', () => shot('kpi-todo-jordan', { hl: [[24, 389, 342, 94, '0:1']] }) +
      shot('kpi-confirm', { y: 900, at: 'data-cap="1"', hl: [[24, 1010, 342, 160, '1:1+2'], [24, 1178, 342, 48, '1+2:3']] }), [
      'Jordan’s to-do list says **Confirm your KPI review was done**.',
      'Jordan reads the note and taps **Confirm this review was done**.',
      'It means they talked. Jordan doesn’t have to agree with every word.',
    ]],
  },
  kpiParents: {
    scenes: (tag, now) => [said(now, tag, 'What parents see', [
      ['The plan, the progress, the reviews and what Jordan wrote',
        'Logan can read Jordan’s plan, the progress, the reviews and what Jordan wrote.'],
      ['Parents can’t change anything or confirm a review', 'Logan can’t change anything or confirm a review. The plan is Jordan’s.'],
      ['Parents of under 18s see it, and who else has opened it',
        'It is there for parents of athletes under 18. When a coach or an admin opens it, the app keeps a note that Logan can see.'],
      ['“What are you working on this week?”', 'A good question for the drive home is: What are you working on this week?'],
    ]), papp(now, `${tag} · In the app`, 'What parents see', 'Parents of under 18s, in the Family tab', shot('kpi-list-logan', { hl: [[24, 226, 342, 94, '0:1']] }) +
      shot('kpi-logan', { y: 170, at: 'data-cap="1"', hl: [[24, 226, 342, 470, '1:2']] }) +
      shot('kpi-logan', { y: 620, at: 'data-cap="2"', hl: [[24, 776, 342, 290, '2:3']] }), [
      'Logan opens **Season KPIs** and taps Jordan’s name under **Your children**.',
      'The plan and the progress are at the top.',
      'Casey’s review and Jordan’s own view are below it.',
    ])],
  },
  kpiResult: {
    title: 'The end of the season',
    facts: [
      ['At the last review, each KPI gets a result: met, partly met or not met.',
        'At the last review, each KPI gets a result: met, partly met or not met.'],
      ['The people who can set a KPI record its result. Nobody can record their own.',
        'The people who can set a KPI record its result. Nobody can record their own.'],
      ['The same people who see the plan.', 'The same people who see the plan see the result.'],
      ['The result, the note beside it and who recorded it.', 'The app keeps the result, the note beside it and who recorded it.'],
    ],
    app: ['The same people who see each plan', () => shot('kpi-result', { y: 330, hl: [[36, 352, 318, 510, '0:1']] }) +
      shot('kpi-result', { y: 760, at: 'data-cap="1"', hl: [[36, 926, 318, 62, '1:2'], [36, 996, 318, 246, '2:3']] }) +
      shot('kpi-result-alex', { y: 240, at: 'data-cap="3"', hl: [[36, 698, 318, 62, '3:4']] }) +
      shot('kpi-result-casey', { y: 170, at: 'data-cap="4"', hl: [[36, 550, 318, 62, '4:5']] }) +
      shot('kpi-result-sam', { y: 280, at: 'data-cap="5"', hl: [[36, 738, 318, 62, '5:6']] }), [
      'Jordan reached 13 good feeds out of 20, did 12 extra sessions and led the warm-up.',
      'Casey picks **Partly met**. The note matters more than the result.',
      'You throw that pass in games now. At the start of the season you wouldn’t have. Then **Save result**.',
      'Alex led 7 sessions and asked two athletes what worked. **Met**.',
      'Casey had 18 of the 20 talks. **Partly met**, and every plan in the team started with one of them.',
      'Sam’s late changes went from 6 a month to 3, and a parent can now run the scorebench. **Partly met**, and a much better Friday night.',
    ]],
  },
  kpiClub: {
    scenes: (tag, now) => [said(now, tag, 'What the club sees', [
      ['Every coach’s and manager’s KPIs in one report: who has support, and who has been missed',
        'An admin can see the KPIs of every coach and manager in one report. Its real use is to show who is getting support and who has been missed.'],
      ['Only admins can open it, and save it as a PDF', 'Only admins can open it. They can save it as a PDF for the board.'],
      ['Progress, results and whether each review was done, but not what was said',
        'It shows each KPI, its progress, its result and whether each review was done. It leaves out what was said in the reviews.'],
      ['Athletes’ KPIs are never in it', 'Athletes’ KPIs are never in it.'],
    ]), { name: 'What the club sees: on a tablet', beside: 'narrow',
      html: phead(now, `${tag} · In the app`, 'What the club sees') +
        ptablet('kpi-report-tablet', [[60, 0, [52, 158, 756, 100]], [60, 0, [52, 158, 756, 100]], [430, 0, [52, 706, 756, 210]]]),
      captions: [
        'Dana opens the **Season KPIs** report. One person has no KPIs. It is the assistant coach of another team.',
        'That isn’t a mark against the coach. It means nobody has sat down with them yet, so Morgan does.',
        'Each team has its own list, and **Export PDF** makes the copy for the board.',
      ] }],
  },
  kpiNext: {
    scenes: (tag, now) => [said(now, tag, 'Next season', [
      ['Past plans can still be read, but not changed',
        'When an admin archives the season, the plans can still be read but not changed. They are under **Past seasons**.'],
      ['Each season starts with the same question',
        'KPIs don’t carry over. Each new season starts with the same question: what would you like to be better at?'],
      ['“I want to lead the attack.”', 'Jordan already has an answer: I want to lead the attack.'],
      ['The club chooses how long to keep athletes’ KPIs',
        'If the club removes old records, it chooses how long to keep athletes’ KPIs, from one to five years. Coaches’ and managers’ stay.'],
    ])],
  },
});
const LIST = [['kpiReady', 0], ['kpiTalk', 1], ['kpiAthlete', 2], ['kpiAssistant', 2], ['kpiHeadCoach', 2], ['kpiProgress', 3],
  ['kpiReview', 4], ['kpiConfirm', 4], ['kpiParents', 4], ['kpiResult', 5], ['kpiClub', 5], ['kpiNext', 5]];
// The advice between the steps, which has no number: the scene each one follows, and what it says.
const ADVICE = {
  'Start with a talk': [said(1, 'Talk · Good to know', 'KPI or OKR?', [
    ['A <strong>KPI</strong> is one thing to measure, with a target', 'The app has two kinds. A KPI is one thing to measure, with a target.'],
    ['An <strong>OKR</strong> is an objective with up to five key results',
      'An OKR is an objective with up to five key results. The objective says what you want to become. The key results show you are getting there.'],
    ['An OKR often suits growth better. A KPI suits one clear habit',
      'An OKR often suits growth better, because it starts with the person. A KPI suits one clear habit.'],
    ['One or two each is plenty', 'One or two for each person is plenty. The app allows ten, but nobody can work on ten things at once.'],
  ])],
  'An athlete’s plan: in the app': [said(2, 'Set · Good to know', 'Choose what they can control', [
    ['“Ten extra passing sessions” depends on Jordan. “Win the grand final” doesn’t',
      'Win the grand final depends on twelve other people. Ten extra passing sessions depends on Jordan.'],
    ['Add a starting point. Going from 11 to 14 is real progress',
      'Pick a starting point where you can. Going from 11 to 14 is real progress, even when the target was 16.'],
    ['Leave out body weight, injuries and anything private',
      'Leave out body weight, injuries and anything private. A KPI is not the place for them.'],
  ])],
  'The mid-season review: in the app': [said(4, 'Review · Good to know', 'What to say in a review', [
    ['Say what has changed, with one thing you saw', 'Say what has changed, with one thing you saw.'],
    ['Ask what is getting in the way', 'Ask what is getting in the way.'],
    ['Agree on one thing to try next', 'Agree on one thing to try next.'],
    ['Talk about more than the number', 'If the only thing you talk about is the number, you have missed the best part.'],
  ]), pfacts(4, 'Review · Good to know', 'When a target is wrong', [
    ['Jordan has gone from 11 to 12, and 16 looks a long way off. Casey and Jordan agree on 14.',
      'Jordan has gone from 11 to 12, and 16 now looks a long way off. Casey and Jordan talk and agree on 14.'],
    ['Only the people who can set the KPI.', 'Only the people who can set the KPI can change it.'],
    ['The people who see the plan see the new target.', 'The people who see the plan see the new target.'],
    ['The progress stays, but not the old target. Casey says why in the review.',
      'The progress stays, but the old target isn’t kept. So Casey says in the review why it changed.'],
  ]), papp(4, 'Review · In the app', 'When a target is wrong', 'The team’s coaches', shot('kpi-target', { y: 620, hl: [[36, 842, 160, 84, '0:0+2.6']] }) +
    shot('kpi-target', { y: 1130, at: 'data-cap="0+2.6"', hl: [[24, 1640, 342, 48, '0+2.6:1']] }), [
    'Casey taps **Edit OKR**, changes the target to 14 and taps **Save**.',
  ])],
};
const SCENES = [
  title(1, 'How season KPIs work', 'A plan to help each person grow,<br>on the court and beside it',
    'Season KPIs. A plan to help each person grow, on the court and beside it.'),
  said(-1, 'Before we start', 'What they are for', [
    ['A KPI can sound like a test you pass or fail', 'KPI is short for key performance indicator. It can sound like a test you pass or fail.'],
    ['Used well, it is a plan for getting better',
      'Used well, it is a plan for getting better. You choose something to work on, see how far you have come and talk about it along the way.'],
    ['It is for the people who run the team as much as the people who play',
      'That goes for the people who run the team as much as the people who play in it.'],
    ['One team, one season. Your club may do it differently',
      'This guide follows Bayside’s 17 and Under team for one season. It is one way to do it. Your club may do it differently.'],
  ]),
  said(-1, 'Before we start', 'Who is in it', [
    ['<strong>Jordan</strong>, an athlete, and <strong>Logan</strong>, Jordan’s parent', 'Jordan is 16 and plays wing attack. Logan is Jordan’s parent.'],
    ['<strong>Casey</strong>, head coach, <strong>Alex</strong>, assistant coach, and <strong>Sam</strong>, manager',
      'Casey is the head coach, Alex is the assistant coach and Sam is the manager.'],
    ['<strong>Morgan</strong>, on the committee, and <strong>Dana</strong>, an admin', 'Morgan is on the committee and Dana is a club admin.'],
    ['Four of them will work on something of their own', 'By the end of the season, four of them will have worked on something of their own.'],
  ]),
  wholeProcess([
    ['Set up', 'Turned on, with two review dates'],
    ['Talk', 'What would you like to be better at?'],
    ['Set', 'A plan for each athlete, coach and manager'],
    ['Progress', 'Recorded as the season goes'],
    ['Review', 'A talk, a note and a next step'],
    ['Result', 'How far they came, and what is next'],
  ], [
    'There are six stages: set up, talk, set, progress, review and result.',
    'The bar along the top always shows which one you are in. For every step, this guide says what happens, who does it, who can see it and what is kept.',
  ]),
  ...steps(LIST).flatMap((scene) => [scene, ...(ADVICE[scene.name] || [])]),
  said(-1, 'In one place', 'Who can see what', [
    ['<strong>An athlete’s:</strong> the athlete, their coaches in that team, admins, and parents if they are under 18',
      'An athlete’s can be seen by the athlete, their coaches in that team, the club’s admins and their parents if they are under 18.'],
    ['<strong>An assistant coach’s:</strong> the assistant, their head coach, the committee and admins',
      'An assistant coach’s: the assistant, their head coach, the committee and admins.'],
    ['<strong>A head coach’s or manager’s:</strong> that person, the committee and admins',
      'A head coach’s or a manager’s: that person, the committee and admins.'],
    ['<strong>Never</strong> teammates. Athletes and parents never see a coach’s or a manager’s',
      'Teammates never see each other’s. Athletes and parents never see a coach’s or a manager’s.'],
  ]),
  end(['<b>Athletes:</b> choose something you want to get better at', '<b>Coaches and managers:</b> you deserve a plan too, so ask for one',
    '<b>Whoever sets them:</b> talk first, write second and notice the progress'], ''),
];
