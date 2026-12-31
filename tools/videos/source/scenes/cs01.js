// Process guide: keeping children safe, from the people in charge to following up a concern (Matt, 31 December 2026).
// Part 2 of 2: wc01 (Working With Children Checks) is part 1. Its steps are its own, in the shape process-steps.js gives.
// The app screens are taken by ../retake-safety-shots.sh. Rules behind each line: docs/specs/child-safety.md, safeguarding.md
// and messages-and-chat.md.
STAGES = ['People', 'Join', 'Family', 'Every day', 'Raise', 'Follow up'];
SERIES.label = 'Process guide'; SERIES.total = 2;
Object.assign(STEP, {
  safePosts: {
    title: 'The club names its people',
    facts: [
      ['The club names a Child Safety Officer and a Complaints Manager, and adds its governing body’s number.',
        'The club names a Child Safety Officer and a Complaints Manager, and adds its governing body’s phone number.'],
      ['An admin. Each person must be an adult with a current check, and nobody can hold both posts.',
        'An admin does this. Each person must be an adult with a current check, and nobody can hold both posts.'],
      ['Everyone in the club, even while they wait to be approved.',
        'Everyone in the club can see who they are, even someone who is still waiting to be approved.'],
      ['Who holds each post. If one is empty, the admins act in it until someone is named.',
        'The app keeps who holds each post. If one is empty, the admins act in it until someone is named.'],
    ],
    app: ['Admins set it, everyone sees it', () => shot('safe-posts', { y: 200, hl: [[24, 258, 342, 228, '0:1'], [24, 541, 342, 110, '1:2']] }) +
      shot('safe-contacts', { at: 'data-cap="2"', hl: [[24, 194, 342, 332, '2:3']] }), [
      'In **Safeguarding**, the admin chooses up to five people for each post.',
      'Below that are the governing body and the club’s policies.',
      'This is what members see: who to talk to, and the helplines.',
    ]],
  },
  safeRules: {
    title: 'Everyone knows the rules',
    facts: [
      ['Each season, members agree to the code of conduct. The club can set child safety courses too.',
        'Each season, members agree to the club’s code of conduct. The club can also ask people to do child safety courses.'],
      ['An admin switches each one on. A verified parent agrees for a child.',
        'An admin switches each one on. For a child, a verified parent agrees to the code.'],
      ['Each person sees their own on their to-do list. Admins see who is still to do it.',
        'Each person sees theirs on their to-do list. Admins see who still has to do it.'],
      ['Who agreed and when, and each course certificate.',
        'The app keeps who agreed and when, and each course certificate.'],
    ],
    app: ['Admins', () => shot('safe-conduct', { y: 60, hl: [[24, 226, 342, 252, '0:1']] }) +
      shot('safe-training', { at: 'data-cap="1"', hl: [[24, 147, 342, 594, '1:2']] }), [
      'The admin sees who still has to accept the code of conduct.',
      'And how many people have finished each course.',
    ]],
  },
  safeAge: {
    title: 'Every age is checked',
    facts: [
      ['Everyone gives their date of birth when they ask to join. Nobody under 13 can have an account.',
        'Everyone gives their date of birth when they ask to join. Nobody under 13 can have an account. Their parent can use the app for them instead.'],
      ['An admin checks an athlete’s date against PlayHQ or ID before approving them.',
        'An admin checks an athlete’s date of birth against PlayHQ or their ID before approving them.'],
      ['The athlete, their parents and the admins.',
        'The athlete can see it, and so can their parents and the admins.'],
      ['The checked date, who checked it and when. If a child said they were older, the Child Safety Officer is told.',
        'The app keeps the checked date, who checked it and when. If a child said they were older than they are, the admins and the Child Safety Officer are told straight away.'],
    ],
    app: ['The person joining, then the admin', () => shot('safe-under-13', { y: 60, hl: [[24, 462, 342, 64, '0:1']] }) +
      shot('safe-date', { y: 420, at: 'data-cap="1"', hl: [[24, 640, 342, 170, '1:2']] }), [
      'Someone under 13 is stopped here, and nothing they typed is kept.',
      'The admin checks the date before tapping **Approve**. It decides whether the rules for children apply.',
    ]],
  },
  safeLocked: {
    title: 'A parent comes first',
    facts: [
      ['A child’s app stays locked until a parent or guardian is linked to them.',
        'A child’s app stays locked until a parent or guardian is linked to them.'],
      ['The child gives their parent a code. The parent types it in when they ask to join.',
        'The child gives their parent a code from their own phone. The parent types it in when they ask to join.'],
      ['Only the child sees the code. Not even an admin can look it up.',
        'Only the child sees the code. Not even an admin can look it up.'],
      ['The code works once, for seven days. Coaches still see the child on their list at training.',
        'The code works once and lasts seven days. While they wait, coaches still see the child on their list at training.'],
    ],
    app: ['The child, then the parent', () => shot('safe-locked', { y: 150, hl: [[36, 357, 318, 104, '0:1']] }) +
      shot('safe-locked', { y: 610, at: 'data-cap="1"', hl: [[24, 752, 342, 334, '1:2']] }) +
      shot('safe-parent-code', { at: 'data-cap="2"', hl: [[24, 314, 342, 76, '2:3']] }), [
      'The child sees why the app is locked, and the code to share.',
      'They can still reach someone to talk to if they are worried.',
      'The parent types the code in here.',
    ]],
  },
  safeVerify: {
    title: 'The parent is checked too',
    facts: [
      ['Knowing the code isn’t enough. The club makes sure this person really is the parent or guardian.',
        'Knowing the code isn’t enough. The club makes sure this person really is the parent or guardian.'],
      ['An admin, who can’t check themselves or their own child’s other parent.',
        'An admin does this. They can’t check themselves, or link anyone else to their own child.'],
      ['The child and any other parents get a message when someone is linked or removed.',
        'The child and any other parents already linked get a message when a parent is linked or removed.'],
      ['How they were checked, by whom and when. Every link and every change to it.',
        'The app keeps how they were checked, by whom and when. It also keeps every link and every change to it.'],
    ],
    app: ['Admins', () => shot('safe-verify', { y: 250, hl: [[24, 432, 342, 298, '0:1'], [24, 739, 342, 134, '1:2']] }) +
      shot('safe-link', { y: 60, at: 'data-cap="2"', hl: [[24, 297, 342, 148, '2:3']] }), [
      'The admin records what they looked at, such as photo ID.',
      'Or the parent reads out the code on their own phone, in person.',
      'On the child’s page, the admin sees who entered the code. If it isn’t their parent, they tap **Not their parent**.',
    ]],
  },
  safeConsent: {
    title: 'Parents decide what is shared',
    facts: [
      ['The parent chooses what the club can see, such as injuries and health information.',
        'The parent chooses what the club’s staff can see, such as injuries and health information.'],
      ['Only a verified parent or guardian. A child or a coach can’t say yes for them.',
        'Only a verified parent or guardian can do this. The child can’t say yes for themselves, and neither can a coach.'],
      ['Each choice says who will see the information. Club admins can always see injuries.',
        'Each choice says who will see the information. Club admins can always see injuries.'],
      ['What was agreed and when. The parent can change it at any time.',
        'The app keeps what was agreed and when. The parent can change it at any time, until the child turns 18.'],
    ],
    app: ['The parent', () => shot('safe-consent', { y: 210, hl: [[24, 252, 342, 194, '0:1'], [24, 470, 342, 258, '1:2']] }), [
      'Each choice has its own switch. Nothing changes until the parent taps **Save**.',
      'A short line says who sees what. The full wording is one tap below it.',
    ]],
  },
  safeMessages: {
    title: 'No private messages to children',
    facts: [
      ['Every message to a child also goes to their parents. The child can’t write back.',
        'Every message the club sends to a child also goes to their parents. The child can’t write back, and nobody can message a child privately.'],
      ['HQ sends the copy by itself. The coach can’t switch it off.',
        'HQ sends the copy by itself. A coach can’t switch it off.'],
      ['The child, their parents, and everyone else the message was sent to.',
        'The child and their parents see it, along with everyone else it was sent to.'],
      ['Every message. A parent linked later gets the earlier ones too.',
        'The app keeps the message. A parent who is linked later gets the earlier ones too.'],
    ],
    app: ['The parent', () => shot('safe-copies', { y: 150, hl: [[24, 226, 342, 92, '0:1'], [24, 326, 342, 76, '1:2']] }) +
      shot('safe-open', { at: 'data-cap="2"', hl: [[24, 304, 342, 32, '2:3']] }), [
      'The parent’s copy says which child it is for.',
      'They are also told when something about their child changes.',
      'Under any message is **Report this message**. It goes to the people who look after concerns.',
    ]],
  },
  safeChat: {
    title: 'Group chats, with a coach there',
    facts: [
      ['If the club switches on chat groups, a child can post only in their own squad’s or team’s group.',
        'If the club switches on chat groups, a child can post only in the group for their own squad or team.'],
      ['A coach has to be in the group, with a current check. If not, the child can’t post.',
        'A coach with a current check has to be in the group. If there isn’t one, the child can’t post.'],
      ['The group, and the parents of every child in it.',
        'Everyone in the group can see it, and so can the parents of every child in it.'],
      ['Every post. When a coach hides one, the words are kept.',
        'The app keeps every post. When a coach hides one, the words are kept in case they are needed.'],
    ],
    app: ['The group, and children’s parents', () => shot('safe-chat', { y: 270, hl: [[14, 804, 362, 34, '0:1'], [14, 452, 362, 82, '1:2']] }), [
      'The line at the bottom reminds everyone that parents see every post.',
      'Here a coach has hidden one. Only the person who wrote it, their parents and the coaches still see it.',
      'Anyone can block someone in a group. The club is told every time, so it can check that everyone is all right.',
    ]],
  },
  safeViewed: {
    title: 'Parents see who has looked',
    facts: [
      ['When someone at the club opens a child’s records, HQ writes it down.',
        'When someone at the club opens a child’s records, HQ writes it down.'],
      ['HQ does this by itself.',
        'HQ does this by itself, so nobody has to remember.'],
      ['The child’s verified parents, and the admins.',
        'The child’s verified parents can see it, and so can the admins.'],
      ['Who looked, their role, what they opened and when.',
        'The app keeps who looked, their role, what they opened and when.'],
    ],
    app: ['The parent', () => shot('safe-viewed', { y: 200, hl: [[24, 250, 342, 486, '0:1']] }) +
      shot('safe-changed', { y: 190, at: 'data-cap="1"', hl: [[24, 283, 342, 178, '1:2']] }), [
      'The list is under **Family**, on the child’s card.',
      '**What’s changed** is beside it. It shows a new coach, a new team or a new parent, with anything new at the top.',
    ]],
  },
  safeWellbeing: {
    title: 'Someone notices a hard week',
    facts: [
      ['If the club uses daily check-ins, a low score raises a flag.',
        'If the club uses daily check-ins, a low score raises a flag.'],
      ['For a child, it always goes to the Child Safety Officer. The club can choose to include physios.',
        'For a child, it always goes to the Child Safety Officer. The club can choose to include the child’s physios as well.'],
      ['They see the day and the lowest score. Never the answers or the notes.',
        'They see the day and the lowest score, but never the answers or the notes.'],
      ['Each time someone opens the flags, it goes in the child’s viewing record.',
        'Each time someone opens the flags, it goes on the list of who has looked.'],
    ],
    app: ['The Child Safety Officer', () => shot('safe-wellbeing', { y: 260, hl: [[24, 467, 342, 148, '0:1'], [24, 395, 342, 50, '1:2']] }), [
      'Three low days in a week puts the athlete on the officer’s to-do list.',
      'The officer talks to the athlete or their parent. If something seems wrong, they tap **Raise a concern**.',
    ]],
  },
  safeRaise: {
    title: 'Anyone can raise a concern',
    facts: [
      ['Someone is worried about a child or about something that was said or done. They tell the club.',
        'Someone is worried about a child, or about something that was said or done. They tell the club. If a child is in danger now, call triple zero first.'],
      ['Any member, at any age. They don’t have to be sure.',
        'Any member can do this, at any age. They don’t have to be sure.'],
      ['The Child Safety Officer, the Complaints Manager and the admins. Never anyone they pick as who it’s about.',
        'The Child Safety Officer, the Complaints Manager and the admins can see it. Anyone they pick from the list as who it’s about never can.'],
      ['What they wrote and when. If they hide their name, nobody at the club is shown it.',
        'The app keeps what they wrote and when. If they hide their name, nobody at the club is shown it.'],
    ],
    app: ['The person raising it', () => shot('safe-raise', { y: 60, hl: [[24, 88, 342, 98, '0:1'], [24, 370, 342, 172, '1:2']] }) +
      shot('safe-raise-who', { y: 370, at: 'data-cap="2"', hl: [[24, 480, 342, 150, '2:3']] }) +
      shot('safe-raise-name', { y: 270, at: 'data-cap="3"', hl: [[24, 368, 342, 40, '3:4']] }), [
      '**Raise a concern** is at the top of every tab. **Call 000** is always the first thing on the page.',
      'They write what happened in their own words.',
      'They can choose who it is about, or leave it blank.',
      'They choose whether to show their name, then tap **Send to the club**.',
    ]],
  },
  safeHandle: {
    title: 'The right person acts',
    facts: [
      ['Someone reads it and decides what has to happen. Child abuse and serious crimes go to the Police.',
        'Someone reads it, makes sure everyone is safe and decides what has to happen. Child abuse and serious crimes go straight to the Police and the governing body. The club doesn’t try to sort those out itself.'],
      ['The Child Safety Officer when a child is involved. The Complaints Manager when not.',
        'The Child Safety Officer leads when a child is involved. The Complaints Manager leads when one isn’t.'],
      ['Those two and the admins. Never one that names them or their own child.',
        'Those two and the admins can see it, but never one that names them or their own child. Other parents, coaches and committee members don’t see concerns.'],
      ['Every step taken, by whom and when. The person who raised it sees where it is up to.',
        'The app keeps every step, who took it and when. The person who raised it can see where it is up to.'],
    ],
    app: ['Those who handle concerns', () => shot('safe-concern', { y: 70, hl: [[24, 88, 342, 118, '0:1'], [24, 227, 342, 283, '1:2']] }) +
      shot('safe-concern', { y: 590, at: 'data-cap="2"', hl: [[24, 612, 342, 374, '2:3'], [24, 1002, 342, 56, '3:4']] }), [
      'The page starts with what to do about abuse or a serious crime.',
      'Then what happened, in the person’s own words.',
      'The officer writes down each thing they did, such as **Referred to Police**.',
      'They close it once everything has been done.',
    ]],
  },
  safeClock: {
    title: 'No concern is forgotten',
    facts: [
      ['Every concern has a clock. If nothing is written down in time, HQ reminds people.',
        'Every concern has a clock. If nothing is written down in time, HQ reminds the person who leads it.'],
      ['First whoever leads it, then the next person on the club’s list, and last the admins.',
        'If they still don’t act, it goes to the next person on the club’s list. The admins are always last on that list.'],
      ['It never goes to anyone the concern names, or to their parents.',
        'It never goes to anyone the concern is about, or to their parents.'],
      ['Every reminder and every person it went to.',
        'The app keeps each time it was passed on, and who it went to.'],
    ],
    app: ['Those who handle concerns', () => shot('safe-clocks', { y: 150, hl: [[24, 298, 342, 364, '0:1']] }) +
      shot('safe-escalation', { y: 480, at: 'data-cap="1"', hl: [[24, 609, 342, 272, '1:2']] }) +
      shot('safe-times', { y: 240, at: 'data-cap="2"', hl: [[24, 316, 342, 188, '2:3']] }), [
      'Concerns come first on Today. **Important** comes before **Urgent**.',
      'Inside the concern is a list of who it went to and why.',
      'The club can set its own times. They start at 24 hours for a first step, and 48 hours for a concern about a child to be referred.',
    ]],
  },
  safeReport: {
    title: 'The club looks back',
    facts: [
      ['Two records show how the club is going: the under 18s report and the concerns register.',
        'Two records show how the club is going. One is the under 18s report, and the other is the concerns register.'],
      ['HQ keeps both. An admin should read the report every month.',
        'HQ keeps both up to date. It helps if an admin reads the report once a month.'],
      ['Only admins see the report. The register is for those who handle concerns.',
        'Only admins can open the report. The register is only for the people who handle concerns.'],
      ['Concerns are never removed, and nothing is removed about anyone a concern names.',
        'Concerns are never removed. Old records about a person aren’t cleared away while a concern names them.'],
    ],
    tablet: ['safe-under-18s-tablet', [[170, 0, [54, 228, 752, 212]], [420, 120, [54, 486, 752, 230]], [640, 170, [54, 879, 752, 50]]], [
      'The report starts with what needs action, such as a child with no verified parent.',
      'Then how many athletes are under 18, and how many have a parent and full consent.',
      '**Export PDF** makes a copy. It holds private details, so take care with who gets one.',
    ]],
    app: ['Those who handle concerns', () => shot('safe-register', { y: 260, hl: [[24, 480, 342, 320, '0:1'], [24, 303, 342, 50, '1:2']] }), [
      'The register lists every concern, open and closed, with a number so people can talk about it without the details.',
      'It can be saved as a PDF too.',
    ]],
  },
});
const LIST = [['safePosts', 0], ['safeRules', 0], ['safeAge', 1], ['safeLocked', 1], ['safeVerify', 2], ['safeConsent', 2], ['safeMessages', 3], ['safeChat', 3],
  ['safeViewed', 3], ['safeWellbeing', 3], ['safeRaise', 4], ['safeHandle', 5], ['safeClock', 5], ['safeReport', 5]];
