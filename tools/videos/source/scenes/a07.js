SERIES.label = 'For athletes';
const SCENES = [
  title(7, 'Messages and<br>chat groups', 'Hear from your coaches,<br>talk with your team',
    'How to read messages, answer a question, and use your team’s chat groups.'),
  {
    name: 'Messages',
    html: hdr('Messages', 'Your inbox', role('jordan')) + body(phone(
      scr(`${mtop()}${mchips(['Groups', 'Messages'], '', '<span class="mchip" style="background:none;color:var(--app-accent);font-weight:700;padding-left:0">2 unread</span>')}${mhead('Today', true)}
        ${mrow('Casey Reid', 'To 17 & Under: Training moves to Court 2 on Thursday', { tag: 'Broadcast', dot: 1, at: 'data-hl="0+0.8:1"' })}
        ${mrow('Casey Reid', 'To 17 & Under: Extra session on Saturday?', { tag: 'Broadcast', dot: 1, when: '3:20 pm', at: 'data-hl="1:2" data-tap="2"', under: '<div style="font-weight:700;margin-top:4px">ⓘ Question: tap to answer</div>' })}
        ${mrow('17 & Under whole team', 'Mia: See you all at 6', { icon: '👥', when: '2:30 pm' })}`) +
      scr(`${back('Messages')}<div class="app-h1" style="font-size:36px">Extra session on Saturday?</div><div class="app-sub">Casey Reid · To 17 & Under</div>
        <div class="card">Who can make an extra session on Saturday at 9?</div>
        <div class="btn2" data-tap="2+1.6">Yes</div><div class="btn2">No</div><div class="btn2">Not sure</div>`, 'data-cap="2+0.4"'), 'Messages'), 400),
    captions: [
      'Messages from your coaches and the club arrive in **Messages**. They’re broadcasts: they go one way, so there’s nothing to reply to.',
      'Some ask a question. The inbox says **Question: tap to answer**.',
      'Open it and tap one answer. You answer once, and there’s nothing to type.',
      'The sender and your coaches see what you picked. Other members never do.',
    ],
  },
  {
    name: 'Chat groups',
    html: hdr('Chat groups', 'Talk with your team', role('jordan')) + flag('If your club has turned on Chat groups', 0) + body(phone(
      scr(`${gtop('17 & Under whole team', 'Mute it, archive it, or report a post', 'data-hl="4:5"')}
        ${gpost('Casey Reid', 'Great win on Sunday, everyone!', '5:30 pm')}
        ${gpost('Mia Chen', 'See you all at 6', '5:38 pm')}
        ${gmine('I’ll bring the bibs 👍', '')}
        ${gbox('<span data-type="1+0.5">Thanks Casey!</span>', 'data-hl="1:3"')}`), 'Messages'), 430),
    captions: [
      'Your team’s chat groups are in your inbox too, beside your messages.',
      'Type in **Write a message** and tap the arrow to post. Everyone in the group sees it.',
      'If your club has turned on **Files and photos**, tap the plus to add a photo or a file. In a group with under 18s, the club decides who may send them.',
      'Under 18? You can post only while one of your coaches is in the group, and your parents see every post.',
      'Tap the group’s name at the top to mute or archive the group, or to raise a concern.',
    ],
  },
  {
    name: 'Staying safe',
    html: hdr('Chat groups', 'Staying safe') + body(stack(
      point('🚫', 'Block someone', 'their posts disappear for you', '#F28B82', 0) +
      point('🛡', 'Report this message', 'raises a concern about a post', '#2274A5', 1) +
      point('👁', 'Coaches can hide a post', 'that isn’t OK', 'var(--app-accent)', 2)), 380),
    captions: [
      'Don’t want to see someone’s posts? Open one and tap **Block**. Admins and the Child Safety Officer are told, so someone can check you’re OK.',
      'Worried about a post? Open it and tap **Report this message**.',
      'Your coaches can hide any post that isn’t OK. There are no direct messages in HQ.',
    ],
  },
  end(['Messages go one way: nothing to reply to', 'Tap to answer a question, once', 'Post in your team’s chat groups'], 'Surveys and polls'),
];
