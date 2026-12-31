// Process guide: Working With Children Checks, from setting up to proving it (Matt, 31 December 2026). Part 1 of 2: cs01 is part 2.
// Its steps are its own, in the shape process-steps.js gives (four facts, then the app's screens).
// The app screens are taken by ../retake-safety-shots.sh. Rules behind each line: docs/specs/screening-checks.md. The law in it:
// docs/security/child-safety-legal-research-2026-10-12.md, read again on wa.gov.au on 31 December 2026.
STAGES = ['Set up', 'Who needs one', 'Check', 'Keep current', 'Act', 'Prove it'];
SERIES.label = 'Process guide'; SERIES.total = 2;
Object.assign(STEP, {
  wwcOfficer: {
    title: 'The club chooses who looks after checks',
    facts: [
      ['The club names a WWC Registration Officer and sets the day its committee needs checks from.',
        'The club names a WWC Registration Officer, and sets the day its committee needs checks from.'],
      ['An admin. The officer can be any adult member with a current check. A club can have up to five.',
        'An admin does this. The officer can be any adult member with a current check, and a club can have up to five.'],
      ['Every member can see who the officer is.',
        'Every member can see who the officer is.'],
      ['Who changed the date. It can be brought forward, never pushed back.',
        'The app keeps who changed the date. It can be brought forward, but never pushed back.'],
    ],
    app: ['Admins', () => shot('chk-officer', { y: 240, hl: [[24, 359, 342, 388, '0:1']] }) +
      shot('chk-dates', { y: 0, at: 'data-cap="1"', hl: [[24, 156, 342, 350, '1:2']] }), [
      'In **Safeguarding**, the admin opens **WWC Registration Officer** and searches for the person.',
      'Below that is the day committee checks are required from. It starts at 90 days after the club goes live.',
    ]],
  },
  wwcWho: {
    title: 'Who needs a check',
    facts: [
      ['When someone asks to join, HQ knows from their role if they need a check.',
        'When someone asks to join, HQ knows from their role whether they need a check. Athletes, parents and guests don’t need one just for being an athlete, a parent or a guest.'],
      ['Coaches, managers, physios and temporary helpers always do. Committee, admins and statisticians do, unless excused with a reason.',
        'Coaches, managers, physios and temporary helpers always do. Committee members, admins and statisticians do too, unless an admin excuses them and writes down why.'],
      ['The member and the admins see if a role is paused, and why.',
        'The member and the admins see if a role is paused, and why.'],
      ['Whether the role is on or paused. With no check, they can’t act in it.',
        'The app keeps whether each role is on or paused. Without a check, the person is still a member, but they can’t act in that role.'],
    ],
    app: ['Admins', () => shot('chk-approve', { y: 225, hl: [[24, 240, 342, 122, '0:1'], [24, 737, 342, 50, '1:2']] }), [
      'Here a coach has asked to join, and there is no current check.',
      'The admin can still approve them. The coach role stays paused until the check is sorted out.',
    ]],
  },
  wwcRule: {
    title: 'Some people don’t need a card',
    facts: [
      ['WA law lets a few people help without a card, such as a parent volunteering at their own child’s club.',
        'The law in Western Australia lets a few people help without a card. The main one is a parent who volunteers at the club their own child is in.'],
      ['An admin records which rule applies. Then the person reads a declaration and agrees to it.',
        'An admin records which rule applies. Then the person reads a declaration in the app and agrees to it.'],
      ['The volunteer and the admins, and anyone who can open the checks report.',
        'The volunteer and the admins can see it. So can anyone who can open the checks report, which comes later in this guide.'],
      ['The rule, the child it is for, and the declaration. It ends by itself when the child turns 18 or leaves.',
        'The app keeps the rule, the child it is for and the declaration. It ends by itself when the child turns 18 or leaves the club.'],
    ],
    app: ['The admin, then the volunteer', () => shot('chk-which', { y: 240, hl: [[24, 572, 342, 114, '0:2'], [24, 694, 342, 236, '2:3']] }) +
      shot('chk-declaration', { y: 60, at: 'data-cap="3"', hl: [[24, 256, 342, 272, '3:4'], [24, 551, 342, 50, '4:5']] }), [
      '**Which rule applies?** shows what can apply to this person. Here it is a parent volunteer.',
      'That never covers overnight camps. And being supervised by someone with a card isn’t enough.',
      'The others are for people visiting from outside Western Australia, and they are short. A volunteer under 18 doesn’t need a card either.',
      'The volunteer reads the declaration on their own phone.',
      'They tap **I agree**, or talk to an admin if any of it isn’t true. Until they agree, their role stays paused.',
    ]],
  },
  wwcApplied: {
    title: 'Applied, and waiting for the card',
    facts: [
      ['Someone who has applied for a check can usually start while the Screening Unit decides.',
        'Someone who has applied for a check can usually start while the Screening Unit decides.'],
      ['They show an admin the receipt. The admin records it, then confirms it every 30 days.',
        'They show an admin the receipt, and the admin records it. Every 30 days, an admin confirms it is still being assessed.'],
      ['The person and the admins. Only admins can open the receipt.',
        'The person and the admins can see it. Only admins can open the receipt.'],
      ['The application, the receipt and each time it was confirmed. After 90 days with no word, it stops counting.',
        'The app keeps the application, the receipt and each time it was confirmed. If nobody confirms it for 90 days, it stops counting.'],
    ],
    app: ['The person, then the admin', () => shot('chk-applied', { y: 80, hl: [[24, 308, 342, 232, '0:1']] }) +
      shot('chk-applied-open', { y: 640, at: 'data-cap="1"', hl: [[24, 847, 342, 206, '1:2'], [24, 1059, 342, 106, '2:3']] }), [
      'The person agrees to a declaration first. It lists what would stop them, such as a negative notice.',
      'On the member’s **Checks** tab, the admin sees the receipt and the day to confirm it by.',
      'They look it up online, then tap **Still being assessed** or **It’s ended**.',
    ]],
  },
  wwcHelper: {
    title: 'Someone helping for a short time',
    facts: [
      ['A guest coach or a clinic helper joins as a temporary helper, with a first and last day.',
        'A guest coach or someone helping at a clinic joins as a temporary helper, with a first day and a last day.'],
      ['They do each step on their phone. An admin approves them at the end.',
        'They do each step on their own phone, and an admin approves them at the end.'],
      ['The helper and the admins.',
        'The helper and the admins can see how far along it is.'],
      ['Their check has to last past their last day. Then their access ends by itself.',
        'Their check or exemption has to cover all of their dates. When the last day is over, their access ends by itself.'],
    ],
    app: ['The helper', () => shot('chk-helper', { y: 604, hl: [[36, 620, 318, 134, '0:1'], [36, 767, 318, 268, '1:2'], [36, 1047, 318, 64, '2:3']] }), [
      'The list shows what is left. First, their check or the rule that applies to them.',
      'Then they agree to follow the club’s policies.',
      'Only then can an admin approve them. One day of helping still needs all of this.',
    ]],
  },
  wwcSend: {
    title: 'Members send in their card',
    facts: [
      ['A member types in their card’s number, expiry date and name, and sends it to the club.',
        'A member types in their card’s number, its expiry date and the name on it, and sends it to the club.'],
      ['Anyone whose role needs a check. Admins send in their own too.',
        'Anyone whose role needs a check can do this. Admins send in their own card too.'],
      ['The member, the admins and the WWC Registration Officer.',
        'The member can see it, and so can the admins and the WWC Registration Officer.'],
      ['The card they sent. It doesn’t count until someone at the club has checked it.',
        'The app keeps the card they sent, but it doesn’t count until someone at the club has checked it.'],
    ],
    app: ['The member', () => shot('chk-paused', { hl: [[24, 166, 342, 279, '0:1']] }) +
      shot('chk-send', { at: 'data-cap="1"', hl: [[24, 212, 342, 276, '1:2']] }) +
      shot('chk-waiting', { at: 'data-cap="2"', hl: [[36, 380, 318, 80, '2:3']] }), [
      'The coach’s phone says the role is paused and what to do. They tap **Add your card**.',
      'They fill it in as it is printed, and tap **Send to a club admin**.',
      'Then it says the club is checking it. The role starts again once it is accepted.',
    ]],
  },
  wwcCheck: {
    title: 'The club checks the card',
    facts: [
      ['Someone at the club makes sure that the card is real, belongs to this person and still counts.',
        'Someone at the club makes sure that the card is real, belongs to this person and still counts.'],
      ['An admin or the WWC Registration Officer. Never their own card.',
        'An admin or the WWC Registration Officer does this. Nobody can check their own card.'],
      ['The member sees when it is accepted, or why it was sent back.',
        'The member sees when their card is accepted. If something is wrong, it is sent back and they see why.'],
      ['Who checked it, how and when. An expired card is refused.',
        'The app keeps who checked it, how and when. It refuses a card that has expired.'],
    ],
    app: ['Admins and the WWC Registration Officer', () => shot('chk-card', { hl: [[24, 290, 342, 176, '0:1']] }) +
      shot('chk-how', { y: 240, at: 'data-cap="1"', hl: [[24, 328, 342, 318, '1:2'], [24, 328, 342, 116, '2:3'], [24, 450, 342, 196, '3:4']] }), [
      'First, the card number and the expiry date.',
      'Then how the club checked it. HQ can’t look up a card by itself.',
      '**Checked online** is best. The Screening Unit’s website says if the card is still valid.',
      'They can also see the card itself, or have the Screening Unit’s letter.',
    ]],
  },
  wwcRegister: {
    title: 'Tell the Screening Unit',
    facts: [
      ['The club registers the card holder with the Screening Unit.',
        'The club registers the card holder with the Screening Unit. That is how the Unit knows who to contact if the card stops counting.'],
      ['An admin or the WWC Registration Officer, on the Unit’s website.',
        'An admin or the WWC Registration Officer does this on the Unit’s website, signed in as the club or its association.'],
      ['Admins, the officer, and committee members who have been cleared themselves.',
        'Admins and the officer can see who is registered. So can committee members who have been cleared to work with children themselves.'],
      ['Registered or not yet. A renewed card is registered again.',
        'The app keeps whether it is done. A renewed card has to be registered again.'],
    ],
    app: ['Admins and the WWC Registration Officer', () => shot('chk-register', { y: 230, hl: [[24, 456, 342, 28, '0:1'], [24, 503, 342, 237, '1:2']] }) +
      shot('chk-confirm', { y: 60, at: 'data-cap="2"', hl: [[24, 222, 342, 228, '2:3']] }), [
      'A link opens the Screening Unit’s online services.',
      'Back in HQ, they choose **Registered**. If they choose **Not yet**, it stays on the to-do list.',
      'They read it all back and tap **Record check**. A paused role starts again straight away.',
    ]],
  },
  wwcRemind: {
    title: 'HQ keeps watch',
    facts: [
      ['HQ gives a to-do 60 days before a card expires. Each card is also checked again every year.',
        'HQ gives a to-do 60 days before a card expires. The club also checks each card again every year, because a card can be cancelled at any time.'],
      ['The member, to renew it. The admins, to check it.',
        'The member gets one, to renew the card. The admins get one, to check it.'],
      ['Each member sees their own. Admins and the officer see everyone’s.',
        'Each member sees their own. The admins and the WWC Registration Officer see everyone’s.'],
      ['Every past check stays on record. If a card runs out, the role is paused the next day.',
        'The app keeps every past check. If a card runs out, the role is paused the next day. Nobody has to remember to do it.'],
    ],
    app: ['Admins', () => shot('chk-todos', { y: 420, hl: [[24, 662, 342, 142, '0:2'], [24, 502, 342, 158, '2:4']] }), [
      'Admins get one to-do for every check that needs something. It says how many are missing, expired, waiting to be checked or not registered yet.',
      'They tap it to see who each one is.',
      'Admins are different. Their role isn’t paused when their card runs out, so the club can still be run.',
      'But after 30 days, they stop seeing the injuries of athletes under 18.',
    ]],
  },
  wwcNotice: {
    title: 'When a notice arrives',
    facts: [
      ['The Screening Unit writes to say that someone can’t work with children. The club has to act straight away.',
        'Sometimes the Screening Unit writes to say that someone can’t work with children. The club has to act straight away.'],
      ['Only an admin records a notice, and never one about themselves.',
        'Only an admin can record a notice, and never one about themselves.'],
      ['Admins, and anyone who can open the checks report. Coaches, parents and athletes can’t.',
        'Admins can see it, and so can anyone who can open the checks report. Other coaches, parents and athletes can’t.'],
      ['The notice, the day it came and what the club did. No exemption gets around it.',
        'The app keeps the notice, the day it came and what the club did. No exemption gets around it, not even for a parent.'],
    ],
    app: ['Admins', () => shot('chk-notice', { y: 260, hl: [[24, 307, 342, 482, '0:1'], [24, 551, 342, 134, '1:2']] }) +
      shot('chk-notice-confirm', { y: 130, at: 'data-cap="2"', hl: [[24, 422, 342, 104, '2:3'], [24, 611, 342, 50, '3:4']] }) +
      shot('chk-stood', { y: 640, at: 'data-cap="4"', hl: [[24, 950, 342, 138, '4:5']] }), [
      'The admin chooses what the notice says.',
      'Since September 2026, someone who is banned in another state or territory is banned in Western Australia too.',
      'HQ says what will happen before anything is saved.',
      'One tap on **Record notice and stand down** does it all.',
      'Their roles stop, and they are taken out of the squads and teams they work with. They stay a parent or an athlete if they are one.',
    ]],
  },
  wwcTold: {
    title: 'Tell the governing body',
    facts: [
      ['After a notice, the club tells its governing body in writing.',
        'After a notice, the club tells its governing body in writing.'],
      ['An admin. It stays on their to-do list until it is done.',
        'An admin does this. It stays on their to-do list until it is done.'],
      ['Admins, and anyone who can open the checks report.',
        'Admins can see it is done, and so can anyone who can open the checks report.'],
      ['The day they were told. If the stand-down is lifted later, who lifted it and why.',
        'The app keeps the day the governing body was told. Only an admin can lift a stand-down later. The app keeps who did it and the note they wrote.'],
    ],
    app: ['Admins', () => shot('chk-told', { y: 60, hl: [[24, 393, 342, 148, '0:1']] }), [
      'The admin puts in the day they told them and taps **Governing body told**.',
    ]],
  },
  wwcReport: {
    title: 'Show that it’s all in order',
    facts: [
      ['One report shows every person who needs a check and where each one is up to.',
        'One report shows every person who needs a check and where each one is up to.'],
      ['HQ makes it. Someone should read it before each committee meeting.',
        'HQ makes it, always up to date. It helps if someone reads it before each committee meeting. It is also ready if anyone asks the club to show its records.'],
      ['Admins, the WWC Registration Officer, and committee members who have been cleared.',
        'Admins and the WWC Registration Officer can open it. So can committee members who have been cleared themselves.'],
      ['Every check, exemption, application, notice and stand-down.',
        'It holds every check, exemption, application, notice and stand-down.'],
    ],
    tablet: ['chk-report-tablet', [[190, 0, [54, 250, 752, 102]], [380, 120, [54, 400, 752, 318]], [771, 300, [54, 802, 752, 441]], [840, 380, [54, 1257, 752, 50]]], [
      'It starts with what needs action: checks that are expired, missing or still to be looked at.',
      'Below that is everyone else, with how many are current and how many are about to expire.',
      'The lists show each person, each squad and team, and every notice.',
      '**Export PDF** makes a copy for the committee.',
    ]],
  },
});
const LIST = [['wwcOfficer', 0], ['wwcWho', 1], ['wwcRule', 1], ['wwcApplied', 1], ['wwcHelper', 1], ['wwcSend', 2], ['wwcCheck', 2], ['wwcRegister', 2],
  ['wwcRemind', 3], ['wwcNotice', 4], ['wwcTold', 4], ['wwcReport', 5]];
