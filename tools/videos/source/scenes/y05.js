SERIES.label = 'For the board'; SERIES.total = 2;
const SCENES = [
  title(1, 'Child safety<br>for the committee', 'What HQ protects,<br>and how it shows',
    'The child safety protections in HQ that a committee, a board or the governing body asks about.'),
  {
    name: 'Screened',
    html: hdr('Committee', 'Only screened people', role('morgan')) + body(stack(
      point('✓', 'Committee checks', 'or an exemption an admin gives, with a reason', '#4ADE80', 0) +
      point('📄', 'Reports, read only', 'only with a current check', '#2274A5', 1) +
      point('🩹', 'Injuries for a few', 'an admin chooses who', '#F28B82', 2)), 400),
    captions: [
      'Committee members need a current Working With Children Check, unless an admin exempts them with a reason. Without either, the role pauses from the club’s committee checks date.',
      'Only committee members with a current check, an application in force or a volunteer exemption read the reports, read only: Working With Children Checks, medical details checks, integrity training, attendance and award results.',
      'An admin can choose which committee members see injuries and sign off returns to play. The rest of the committee then sees no injuries at all.',
    ],
  },
  {
    name: 'Never seen',
    html: hdr('Committee', 'What nobody browses', role('morgan')) + body(stack(
      point('📊', 'Check-ins as averages', 'never who said what', '#A78BFA', 0) +
      point('✉', 'Messages stay private', 'reading one takes a request and a trail', 'var(--app-accent)', 1) +
      point('🛡', 'Concerns stay safe', 'never shown to anyone named', '#F472B6', 2)), 400),
    captions: [
      'The committee, physios and admins see check-ins only as group averages, never who checked in or what they said.',
      'Admins and the committee don’t read members’ messages. For a concern, the Child Safety Officer or Complaints Manager asks; an admin who isn’t involved approves or refuses; the person who asked reads them for 24 hours; and every message opened is logged.',
      'Concerns go to the Child Safety Officers, the Complaints Managers and admins, never to anyone a concern names, or their parents.',
    ],
  },
  {
    name: 'The trail',
    html: hdr('Committee', 'A trail for auditors', role('morgan')) + body(stack(
      point('👁', 'Record views', 'every look at a child’s records', '#2274A5', 0) +
      point('🔗', 'Who did what, and when', 'guardians, consents, checks, stand-downs', '#4ADE80', 1) +
      point('🗓', 'Kept as long as needed', 'then removed, when the club says', '#94A3B8', 2)), 400),
    captions: [
      'Every look at a child’s injuries, check-ins and other records is logged, and the child’s parents can read the list.',
      'Guardian links, consents, checks and stand-downs are each kept with who did it and when.',
      'Records aren’t kept forever. The club sets how long each kind is kept, and admins switch on **Remove old records**.',
      'Your guide lists every protection in **Child safety and safeguarding**, under **For committees, boards and admins**.',
    ],
  },
  end(['Only screened committee members read reports', 'Nobody reads messages without a request and a log', 'Every look at a child’s records is kept'], 'Who sees what, and your club’s data'),
];
