const cap3 = (n, v, at = '') => `<div class="reg" ${at}><span>${n}</span><span class="pm">${['Captain', 'Vice captain', 'Neither'].map((x) => `<span class="${x === v ? 'on' : ''}">${x}</span>`).join('')}</span></div>`;
const SCENES = [
  title(11, 'Choosing<br>captains', 'Captains and vice captains<br>for your team',
    'How to choose your team’s captains and vice captains, and what they can do.'),
  {
    name: 'Choose captains',
    html: hdr('Captains', 'Choose captains', role('casey')) + body(phone(
      scr(`<div class="sec" style="margin-top:4px">My squads and teams</div><span class="pill on">17 & Under · Team</span><div class="mini" style="margin-bottom:12px">Team · Head Coach</div>
        ${crow('<b>Team goals</b>')}${crow('Medical and emergency details')}${crow('<b>Choose captains</b><div class="k" style="font-size:21px">No captains yet</div>', 'data-hl="0+0.5:1" data-tap="1"')}`) +
      scr(`${back('Team')}<div class="app-h1" style="font-size:40px">Choose captains</div><div class="app-sub">17 & Under</div>
        ${cap3('Priya Shah', 'Captain', 'data-hl="2:2+2"')}${cap3('Mia Chen', 'Vice captain', 'data-hl="2+2:3"')}${cap3('Ella Brooks', 'Neither')}${cap3('Jordan Lee', 'Neither')}${cap3('Tom Ward', 'Neither')}
        <div class="btn" data-tap="4+0.4">Save captains</div>`, 'data-cap="1+0.5"'), 'Team'), 400),
    captions: [
      'Captains are chosen for each team, not for a squad. Admins can choose them too.',
      'In the **Team** tab, choose your team, then tap **Choose captains**.',
      'For each athlete choose **Captain**, **Vice captain** or **Neither**.',
      'Any number of each: co-captains, or one captain and four vice captains. It’s up to you.',
      'Tap **Save captains**.',
    ],
  },
  {
    name: 'What captains can do',
    html: hdr('Captains', 'What captains can do', role('priya')) + body(stack(
      point('✉', 'Message the whole team', 'like a coach', 'var(--app-accent)', 0) +
      point('?', 'Ask a question or send a poll', 'and see who picked what', '#2274A5', 1) +
      point('👪', 'Under 18 captain?', 'their messages are copied to their parents', '#4ADE80', 2) +
      point('↺', 'Captaincy ends', 'when they leave the team or the season is archived', '#CBD5E1', 3)), 400),
    captions: [
      'Captains and vice captains can message everyone in the team, like you.',
      'They can ask a question or send a quick poll. You see their polls and results, and can close one.',
      'Messages from a captain under 18 are copied to their parents.',
      'A captain stops being captain if they leave the team, or the season is archived.',
    ],
  },
  end(['<b>Choose captains</b> under your team', 'Any number of captains and vice captains', 'Captains message the team, parents copied for under 18s'], 'Game goals'),
];
