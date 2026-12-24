SERIES.label = 'Keeping children safe'; SERIES.total = 1;
const SCENES = [
  title(1, 'Keeping children<br>safe as staff', 'For coaches, managers,<br>physios and volunteers',
    'What HQ asks of the adults who work with the club’s children, and the protections it keeps around them.'),
  {
    name: 'Your check',
    html: hdr('Staff', 'Your check', role('casey')) + body(stack(
      point('✓', 'A check before you start', 'coaches, managers and physios', '#4ADE80', 0) +
      point('⏸', 'Paused the day after it expires', 'back once an admin accepts the new card', 'var(--app-accent)', 1) +
      point('🔒', 'Closed, not just hidden', 'the database shuts your groups’ records', '#E5484D', 2) +
      point('1', 'A day still needs a check', 'helpers join as temporary helpers', '#2274A5', 3)), 400),
    captions: [
      'Coaches, managers and physios need a current Working With Children Check before they can use their role.',
      'Your role pauses the day after your check expires. Add the renewed card from **Today**. It counts once an admin has checked it and accepted it.',
      'While your role is paused, the database closes your groups’ rosters, calendars, attendance, plans and team goals. They aren’t only hidden on the screen.',
      'In WA, helping for a day still needs a check. Someone helping briefly joins as a temporary helper.',
    ],
  },
  {
    name: 'Messages and chat',
    html: hdr('Staff', 'Messages and chat', role('casey')) + body(stack(
      point('✉', 'No direct messages', 'parents copied on anything to their child', 'var(--app-accent)', 0) +
      point('💬', 'You lead the group', 'children post only while a coach is in it', '#2274A5', 1) +
      point('👁', 'Hide what isn’t right', 'swipe a post; the club keeps the text', '#F28B82', 2)), 400),
    captions: [
      'There are no direct messages in HQ. A message goes to a whole squad, team or role, and parents get a copy of anything sent to their child.',
      'A child posts in your squad’s or team’s chat groups only while you, or another of its coaches, are in the group. Their parents see every post.',
      'Keep it about the team. Swipe to hide a post that isn’t right. It goes from everyone but its author, the coaches and the author’s parents, and the club keeps the text.',
      'Reactions stay out of any group with a child in it, unless an admin chooses otherwise.',
    ],
  },
  {
    name: 'Records',
    html: hdr('Staff', 'Children’s records', role('casey')) + body(stack(
      point('✓', 'Parents consent first', 'before you see check-ins and injuries', '#4ADE80', 0) +
      point('👁', 'Every look is recorded', 'parents can see who opened what', '#2274A5', 1) +
      point('🛡', 'Worries go in a concern', 'Raise a concern, on every tab', '#F472B6', 3)), 400),
    captions: [
      'You see an under 18’s check-ins and injuries only once a parent has given consent.',
      'Opening a child’s injuries, check-ins, game goals, season KPIs or medical details is recorded, and their parents can see who looked and when.',
      'A training load flag is a prompt to have a chat, never a decision about the athlete.',
      'Anything that worries you about a child goes in a concern, with **Raise a concern**, not in a message or a note.',
    ],
  },
  end(['Your role pauses when your check expires', 'Children post only with a coach in the group', 'Raise worries as a concern'], ''),
];