const SCENES = [
  title(2, 'Keeping children safe', 'How HQ helps a club<br>look after its young members',
    'Keeping children safe, and how HQ helps a club look after its young members.'),
  { name: 'More than a check',
    html: phead(-1, 'Before we start', 'More than a check') + plines([
      ['A current Working With Children Check is only the start', '0'],
      ['In HQ, a child is anyone under 18', '1'],
      ['Behind every child is a parent or guardian the club has checked', '2'],
      ['An app can’t keep a child safe. People do, by speaking up', '3'],
      ['If a child is in danger now, call 000', '4'],
    ], 400),
    captions: [
      'The first guide was about Working With Children Checks. A check is only the start of keeping children safe.',
      'In HQ, a child is anyone under 18.',
      'Behind every child is a parent or guardian the club has checked.',
      'An app can’t keep a child safe by itself. People do that, by noticing and speaking up.',
      'If a child is in danger now, stop this video and call triple zero.',
    ] },
  wholeProcess([
    ['People', 'Who is in charge, and the rules'],
    ['Join', 'Ages are checked, and a parent comes first'],
    ['Family', 'The parent is checked, then decides'],
    ['Every day', 'Parents see what their child sees'],
    ['Raise', 'Anyone can say they are worried'],
    ['Follow up', 'The right person acts, in time'],
  ], [
    'There are six stages. The bar along the top always shows which one you are in.',
    'For every step, this guide says what happens and who does it. Then it says who can see it and what is kept, and shows it in the app.',
  ]),
  ...steps(LIST),
  end(['Know who your <b>Child Safety Officer</b> is', 'Every child has a <b>checked parent</b>',
    'Parents see <b>every message</b>', 'If you’re worried, <b>say so</b>. In danger, <b>call 000</b>'], ''),
];