const SCENES = [
  title(1, 'Working With Children Checks', 'How HQ helps a club<br>keep them in order',
    'Working With Children Checks, and how HQ helps a club keep them in order.'),
  { name: 'What the law asks',
    html: phead(-1, 'Before we start', 'What the law asks') + plines([
      ['In WA, most people who work with children need a check, paid or not', '0'],
      ['A card lasts three years, but it can be cancelled at any time', '1'],
      ['Letting someone work after a negative notice is a serious offence', '2'],
      ['HQ keeps the records and reminds people. People do the checking', '3'],
      ['This is general information, not legal advice', '4'],
    ], 400),
    captions: [
      'In Western Australia, most people who work with children need a Working With Children Check. That includes volunteers.',
      'A card lasts three years, but it can be cancelled at any time.',
      'If a club knows someone has a negative notice and still lets them work with children, that is a serious offence. It can mean a large fine and prison.',
      'HQ keeps the records, reminds people and pauses roles. The checking is still done by people at the club.',
      'This guide is general information, not legal advice. The Working with Children Screening Unit can answer questions about the law.',
    ] },
  wholeProcess([
    ['Set up', 'Who looks after checks, and from when'],
    ['Who needs one', 'A card, an application or an exemption'],
    ['Check', 'The card is checked and registered'],
    ['Keep current', 'Reminders, and a pause if it runs out'],
    ['Act', 'A notice stands someone down at once'],
    ['Prove it', 'One report for the committee'],
  ], [
    'There are six stages. The bar along the top always shows which one you are in.',
    'For every step, this guide says what happens and who does it. Then it says who can see it and what is kept, and shows it in the app.',
  ]),
  ...steps(LIST),
  end(['<b>No check</b>, no working with children', 'Check cards <b>online</b>, and again <b>every year</b>',
    'Register them with the <b>Screening Unit</b>', 'Act on a notice <b>the same day</b>'], 'Keeping children safe'),
];
