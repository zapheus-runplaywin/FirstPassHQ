SERIES.label = 'For Child Safety Officers'; SERIES.total = 10;
const SCENES = [
  title(10, 'The child safety<br>protections in HQ', 'What you can tell<br>parents and the board',
    'The protections HQ gives every child, so you can explain them to parents, the committee and the governing body.'),
  {
    name: 'Joining',
    html: hdr('Protections', 'Joining and linking') + body(stack(
      point('13', 'Nobody under 13 signs in', 'younger children are added by a parent', '#2274A5', 0) +
      point('🔒', 'Locked until a parent links', 'an admin verifies each parent first', '#F472B6', 1) +
      point('18', 'Parents’ access ends at 18', 'the child then needs no parent linked', '#4ADE80', 2)), 400),
    captions: [
      'Nobody under 13 signs in to HQ. A younger child can be added for a verified parent, and never signs in.',
      'A child’s app stays locked until an admin verifies a parent or guardian and links them.',
      'At 18, parents’ access ends.',
    ],
  },
  {
    name: 'Messages',
    html: hdr('Protections', 'Messages and chat') + body(stack(
      point('✉', 'Parents are copied', 'on every message to their child', 'var(--app-accent)', 0) +
      point('🚫', 'No private messages', 'no direct messages, feeds, likes or profile pictures', '#E5484D', 1) +
      point('💬', 'Chat with a coach in it', 'children post only in their own squad or team', '#2274A5', 2) +
      point('🌙', 'Quiet at night', 'no notifications between 8 pm and 7 am', '#94A3B8', 3)), 400),
    captions: [
      'Parents get a copy of every message to their child, and every post in a chat group with their child in it.',
      'Nobody can message a child privately. There are no direct messages, replies, feeds, likes or profile pictures for under 18s.',
      'A child posts in a chat group only in their own squad or team, and only while a coach is in it.',
      'And children get no notifications at night.',
    ],
  },
  {
    name: 'Adults and records',
    html: hdr('Protections', 'Adults and records') + body(stack(
      point('✓', 'Checks for adults', 'roles pause the day after a check expires', '#4ADE80', 0) +
      point('👁', 'Every look is recorded', 'parents see who opened their child’s records', '#2274A5', 1) +
      point('🛡', 'Concerns stay safe', 'never shown to anyone named, or their parents', '#F472B6', 2)), 400),
    captions: [
      'Coaches, managers and physios need a current Working With Children Check, and so do committee members. A coach’s role pauses the day after their check expires.',
      'When anyone opens a child’s injuries or medical details, it’s recorded. Parents can see who looked.',
      'And concerns are never shown to anyone they name, or to their parents.',
      'The full list is in section 12 of the user guide, **Child safety and safeguarding**. It’s written for parents, committees and the governing body.',
    ],
  },
  end(['Children are locked until a parent links', 'Parents are copied, nobody messages privately', 'Every look at a child’s records is kept'], ''),
];
