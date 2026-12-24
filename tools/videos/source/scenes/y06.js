SERIES.label = 'For the board'; SERIES.total = 2;
const SCENES = [
  title(2, 'Who sees what,<br>and your club’s data', 'Where it is,<br>and who can read it',
    'Who can see each kind of record in HQ, and where the club’s data is kept.'),
  {
    name: 'Who sees what',
    html: hdr('The guide', 'Who can see what', role('morgan')) + body(stack(
      point('📊', 'Check-ins', 'athlete, parents and coaches; others see averages', '#A78BFA', 1) +
      point('🎯', 'Game goals', 'athlete, parents and coaches only', '#2274A5', 2) +
      point('✉', 'Messages', 'sender and the people sent them', 'var(--app-accent)', 3) +
      point('🗳', 'Award votes', 'nobody sees who you voted for', '#4ADE80', 4)), 400),
    captions: [
      'The user guide has a table, **Who can see what**, for every kind of record in HQ. The club’s database checks it, not just the screens.',
      'Daily check-ins: the athlete, their parents and their coaches. The committee, physios and admins see only group averages.',
      'Game goals: the athlete, their parents and their coaches. Not the committee, and not admins.',
      'Messages: the sender and the people they were sent to. Not admins.',
      'Award votes: nobody can see who someone voted for, admins included.',
    ],
  },
  {
    name: 'Your club’s data',
    html: hdr('Your club’s data', 'Where it is') + body(stack(
      point('🔒', 'Its own database', 'in Sydney, encrypted, no other club in it', '#2274A5', 0) +
      point('!', 'No automatic backups yet', 'ask for a copy at any time', 'var(--app-accent)', 1) +
      point('👁', 'Who can read it', 'members by role; FirstPass only when needed', '#4ADE80', 2) +
      point('⤓', 'All of it, on request', 'within 14 days, by an encrypted link', '#A78BFA', 5)), 400),
    captions: [
      'Each club has its own database, in Sydney, encrypted on disk and on the way to and from the app. No other club’s data is in it.',
      'There are no automatic backups yet. Anything deleted can’t be brought back, so the club can ask for a full copy at any time and keep it.',
      'FirstPass, which runs the app, can read the club’s data. It opens it only to fix a fault, to make a copy the club asked for, or when the law requires it, and tells the admins when it has.',
      'There’s no advertising and no tracking.',
      'If something goes wrong, FirstPass tells the club’s admins within 72 hours of finding out what happened and whose data it affected.',
      'To get all the club’s data, an admin asks FirstPass in writing. Within 14 days, the club gets a full copy through an encrypted link.',
      'There’s no download button in the app, so no single admin can take every child’s records at once.',
    ],
  },
  end(['<b>Who can see what</b> covers every record', 'Each club’s data is kept apart, in Sydney', 'A full copy within 14 days, on request'], ''),
];
