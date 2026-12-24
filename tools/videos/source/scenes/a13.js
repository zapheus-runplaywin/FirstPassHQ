SERIES.label = 'For athletes';
const pick = (n, place, at = '') => `<div class="reg" ${at}><span>${n}</span>${place ? `<span class="pill on" style="margin:0">${place}</span>` : ''}</div>`;
const SCENES = [
  title(13, 'Club<br>awards', 'Vote for your<br>team’s best',
    'How to vote in club awards, such as your team’s Players’ player.'),
  {
    name: 'Vote',
    html: hdr('Awards', 'Cast your vote', role('jordan')) + flag('If your club runs awards in the app', 0) + body(phone(
      scr(`<div class="sec" style="margin-top:0">Needs you</div>${todo('Vote for Players’ player', '17 & Under · closes Sun 20 Dec', 'data-hl="0+0.6:1" data-tap="1"')}`) +
      scr(`${back('Today')}<div class="app-h1" style="font-size:36px">Players’ player</div><div class="app-sub">17 & Under · a 3-2-1 vote<br>Think about effort and team spirit all season</div>
        ${pick('Mia Chen', '1st · 3', 'data-cap="2+0.4"')}${pick('Priya Shah', '2nd · 2', 'data-cap="2+1.2"')}${pick('Ella Brooks', '3rd · 1', 'data-cap="2+2"')}${pick('Tom Ward', '')}
        <div class="btn" data-tap="3+0.4">Vote</div>`, 'data-cap="1+0.4"'), 'Today'), 430),
    captions: [
      'When a vote that includes you opens, it’s on your to-do list and on the **Awards** card in the **Team** tab.',
      'Tap it. It says what to think about, and when voting closes.',
      'Tap who you’re voting for. For a 3-2-1 vote, tap three people in order. Tap again to take someone off.',
      'Tap **Vote**. You can’t vote for yourself.',
    ],
  },
  {
    name: 'Secret',
    html: hdr('Awards', 'Votes are secret') + body(stack(
      point('✎', 'Change my vote', 'until voting closes', '#2274A5', 0) +
      point('🔒', 'Nobody sees your vote', 'not even admins', '#4ADE80', 1) +
      point('🏆', 'Only admins see results', '', 'var(--app-accent)', 2)), 380),
    captions: [
      'Changed your mind? Open it again, change your picks, and tap **Change my vote**, until it closes.',
      'Votes are secret. Nobody, admins included, can see who you voted for.',
      'Only admins see the results.',
    ],
  },
  end(['Votes show in your to-do list', '3-2-1: tap three people in order', 'Votes are secret'], 'Integrity training and the code of conduct'),
];
