SERIES.label = 'Keeping you safe'; SERIES.total = 1;
const SCENES = [
  title(1, 'How HQ keeps<br>you safe', 'For athletes<br>under 18',
    'What HQ does to keep you safe if you’re under 18, and how to tell the club about anything that worries you.'),
  {
    name: 'Messages',
    html: hdr('Under 18', 'Messages and chat', role('jordan')) + body(stack(
      point('🚫', 'Nobody messages you privately', 'no direct messages and no replies', '#E5484D', 0) +
      point('💬', 'A coach in the group', 'before you can post', '#2274A5', 1) +
      point('?', 'Answers to tap', 'team mates never see what you picked', 'var(--app-accent)', 2) +
      point('🌙', 'Quiet at night', 'nothing between 8 pm and 7 am', '#94A3B8', 3)), 400),
    captions: [
      'Nobody can message you privately in HQ. Messages go to whole squads, teams or roles, and your parents get a copy.',
      'In chat groups, you post only in your own squad’s or team’s groups, and only while a coach is in the group. Your parents get a copy of every post, yours too.',
      'A question on a message has answers to tap, with nothing to type. Your team mates never see what you picked.',
      'There are no notifications between 8 pm and 7 am, and a notification never shows what a message says.',
    ],
  },
  {
    name: 'Private',
    html: hdr('Under 18', 'What stays private', role('jordan')) + body(stack(
      point('🏃', 'Your training', 'you, your coaches and your parents', '#4ADE80', 0) +
      point('📋', 'Anonymous surveys', 'nothing links an answer to you', '#A78BFA', 2) +
      point('★', 'No rankings', 'team mates never see your stats', 'var(--app-accent)', 3) +
      point('📄', 'No injury photos', 'attach your physio’s letter', '#F28B82', 4)), 400),
    captions: [
      'The training you log is seen only by you, your coaches and your parents. There’s no leaderboard and no team total.',
      'If the club uses training load flags and you have a big week, your coach may check in with you. It’s not a warning, just a chance to talk.',
      'Anonymous surveys really are anonymous. Nothing in the app links an anonymous answer to you.',
      'Team mates never see your game stats, you never see theirs, and nothing ranks you against anyone.',
      'Never send a photo of your injury. Attach your physio’s or doctor’s letter instead.',
    ],
  },
  {
    name: 'Tell someone',
    html: hdr('Under 18', 'Tell someone safely', role('jordan')) + body(phone(
      scr(`<div class="app-h1" style="font-size:38px">Daily check-in</div>
        <div class="card" style="font-size:22px">How did you sleep?<div class="k">1 · 2 · 3 · 4 · 5</div></div>
        <div class="card" style="font-size:22px">How are you feeling?<div class="k">1 · 2 · 3 · 4 · 5</div></div>
        <div class="y" style="font-weight:700;font-size:23px;margin-top:24px" data-hl="0:2" data-tap="0+1.2">Something worrying you? Tell the club safely</div>
        <div class="card" style="margin-top:30px;font-size:22px" data-hl="2:3"><b>Kids Helpline</b><div class="k">Free, any time</div></div>`), 'Me'), 400),
    captions: [
      'Your check-in screen has a link, **Something worrying you? Tell the club safely**. It reaches the club’s Child Safety Officer.',
      'A line like "I’d like to talk to someone" is enough, and you can hide your name.',
      'Kids Helpline is free, any time, on 1800 55 1800.',
      'And only ever give your link code to your parent or guardian.',
    ],
  },
  end(['Nobody can message you privately', 'Your parents see what you’re sent', 'Tell the club safely from your check-in'], ''),
];
