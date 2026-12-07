const SCENES = [
  title(9, 'Chat<br>groups', 'Your team’s groups,<br>kept safe for under 18s',
    'How your team’s chat groups work, and how you keep them safe.'),
  {
    name: 'Your groups',
    html: hdr('Chat groups', 'You’re put in automatically', role('casey')) + flag('If your club has turned on Chat groups', 0) + body(stack(
      point('1', 'Coaches and managers', 'of each team you coach', '#F75C03', 1) +
      point('2', 'Coaches and captains', 'of each team you coach', '#F1C40F', '1+1.5') +
      point('3', 'Coaches and physios', 'once the team has a physio', '#4ADE80', 2) +
      point('4', 'Whole team', 'athletes, staff and parents, if an admin turns it on', '#2274A5', 3)), 400),
    captions: [
      'Chat groups sit in your **Messages** Inbox beside your messages.',
      'You’re put in your team’s groups automatically: **coaches and managers**, and **coaches and captains**.',
      'And **coaches and physios**, once the team has a physio.',
      'An admin can also turn on a **Whole team** group: athletes, staff, and the parents of under 18s.',
    ],
  },
  {
    name: 'Posting',
    html: hdr('Chat groups', 'Like a messaging app', role('casey')) + body(phone(
      scr(`${back('Messages')}<div class="app-h1" style="font-size:34px">17 & Under coaches and captains</div>
        <div class="mini" style="text-align:center;margin:10px 0">Today</div>
        <div class="bubble"><div class="nm">Priya Shah</div>Can we run the warm-up on Thursday?</div>
        <div class="bubble me">Yes. 10 minutes, then centre pass drills.</div>
        <div class="bubble"><div class="nm">Mia Chen</div>I’ll bring the cones 👍</div>
        <div class="row" style="position:absolute;left:30px;right:30px;bottom:20px;gap:12px"><div class="inp" style="flex:1"><span data-type="1+0.5">See you at 6!</span></div><div class="btn" style="margin:0;padding:18px 26px">Post</div></div>`), 'Messages'), 400),
    captions: [
      'A group works like a messaging app. Your posts are on the right, everyone else’s on the left.',
      'Type in **Write a message** and tap **Post**. Everyone in the group sees it.',
      'Tap your own post to see who has read it.',
    ],
  },
  {
    name: 'Hiding a post',
    html: hdr('Chat groups', 'Hide a post', role('casey')) + body(phone(
      scr(`${back('Messages')}<div class="app-h1" style="font-size:34px">17 & Under whole team</div>
        <div class="bubble"><div class="nm">Mia Chen</div>See you all at 6</div>
        <div class="row" style="gap:0;margin:8px 0" data-hl="1:2"><div class="bubble" style="margin:0;flex:1"><div class="nm">Tom Ward</div>A post that’s not OK</div><div class="btn" style="margin:0 0 0 10px;background:#F28B82;padding:22px 26px" data-cap="1+0.3" data-tap="1+1.4">Hide</div></div>`) +
      scr(`${back('Messages')}<div class="app-h1" style="font-size:34px">17 & Under whole team</div>
        <div class="bubble"><div class="nm">Mia Chen</div>See you all at 6</div>
        <div class="bubble" style="opacity:.5"><div class="nm">Tom Ward</div>A post that’s not OK<div class="mini">Hidden by Casey</div></div>`, 'data-cap="2"'), 'Messages'), 400),
    captions: [
      'You can hide any post in your team’s groups.',
      'Swipe the post left and tap **Hide**.',
      'It disappears for everyone else. Only its author, the group’s coaches and the author’s parents still see it, greyed out.',
      'Nothing is deleted. Swipe it again and tap **Show** to put it back.',
    ],
  },
  {
    name: 'Under 18s',
    html: hdr('Child safety', 'Rules for under 18s') + body(stack(
      point('✓', 'Post only with a coach in the group', 'and only in their own team’s groups', '#4ADE80', 0) +
      point('👪', 'Parents see every post', 'in their child’s groups, as a copy', '#F1C40F', 1) +
      point('⛔', 'No direct messages', 'and no replies to club messages', '#F28B82', 2) +
      point('🛡', 'Report this message', 'raises a concern about any post', '#2274A5', 3)), 380),
    captions: [
      'Members under 18 post only in their own team’s groups, and only while one of its coaches is in the group.',
      'Their parents see every post in their groups.',
      'There are no direct messages. HQ is a club tool, not social media.',
      'Worried about a post? Open it and tap **Report this message** to raise a concern.',
    ],
  },
  end(['You’re in your team’s groups automatically', 'Swipe a post and tap <b>Hide</b>', 'Under 18s post only with a coach in the group'], 'Surveys and polls'),
];
