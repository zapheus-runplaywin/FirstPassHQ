SERIES.label = 'For parents and guardians'; SERIES.total = 13;
PEOPLE.pat = { n: 'Pat', r: 'Tom’s parent', c: '#FDE68A' };
const fam = (s, on = 'Family') => phone(s, on, undefined, 'Family');
const childRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const SCENES = [
  title(5, 'Messages', 'Your copies, group posts,<br>and answering for your child',
    'How your child’s messages reach you, and how to answer a question for them.'),
  {
    name: 'Your copies',
    html: hdr('Messages', 'A copy of everything', role('logan')) + body(fam(
      scr(`${mtop()}${mhead('Today')}
        ${mrow('Sam Rivera', 'To 17 & Under: Uniforms are in', { tag: 'Broadcast', at: 'data-hl="0+0.5:1"', under: '<div class="mini" style="font-size:19px">Copied to you as Jordan’s parent or guardian</div>' })}
        ${mrow('Priya Shah', 'To 17 & Under coaches and captains: See you all at 6', { when: '3:20 pm', at: 'data-hl="1:2"', under: '<div class="mini" style="font-size:19px">Your copy, for Jordan</div>' })}
        ${mrow('Jordan Lee', 'To 17 & Under: Warm-up on Thursday', { tag: 'Broadcast', when: '2:30 pm', at: 'data-hl="2:3"', under: '<div class="mini" style="font-size:19px">Your copy: Jordan sent it</div>' })}`, ''), 'Messages'), 400),
    captions: [
      'Every message sent to your child comes to you too, marked as your copy, once, even with two children in one team.',
      'If the club uses chat groups, you get a copy of every post in your child’s groups, their own posts included.',
      'If your child is a captain, you also get a copy of every message they send.',
    ],
  },
  {
    name: 'Answer for',
    html: hdr('Messages', 'Answering a question', role('logan') + role('jordan')) + body(fam(
      scr(`${back('Messages')}<div class="app-h1" style="font-size:34px">BBQ on Saturday?</div><div class="app-sub">Sam · 17 & Under</div>
        <div class="card">Can you help with the BBQ on Saturday?</div>
        <div class="lbl">Question</div><div class="lbl" style="font-size:22px" data-hl="0+0.6:1">Answer for Jordan</div>
        <div class="btn2" data-tap="1+0.5">Yes</div><div class="btn2">No</div><div class="btn2">Not sure</div>`) +
      scr(`${back('Messages')}<div class="app-h1" style="font-size:34px">BBQ on Saturday?</div>
        <div class="card" data-hl="2:3"><b>Question</b><div style="margin-top:6px">Jordan: Yes, answered by Logan Lee</div><div class="k">Answered Mon 7 Dec, 6:40 pm</div></div>`, 'data-cap="1+1.2"'), 'Messages'), 400),
    captions: [
      'When a message asks a question, your copy shows **Answer for** with your child’s name.',
      'Either of you can answer. Tap one answer. The first answer stands.',
      'You both see what it was, who gave it and when. The sender, coaches and managers see it. Other families never do.',
      'There’s nothing to reply to. A real question goes to the coach at training.',
    ],
  },
  {
    name: 'Whole team groups',
    html: hdr('Chat groups', 'Whole team groups') + flag('If an admin turns one on', 0) + body(stack(
      point('👁', 'Read only', 'parents read the whole team group', '#2274A5', 1) +
      point('✋', 'A child without the app', 'their parent posts for them, while a coach is in it', 'var(--app-accent)', 2)), 400),
    captions: [
      'An admin can turn on a whole squad or team group, with its athletes, staff and parents.',
      'Parents read it, but don’t post.',
      'The one exception: a parent of a child who doesn’t use the app posts for that child, named “Logan for Jordan”, while a coach is in it.',
    ],
  },
  end(['You get a copy of every message to your child', '<b>Answer for</b> your child, once', 'Whole team groups: parents read'], 'The calendar'),
];
