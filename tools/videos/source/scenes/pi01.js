// Process guide: injuries, from the report to being cleared to play (Matt, 29 December 2026).
// Its steps are its own, in the shape process-steps.js gives (four facts, then the app's screens).
// The app screens are taken by ../retake-injury-shots.sh. Rules behind each line: docs/specs/injuries-and-medical.md.
STAGES = ['Set up', 'Report', 'Confirm', 'Recover', 'Clear', 'Record'];
SERIES.label = 'Process guide'; SERIES.total = 1;
Object.assign(STEP, {
  injurySetup: {
    title: 'The club gets ready',
    facts: [
      ['An admin puts each physio in the squads and teams they look after, and checks the club’s injury settings.',
        'An admin puts each physio in the squads and teams they look after and checks the club’s injury settings.'],
      ['A club admin. A club can also have a Head Physio, who looks after everyone.',
        'A club admin does this. A club can also have a Head Physio, who looks after everyone.'],
      ['The admin decides if the whole committee sees injuries, or only chosen members.',
        'The admin decides whether the whole committee sees injuries or only chosen members.'],
      ['The club’s choices: who endorses a clearance, and the least time off after a concussion.',
        'The app keeps the club’s choices, such as who can endorse a clearance and the least time off after a concussion.'],
    ],
    app: ['Admins', () => shot('inj-settings-clearance', { y: 180, hl: [[24, 366, 342, 200, '0:1'], [24, 584, 342, 178, '1:2']] }) +
      shot('inj-settings-committee', { y: 180, at: 'data-cap="2"', hl: [[24, 362, 342, 440, '2:3']] }), [
      'A coach or a physio can endorse a clearance. The club can choose to let only physios do it.',
      'After a concussion, the wait is 21 days, or 12 for a club with an elite program.',
      'And this is where the admin chooses which committee members see injuries.',
    ]],
  },
  injuryConsent: {
    title: 'Parents give their consent',
    facts: [
      ['For an athlete under 18, a parent says yes to the club seeing injuries and health information.',
        'For an athlete under 18, a parent says yes to the club seeing injuries and health information.'],
      ['A verified parent or guardian. It is best done before the season, not after an injury.',
        'A verified parent or guardian does this. It is best done before the season, not after an injury.'],
      ['Without it, only the child, their parents and the admins can see an injury.',
        'Without it, only the child, their parents and the admins can see an injury.'],
      ['Who agreed, and when. The parent can change their mind at any time.',
        'The app keeps who agreed and when. The parent can change their mind at any time.'],
    ],
    app: ['The athlete and their parents', () => shot('inj-consent', { y: 380, hl: [[24, 470, 342, 256, '0:1']] }), [
      'The parent switches on **Injuries and health information**. It is needed before anyone can clear the athlete to play.',
    ]],
  },
  injuryLog: {
    title: 'Staff log the injury',
    facts: [
      ['Someone is hurt. After first aid, the staff member who was there logs it on their phone.',
        'Someone is hurt. After first aid, the staff member who was there logs it on their phone.'],
      ['A coach, manager or physio of the athlete’s squad or team.',
        'That is a coach, manager or physio of the athlete’s squad or team.'],
      ['The athlete and their parents are told. Logging it doesn’t let a manager read the record.',
        'The athlete and their parents are told. A manager can log an injury, but that doesn’t let them read the record.'],
      ['What happened, where, when, and who logged it.',
        'The app keeps what happened, where and when, and who logged it.'],
    ],
    app: ['The staff member logging it', () => shot('inj-log', { hl: [[24, 78, 342, 116, '0:1'], [24, 208, 342, 280, '1:2']] }) +
      shot('inj-logged', { at: 'data-cap="2"', hl: [[24, 88, 342, 140, '2:3']] }), [
      'The coach picks the athlete.',
      'Then they write where the injury is and what happened, and tap **Log injury**.',
      'The family is told straight away and can add to the record from there.',
    ]],
  },
  injuryReport: {
    title: 'Or the family reports it',
    facts: [
      ['If nobody has logged it, the athlete or a parent reports the injury themselves.',
        'If nobody has logged it, the athlete or a parent reports the injury themselves.'],
      ['The athlete, or a verified parent of an athlete under 18.',
        'The athlete does this, or a verified parent if the athlete is under 18.'],
      ['Their coaches and physios, the committee members who see injuries, and admins. Never teammates.',
        'Their coaches and physios can see it. So can the committee members who see injuries and the admins. Teammates never can.'],
      ['If they have seen a physio, and who. This can be added later.',
        'The app also keeps whether they have seen a physio and who it was. The family can add that later.'],
    ],
    app: ['The family, and those who look after the athlete', () => shot('inj-new', { y: 60, hl: [[24, 120, 342, 280, '0:1']] }) +
      shot('inj-new', { y: 300, at: 'data-cap="1"', hl: [[24, 616, 342, 90, '1:2']] }) +
      shot('inj-new', { y: 700, at: 'data-cap="2"', hl: [[24, 842, 342, 344, '2:3']] }), [
      'The parent writes where the injury is and what happened.',
      'They add the day they expect the athlete back. A best guess is fine.',
      'If they saw a physio from outside the club, they add the name and the practice.',
    ]],
  },
  injuryConcussion: {
    title: 'A knock to the head',
    facts: [
      ['Any knock to the head, face or neck is a possible concussion. If in doubt, sit them out.',
        'Any knock to the head, face or neck is treated as a possible concussion. If in doubt, sit them out.'],
      ['Whoever reports or logs it switches on Possible concussion. The athlete then sees a doctor.',
        'Whoever reports or logs it switches on **Possible concussion**. The athlete then needs to see a doctor.'],
      ['The same people as any other injury. It shows at the top of the record.',
        'The same people can see it as any other injury, and it shows at the top of the record.'],
      ['The first day they can ask for clearance. Only a physio can switch it off, once a doctor rules it out.',
        'The app keeps the first day they can ask for clearance. Only a physio can switch it off, and only once a doctor has ruled it out.'],
    ],
    app: ['The family, and those who look after the athlete', () => shot('inj-open-logan-concussion', { y: 80, hl: [[24, 184, 342, 146, '0:1'], [24, 386, 342, 20, '1:2']] }) +
      shot('inj-open-logan-concussion', { y: 330, at: 'data-cap="2"', hl: [[24, 612, 342, 210, '2:3']] }), [
      'The record says what to do, in plain words.',
      '**Clearance from** is the first day they can ask to come back.',
      'They will need a doctor’s clearance, and only a physio can endorse it.',
    ]],
  },
  injuryConfirm: {
    title: 'A physio confirms the injury',
    facts: [
      ['A physio looks at the athlete, confirms the injury and says when they expect them back.',
        'A physio looks at the athlete, confirms the injury and says when they expect them back.'],
      ['The physio of their squad or team, or the Head Physio. Nobody else can.',
        'The physio of their squad or team does this, or the Head Physio. Nobody else can.'],
      ['Everyone who can see the injury reads what the physio wrote.',
        'Everyone who can see the injury can read what the physio wrote, including the coaches and the family.'],
      ['Who confirmed it and when, their assessment, and the day they expect the athlete back.',
        'The app keeps who confirmed it and when, their assessment and the day they expect the athlete back.'],
    ],
    app: ['The athlete’s physios', () => shot('inj-list', { hl: [[24, 256, 342, 156, '0:1']] }) +
      shot('inj-confirm', { y: 290, at: 'data-cap="1"', hl: [[24, 388, 342, 180, '1:2'], [24, 692, 342, 80, '2:3']] }), [
      'A new injury is marked for the physio to confirm. Their phone tells them too, without naming the injury.',
      'They write what they found.',
      'Then they choose the day the athlete should be back, and tap **Confirm**.',
    ]],
  },
  injuryTeam: {
    title: 'Staff see who is injured',
    facts: [
      ['The athlete shows as Injured, so nobody asks them to do too much.',
        'The athlete shows as injured, so nobody asks them to do too much.'],
      ['The app does this by itself. Nobody has to pass a message on.',
        'The app does this by itself. Nobody has to pass a message on.'],
      ['Their coaches, managers and physios. Teammates and other parents don’t see it.',
        'Their coaches, managers and physios see it. Teammates and other parents don’t.'],
      ['Only the word Injured, never what the injury is. Cleared shows for 14 days afterwards.',
        'It only says **Injured**, never what the injury is. Once they are cleared, it says **Cleared** for 14 days.'],
    ],
    app: ['The squad’s or team’s staff', () => shot('inj-register', { y: 80, hl: [[24, 362, 342, 60, '0:1']] }) +
      shot('inj-team', { y: 330, at: 'data-cap="1"', hl: [[24, 552, 342, 46, '1:2']] }), [
      'When a coach takes attendance, they see that the athlete is injured and the day they expect to be back.',
      'A manager sees it beside their name in the team. There is nothing to open.',
    ]],
  },
  injuryUpdate: {
    title: 'The record is kept up to date',
    facts: [
      ['After each physio visit, someone adds an update: what was said, and what the athlete can’t do yet.',
        'After each physio visit, someone adds an update. It says what the physio said and what the athlete can’t do yet.'],
      ['The athlete, a parent, or the club’s physio.',
        'The athlete, a parent or the club’s physio can add one.'],
      ['The same people who can see the injury, coaches included.',
        'The same people who can see the injury can read it, so coaches know what to leave out at training.'],
      ['Every update, with the physio’s letter. Members can’t change or remove a letter once it is sent.',
        'The app keeps every update and the physio’s letter. Members can’t change or remove a letter once it is sent.'],
    ],
    app: ['The family, and those who look after the athlete', () => shot('inj-update', { y: 340, hl: [[24, 409, 342, 176, '0:1'], [24, 594, 342, 170, '1:2']] }) +
      shot('inj-update', { y: 640, at: 'data-cap="2"', hl: [[24, 888, 342, 226, '2:3']] }), [
      'The parent writes what the physio said.',
      'Then anything the athlete can’t do yet and the new date, if it has changed.',
      'For an athlete under 18, they attach a photo of the letter, not of the injury.',
    ]],
  },
  injuryPhysioClears: {
    title: 'Way 1: a physio clears them',
    facts: [
      ['The club’s physio sees that the athlete is fit and clears them. Nobody has to ask first.',
        'The club’s physio sees that the athlete is fit and clears them to play. Nobody has to ask first.'],
      ['One of the athlete’s own physios at the club. Never for their own child.',
        'One of the athlete’s own physios at the club does this, but never for their own child.'],
      ['They show as Cleared straight away, for the family, the coaches and on the register.',
        'They show as cleared straight away, for the family, for the coaches and when attendance is taken.'],
      ['The physio’s assessment and report. HQ then checks that everything the club needs is there.',
        'The app keeps the physio’s assessment and their report. HQ then checks that everything the club needs is there.'],
    ],
    app: ['The physio, then the family and the coaches', () => shot('inj-clear', { y: 330, hl: [[24, 409, 342, 176, '0:1']] }) +
      shot('inj-clear', { y: 440, at: 'data-cap="1"', hl: [[24, 778, 342, 252, '1:2']] }) +
      shot('inj-open-casey-physio', { y: 80, at: 'data-cap="2"', hl: [[238, 135, 130, 24, '2:3']] }), [
      'The physio writes their assessment.',
      'They attach their report and tap **Clear to play**.',
      'This is what the coach sees a moment later. The athlete can play.',
    ]],
  },
  injuryAsk: {
    title: 'Way 2: the family asks',
    facts: [
      ['The athlete saw a physio or doctor outside the club, so the family asks for clearance.',
        'Sometimes the athlete saw a physio or doctor outside the club. Then the family asks the club for clearance.'],
      ['The athlete or a parent. A letter from the physio or doctor has to go with it.',
        'The athlete or a parent does this. A letter from the physio or doctor has to go with it.'],
      ['Everyone who can see the injury sees where it is up to.',
        'Everyone who can see the injury can see where it is up to.'],
      ['The letter, who sent it and when. The athlete stays injured until it is signed off.',
        'The app keeps the letter, who sent it and when. The athlete stays injured until the club has signed it off.'],
    ],
    app: ['The family, and those who look after the athlete', () => shot('inj-ask', { y: 330, hl: [[24, 596, 342, 276, '0:1']] }) +
      shot('inj-open-logan-asked', { y: 330, at: 'data-cap="1"', hl: [[24, 406, 342, 186, '1:2']] }), [
      'The parent attaches the letter and taps **Ask for clearance**.',
      'Four steps show what is done and who is next.',
    ]],
  },
  injuryEndorse: {
    title: 'A coach or physio endorses it',
    facts: [
      ['Someone who knows the athlete reads the letter and says they are ready to play.',
        'Someone who knows the athlete reads the letter and says they are ready to play.'],
      ['One of their coaches or physios, never their own parent. After a concussion, only a physio.',
        'One of their coaches or physios does this, but never their own parent. After a concussion, only a physio can.'],
      ['The family sees who endorsed it. If something is missing, it is sent back with a note.',
        'The family sees who endorsed it. If something is missing, it is sent back with a note that says why.'],
      ['Who endorsed it and when. A physio’s endorsement clears them straight away.',
        'The app keeps who endorsed it and when. If a physio endorses it, the athlete is cleared straight away.'],
    ],
    app: ['The family, and those who look after the athlete', () => shot('inj-open-casey-asked', { y: 330, hl: [[24, 842, 342, 58, '0:1'], [24, 588, 342, 100, '1:2']] }), [
      'The coach opens the letter to read it.',
      'Then they tap **Endorse clearance**, or **Send back** if something isn’t right.',
    ]],
  },
  injuryAccept: {
    title: 'The club accepts it',
    facts: [
      ['A second person checks it. When a coach endorsed it, the athlete is cleared once this is done.',
        'A second person checks it. When a coach endorsed it, the athlete is only cleared once this is done.'],
      ['A committee member or admin who didn’t endorse it. A physio’s clearance can be accepted by HQ.',
        'A committee member or an admin does this, and never the person who endorsed it. When a physio cleared the athlete, HQ can accept it for the record by itself.'],
      ['The family and the coaches see that the athlete is cleared. Only the committee and admins see the checks.',
        'The family and the coaches see that the athlete is cleared. Only the committee and admins see the checks HQ made.'],
      ['Who accepted it and when. The committee can still send back one that HQ accepted.',
        'The app keeps who accepted it and when. The committee can still send back one that HQ accepted. Then the athlete is injured again.'],
    ],
    app: ['Committee members who see injuries, and admins', () => shot('inj-open-morgan-endorsed', { y: 330, hl: [[24, 374, 342, 202, '0:1'], [24, 608, 342, 48, '1:2']] }) +
      shot('inj-open-morgan-physio', { y: 330, at: 'data-cap="2"', hl: [[24, 374, 342, 312, '2:3'], [24, 718, 342, 48, '3:4']] }), [
      'Here a coach has endorsed it. Three of the four steps are done.',
      'The committee member reads the letter and taps **Accept clearance**.',
      'Here a physio cleared the athlete. HQ made each of these checks by fixed rules. After a concussion, a person always does this.',
      'A committee member reads through them later and taps **Looked over**.',
    ]],
  },
  injuryViewed: {
    title: 'Families see who has looked',
    facts: [
      ['Every time someone opens or shares a letter, the app writes it down.',
        'Every time someone opens or shares a letter, the app writes it down.'],
      ['The app does this by itself, before the letter opens.',
        'The app does this by itself, before the letter opens.'],
      ['The athlete, their parents and the admins.',
        'The athlete, their parents and the admins can see who has looked.'],
      ['Who it was, their role, the day and the time. Letters open in the app, and can’t be downloaded.',
        'The app keeps who it was, their role, the day and the time. Letters open in the app and can’t be downloaded from it.'],
    ],
    app: ['The athlete, their parents and admins', () => shot('inj-open-logan-asked', { y: 560, hl: [[24, 811, 342, 85, '0:1']] }) +
      shot('inj-viewed', { at: 'data-cap="1"', hl: [[24, 338, 342, 148, '1:2']] }), [
      'Under each letter, the parent sees who has viewed it.',
      'For a child, parents also have one list of everyone at the club who has opened their records.',
    ]],
  },
  injuryAdmin: {
    title: 'The club looks back',
    facts: [
      ['An admin opens the injury report to see what still needs doing and how many injuries there were.',
        'An admin opens the injury report to see what still needs doing and how many injuries there were.'],
      ['A club admin. Once a month is a good habit.',
        'A club admin does this. Once a month is a good habit.'],
      ['Only admins. It holds health information, so take care who gets a copy.',
        'Only admins can open it. It holds health information, so take care with who gets a copy.'],
      ['Every injury and who signed it off. Letters are only removed if the club turns on Remove old records.',
        'The app keeps every injury and who signed it off. If the club turns on **Remove old records**, the letters go some time after the athlete is cleared, and the club chooses how long that is.'],
    ],
    tablet: ['inj-report-tablet', [[60, 0, [14, 206, 832, 160]], [330, 0, [14, 376, 832, 260]], [600, 0, [14, 690, 832, 214]]], [
      'The report starts with what needs action.',
      'Then the number of injuries, how many aren’t cleared yet and how many were possible concussions.',
      'It also splits them by squad or team, and it can be saved as a PDF or a spreadsheet.',
    ]],
  },
});
const LIST = [['injurySetup', 0], ['injuryConsent', 0], ['injuryLog', 1], ['injuryReport', 1], ['injuryConcussion', 1], ['injuryConfirm', 2],
  ['injuryTeam', 3], ['injuryUpdate', 3], ['injuryPhysioClears', 4], ['injuryAsk', 4], ['injuryEndorse', 4], ['injuryAccept', 4],
  ['injuryViewed', 5], ['injuryAdmin', 5]];
