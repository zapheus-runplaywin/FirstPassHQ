SERIES.label = 'Keeping your child safe'; SERIES.total = 2;
const SCENES = [
  title(1, 'How HQ keeps<br>your child safe', 'The protections<br>built into the app',
    'What HQ does to protect your child, from joining to messages to their records.'),
  {
    name: 'Joining',
    html: hdr('For parents', 'Joining and linking', role('logan')) + body(stack(
      point('13', 'Nobody under 13 signs in', 'a younger child is added for a parent', '#2274A5', 0) +
      point('✓', 'You’re verified first', 'before you’re linked to your child', '#4ADE80', 2) +
      point('🔒', 'Locked until you’re linked', 'and locked again if the last parent goes', '#F472B6', 3) +
      point('18', 'Your access ends at 18', 'on your child’s 18th birthday', 'var(--app-accent)', 4)), 400),
    captions: [
      'Nobody under 13 signs in to HQ. Apple’s sign-in isn’t open to under 13s, so the app stores are told HQ is for 13 and over.',
      'A younger child can still be in the club. You ask an admin to add them as a child who won’t use the app, and you look after things for them.',
      'Before you’re linked to your child, an admin checks who you are: against the club’s registration, by sighting ID, or with a code on your phone.',
      'Your child’s app stays locked until a verified parent or guardian is linked. If the last one goes, it locks again, and the admins are told.',
      'You’re told when another guardian is added or removed. Your access ends on your child’s 18th birthday.',
    ],
  },
  {
    name: 'Messages',
    html: hdr('For parents', 'Messages and chat', role('logan')) + body(stack(
      point('🚫', 'No private messages', 'no direct messages, replies, feeds or likes', '#E5484D', 0) +
      point('✉', 'You get a copy', 'of every message and group post', 'var(--app-accent)', 1) +
      point('💬', 'A coach in the group', 'before a child can post', '#2274A5', 2) +
      point('🌙', 'Quiet at night', 'nothing between 8 pm and 7 am', '#94A3B8', 3)), 400),
    captions: [
      'Nobody can message your child privately. There are no direct messages, replies, feeds, likes or profile pictures for under 18s.',
      'You get a copy of every message sent to your child, and if the club uses chat groups, of every post in your child’s groups, theirs too.',
      'Your child posts only in their own squad’s or team’s groups, and only while a coach is in the group.',
      'Notifications never show what a message says, and none are sent between 8 pm and 7 am, club time.',
    ],
  },
  {
    name: 'Records',
    html: hdr('For parents', 'Your child’s records', role('logan')) + body(stack(
      point('✓', 'Nothing without consent', 'check-ins and injuries wait for you', '#4ADE80', 0) +
      point('👁', 'Every look is recorded', 'Who has viewed shows you', '#2274A5', 1) +
      point('★', 'No rankings', 'their game stats aren’t shown to other families', 'var(--app-accent)', 2)), 400),
    captions: [
      'Your child’s check-ins and injuries are seen by their coaches, physios and screened committee members only after you give consent in the app.',
      'Every time a coach, physio, committee member, admin or safeguarding contact opens your child’s records, it’s recorded. **Who has viewed** shows you who, and when.',
      'Your child’s own game stats aren’t shown to other families or team mates, and nothing ranks your child against anyone.',
      'Every protection is listed in your guide, in **Child safety and safeguarding**.',
    ],
  },
  end(['Nobody under 13 signs in', 'You get a copy of every message to your child', 'You see who opened your child’s records'], 'Injury photos and documents'),
];