const SCENES = [
  title(1, 'How injuries work', 'From the report<br>to being cleared to play',
    'How injuries work, from the report to being cleared to play.'),
  { name: 'Why keep a record?',
    html: phead(-1, 'Before we start', 'Why keep a record?') + plines([
      ['Everyone who looks after an athlete reads the same record', '0'],
      ['It is private. Teammates and other parents never see it', '1'],
      ['Nobody plays again until the club has signed it off', '2'],
      ['The app doesn’t treat anyone. In an emergency, call 000 first', '3'],
    ], 420),
    captions: [
      'When an athlete is hurt, everyone who looks after them reads the same record.',
      'It is private. Teammates and other parents never see it.',
      'And nobody is cleared to play again until the club has signed it off.',
      'The app keeps the record. It doesn’t treat anyone. In an emergency, call triple zero first.',
    ] },
  wholeProcess([
    ['Set up', 'Physios in place, and parents say yes'],
    ['Report', 'By staff or by the family'],
    ['Confirm', 'By a physio, with a day to be back'],
    ['Recover', 'Staff know, and updates are added'],
    ['Clear', 'By a physio, or by the club'],
    ['Record', 'Who has looked, and the report'],
  ], [
    'There are six stages. The bar along the top always shows which one you are in.',
    'For every step, this guide says what happens, who does it, who can see it and what is kept. Then it shows the step in the app.',
  ]),
  ...steps(LIST),
  end(['Report it <b>the same day</b>', 'Sit out <b>any knock to the head</b>',
    'A <b>physio</b> confirms it', 'Nobody plays until they show as <b>Cleared</b>'], ''),
];
