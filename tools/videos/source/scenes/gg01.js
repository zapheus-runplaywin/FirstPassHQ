// Process guide: game goals, one team's week from Sunday's team goals to the next game (Matt, 29 December
// 2026: "And can't forget game goals", then "Ok" to the script). Realistic goals from one made-up team.
// What everyone writes is also in tools/screenshots/fixtures/goal-guide.mjs: change both.
// The app screens are taken by ../retake-goal-shots.sh. Rules behind each line: docs/specs/goals-kpis-stats.md.
STAGES = ['Games', 'Goals', 'Play', 'Reflect', 'Comment', 'Next game'];
SERIES.label = 'Process guide'; SERIES.total = 1;
document.head.insertAdjacentHTML('beforeend', `<style>
.gpeople { position:absolute; left:60px; right:60px; top:1120px; display:flex; gap:20px; justify-content:center; }
.gpeople div { width:180px; text-align:center; font-size:30px; font-weight:700; line-height:1.25; }
.gpeople small { display:block; font-size:24px; font-weight:400; color:var(--muted); }
.gpeople b { display:grid; place-items:center; width:96px; height:96px; border-radius:50%; margin:0 auto 12px; font-size:40px; }
.wide .gpeople { top:610px; gap:40px; }
.score { position:absolute; left:60px; width:960px; top:470px; font-size:40px; }
.score .r { display:grid; grid-template-columns:300px repeat(5,1fr); align-items:center; height:130px; border-bottom:2px solid #334155; text-align:center; font-weight:700; color:#fff; }
.score .r > :first-child { text-align:left; }
.score .h { height:70px; color:var(--muted); font-size:28px; }
.score .t { font-size:56px; font-weight:900; }
.score .q { border-radius:16px; padding:14px 0; }
.score .win { background:var(--orange); color:var(--navy); border-radius:16px; padding:14px 0; }
.wide .score { left:360px; width:1200px; top:330px; }
.told { position:absolute; left:60px; right:60px; top:450px; display:flex; flex-direction:column; gap:26px; }
.told div { background:var(--soft); border-radius:24px; padding:30px 36px; font-size:38px; line-height:1.34; border-left:10px solid var(--orange); }
.told b { display:block; margin-bottom:6px; }
.wide .told { top:290px; display:grid; grid-template-columns:1fr 1fr; gap:22px 26px; }
.wide .told div { font-size:32px; padding:24px 32px; }
</style>`);

const bold = (t) => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
// The four facts: [on screen, said aloud], or one line that is both.
const facts4 = (list) => list.map((f) => (Array.isArray(f) ? [bold(f[0]), f[1]] : [bold(f), f]));
const ALL_MINE = 'The athlete, their coaches, and parents of under 18s';
const TEAM_ALL = 'Athletes, coaches, and parents of under 18s';

const LIST = [
  [0, 'The games go in the app', (tag, now, h) => [
    pfacts(now, tag, h, facts4([
      'The team’s games come from PlayHQ. Each one can have goals. A bye can’t.',
      'A club admin imports them, then refreshes them when PlayHQ changes a time or a court.',
      'The team sees its games in the calendar. Goals belong to a team’s games, so a squad on its own has none.',
      'The app keeps each game’s date, time, court and opponent.',
    ])),
    papp(now, `${tag} · In the app`, h, 'Only admins see this screen',
      shot('goal-lookup', { hl: [[24, 168, 342, 76, '0:1'], [24, 252, 342, 48, '0+4:1']], tap: [[195, 276, '0+4.5']] }) +
      shot('goal-import', { y: 300, at: 'data-cap="1"', hl: [[24, 544, 342, 66, '1:1+3.5'], [24, 618, 342, 48, '1+3.5:2']], tap: [[195, 642, '1+4.5']] }), [
        'The admin pastes the competition’s PlayHQ link and taps **Look up**.',
        'They match each PlayHQ team to the club’s own team, then tap **Import games for 1 team**.',
      ]),
  ]],
  [1, 'The coach sets team goals', (tag, now, h) => [
    pfacts(now, tag, h, facts4([
      'Goals open seven days before a game. Casey sets up to five for the whole team.',
      'Only the team’s coaches can set them. Any of its coaches can, not only the head coach.',
      'The team’s athletes and coaches can see them, and so can the parents of those under 18. The manager, the physio, the committee and the club’s admins can’t.',
      'The app keeps each goal and the coach who set it. Coaches can change or remove one until the game starts.',
    ])),
    papp(now, `${tag} · In the app`, h, TEAM_ALL,
      shot('goal-todo-team', { hl: [[24, 360, 342, 62, '0:1']] }) +
      shot('goal-team-first', { at: 'data-cap="1"', hl: [[24, 304, 342, 172, '1:2']], tap: [[195, 511, '1+5']] }) +
      shot('goal-team-second', { y: 110, at: 'data-cap="2"', hl: [[24, 480, 342, 172, '2:3']], tap: [[195, 687, '2+4']] }), [
        'On Sunday, Casey’s to-do list says **Set team goals for 17 & Under**.',
        'Last week’s third quarter decides the first one: “Win the third quarter.”',
        'The second is one the team can count: “Fewer than 15 turnovers.”',
      ]),
  ]],
  [1, 'The team has its say', (tag, now, h) => [
    pfacts(now, tag, h, facts4([
      'Athletes can comment on a team goal, before or after the game. It is how a coach’s goal becomes the team’s goal.',
      'The team’s athletes and coaches can comment. Parents can read the comments but can’t add one.',
      'The same people who see the team goals see the comments, with each person’s name.',
      'Comments stay under the goal. An athlete can remove their own, and a coach can remove any of them.',
    ])),
    papp(now, `${tag} · In the app`, h, TEAM_ALL,
      shot('goal-say', { hl: [[24, 368, 342, 48, '0:1']], tap: [[195, 392, '0+3.5']] }) +
      shot('goal-say-typed', { at: 'data-cap="1"', hl: [[24, 366, 342, 172, '1:2']], tap: [[195, 573, '1+4']] }), [
        'As captain, Priya starts it off. She taps **Comment** under “Win the third quarter”.',
        '“We went quiet after half time. I’ll call us in before we go back on.”',
        'A captain has no extra powers here. She just goes first.',
      ]),
  ]],
  [1, 'Each athlete sets their own', (tag, now, h) => [
    pfacts(now, tag, h, facts4([
      'Each athlete sets their own goals for the next game. A game can have up to five for each athlete, but two or three are easier to remember on court.',
      'The athlete sets them. A parent can’t set or change them.',
      'Their coaches can see them, and so can the parents of those under 18. Teammates can’t.',
      'The app keeps each goal under the athlete’s name. They can change or remove their own until the game starts.',
    ])),
    papp(now, `${tag} · In the app`, h, ALL_MINE,
      shot('goal-my-team', { hl: [[24, 342, 342, 78, '0:1']], tap: [[195, 380, '0+2.5']] }) +
      shot('goal-own-first', { y: 180, at: 'data-cap="0+3.5"', hl: [[24, 240, 342, 402, '0+3.5:1']] }) +
      shot('goal-own-first', { y: 480, at: 'data-cap="1"', hl: [[24, 754, 342, 172, '1:2']] }) +
      shot('goal-own-second', { y: 560, at: 'data-cap="2"', hl: [[24, 898, 342, 172, '2:2+3.3'], [24, 1080, 342, 48, '2+3.3:3']], tap: [[195, 1104, '2+3.8']] }), [
        'In the **Team** tab, Jordan taps **My game goals**. The team goals are at the top.',
        'Jordan’s first goal is “Be on the circle edge for every centre pass.”',
        'The second is “No more than 4 turnovers.” Then **Add goal**.',
      ]),
    papp(now, tag, 'Make it a goal you can answer', ALL_MINE,
      shot('goal-ella', { y: 480, hl: [[24, 716, 342, 136, '0:1']] , tap: [[195, 813, '1+1']] }) +
      shot('goal-ella-edit', { y: 480, at: 'data-cap="1+1.8"', hl: [[40, 754, 310, 172, '1+1.8:3']], tap: [[195, 961, '2+4']] }) +
      `<div class="screen" style="background:var(--navy);display:flex;flex-direction:column;justify-content:center;gap:30px;text-align:center" data-cap="3">${av('priya', 120).replace('class="av" style="', 'class="av" style="margin:0 auto;')}
        <div style="font-size:42px;font-weight:800;line-height:1.35;padding:0 24px">“Call our defence before every Comets centre pass.”</div><div style="font-size:30px;color:var(--muted)">Priya, centre</div></div>`, [
        'Ella’s first try is “Shoot better”. After the game, how would she know?',
        'She taps **Edit** and changes it to “Set my feet before every shot, and shoot at 80 percent.”',
        'A good goal is something you control, and something you can answer after the game.',
        'Priya’s is “Call our defence before every Comets centre pass.” There is no number, but she will know if she did it.',
      ]),
  ]],
  [1, 'A coach adds a goal', (tag, now, h) => [
    pfacts(now, tag, h, facts4([
      'Coaches can add a goal for one athlete. It counts towards that athlete’s five.',
      'Any of the athlete’s coaches can, while their Working With Children Check is current.',
      'It shows beside the athlete’s own goals, marked with the coach’s name.',
      'Only a coach can change or remove a coach’s goal, and a coach can’t change the athlete’s own.',
    ])),
    papp(now, `${tag} · In the app`, h, ALL_MINE,
      shot('goal-people', { y: 590, hl: [[24, 996, 342, 52, '0+4:1'], [24, 1100, 342, 52, '0+4:1']] }) +
      shot('goal-athlete', { at: 'data-cap="1"', hl: [[24, 208, 342, 106, '1:1+2.5']], tap: [[195, 260, '1+1.6']] }) +
      shot('goal-coach-adds', { y: 620, at: 'data-cap="1+2.5"', hl: [[24, 950, 342, 172, '1+2.5:3']], tap: [[195, 1157, '2+3.5']] }), [
        'In the **Team** tab, Casey sees how many goals each athlete has set. On Wednesday, two athletes still have none, so Casey mentions it at training.',
        'Casey taps Jordan, then the game, and types under **Add a goal for the athlete**.',
        '“When the circle is crowded, take the short pass first.”',
      ]),
  ]],
  [1, 'When the week doesn’t go to plan', (tag, now, h) => [
    papp(now, tag, h, ALL_MINE,
      shot('goal-mia-before', { y: 480, hl: [[24, 716, 342, 136, '0+5:1']], tap: [[195, 813, '1+0.8']] }) +
      shot('goal-mia', { y: 560, at: 'data-cap="1+1.6"', hl: [[40, 754, 310, 172, '1+1.6:2']], tap: [[195, 961, '1+7']] }), [
        'On Thursday, Mia rolls her ankle at training. She won’t play on Saturday, but she will be on the bench.',
        'She changes her goal to “Watch their goal attack, and tell our defenders what I see at each break.” She still has a job on Saturday.',
      ]),
    { name: `${h}: times and double weeks`,
      html: phead(now, tag, h) + `<div class="told"><div data-cap="0"><b>No start time in PlayHQ yet</b>Goals stay open until the end of game day</div>
        <div data-cap="1"><b>Two games in one week</b>Only the next one is open. The second opens about 90 minutes after the first one starts</div></div>`,
      captions: [
        'If PlayHQ has no start time yet, goals stay open until the end of game day.',
        'With two games in one week, only the next one is open. The second opens about 90 minutes after the first one starts.',
      ] },
  ]],
  [2, 'The game is played', (tag, now, h) => [
    pfacts(now, tag, h, facts4([
      'When the game starts, the goals close. No one can add, change or remove one.',
      'Nobody has to do anything in the app during the game.',
      'Everyone who could see the goals before can still see them.',
      'The goals are kept as they stood at the start. About 90 minutes later the game counts as played, and reflections open.',
    ])),
    { name: `${h}: the score`,
      html: phead(now, tag, h) + `<div class="score"><div class="r h"><span></span><span>Q1</span><span>Q2</span><span>Q3</span><span>Q4</span><span>Final</span></div>${
        [['Bayside', 10, 9, 12, 10, 41], ['Comets', 12, 11, 9, 12, 44]].map(([n, ...q], i) =>
          `<div class="r"><span>${n}</span>${q.map((v, k) => (k === 4 ? `<span class="t">${v}</span>` : k === 2 && !i ? `<span style="position:relative"><span class="q">${v}</span><span class="win" style="position:absolute;left:8px;right:8px;top:-14px" data-cap="0+3.2" data-move="none">${v}</span></span>` : `<span>${v}</span>`)).join('')}</div>`).join('')}</div>`,
      captions: ['Bayside lose, 44 to 41. But they win the third quarter by three.'] },
  ]],
  [3, 'Each athlete reflects', (tag, now, h) => [
    pfacts(now, tag, h, facts4([
      'After the game, each athlete says how each of their goals went, and why.',
      'Only the athlete can do this, for their own goals and for any a coach set them. A coach or a parent can’t do it for them.',
      'Their coaches can see it, and so can the parents of those under 18.',
      'The app keeps the answer and their words. They can update both later.',
    ])),
    papp(now, `${tag} · In the app`, h, ALL_MINE,
      shot('goal-todo-reflect', { hl: [[24, 475, 342, 60, '0:1']] }) +
      shot('goal-reflect-first', { y: 620, at: 'data-cap="1"', hl: [[24, 859, 96, 30, '1:2']], tap: [[72, 873, '1+2']] }) +
      shot('goal-reflect-second', { y: 1060, at: 'data-cap="2"', hl: [[24, 1240, 342, 246, '2:3'], [24, 1496, 342, 48, '3:4']], tap: [[195, 1520, '3+1']] }), [
        '**Reflect on Round 6 v Comets** stays in Jordan’s to-do list for a week, or until every goal has an answer.',
        'For the circle edge, Jordan picks **Achieved**.',
        'For turnovers, **Partly**. “Good until the last quarter. I got tired and forced two long passes.”',
        'Then **Save reflection**. Being honest is more useful than being perfect.',
      ]),
  ]],
  [4, 'The coach reviews the team goals', (tag, now, h) => [
    pfacts(now, tag, h, facts4([
      'Casey says how the team went on each team goal, and adds a few words.',
      'Only the team’s coaches can review them.',
      'The same people who see the team goals can read the review.',
      'The app keeps the review and the name of the coach who wrote it. A coach can change it later.',
    ])),
    papp(now, `${tag} · In the app`, h, TEAM_ALL,
      shot('goal-review-first', { y: 200, hl: [[24, 440, 342, 246, '0:1']], tap: [[195, 721, '0+7']] }) +
      shot('goal-review-second', { y: 660, at: 'data-cap="1"', hl: [[24, 912, 342, 246, '1:2'], [24, 1168, 342, 48, '2:3']], tap: [[195, 1192, '2+1']] }), [
        '“Win the third quarter” is **Achieved**. “You talked from the first whistle, and we won it by three.”',
        '“Fewer than 15 turnovers” is **Not yet**. “We had 18, mostly long passes late. Short options at training on Tuesday.”',
        'Then **Save review**. The team lost the game, but it can see what it got right.',
      ]),
  ]],
  [4, 'Coaches comment on each reflection', (tag, now, h) => [
    pfacts(now, tag, h, facts4([
      'Coaches read each athlete’s reflections and comment on them.',
      'Any of the athlete’s coaches can. The athlete reads the comment but doesn’t reply in the app. They talk about it in person.',
      'The athlete can see it, and so can the parents of those under 18.',
      'The app keeps each comment with the coach’s name. When a coach opens the goals of an athlete under 18, the app also keeps a note of it that their parents can see.',
    ])),
    papp(now, `${tag} · In the app`, h, ALL_MINE,
      shot('goal-todo-comment', { hl: [[24, 435, 342, 92, '0:0+4']] }) +
      shot('goal-look', { y: 590, at: 'data-cap="0+4"', hl: [[24, 646, 342, 260, '0+4:1']] }) +
      shot('goal-reflected', { y: 840, at: 'data-cap="1"', hl: [[24, 1312, 342, 48, '1:2']], tap: [[195, 1336, '1+3']] }) +
      shot('goal-comment', { y: 1100, at: 'data-cap="2"', hl: [[24, 1310, 342, 172, '2:3']], tap: [[195, 1517, '2+7']] }) +
      shot('goal-reflected', { y: 1390, at: 'data-cap="3"', hl: [[24, 1652, 342, 202, '3:5']] }), [
        'Casey’s to-do list says **Comment on 9 goal reflections**. In the team, those athletes are under **Needs a look**.',
        'Casey opens Jordan’s game and taps **Comment on this goal**.',
        '“You held the circle edge all day. The late passes were tired legs, so we’ll practise the short one at the end of training.”',
        'If the game was recorded in FirstPass Vantage, Casey also sees Jordan’s **Game stats**.',
        'Only the coaches see them here, not Jordan or a parent. During selections, the round’s selectors can see them too.',
      ]),
  ]],
  [4, 'Parents follow along', (tag, now, h) => [
    { name: h,
      html: phead(now, tag, h) + plines([
        ['Logan can read Jordan’s goals, reflections and coach comments, and the team goals too', '0'],
        ['Logan can’t add, change or answer anything', '1'],
        ['It gives them something better to talk about than the score', '2'],
      ], 420),
      captions: [
        'Logan is Jordan’s parent. Logan can read Jordan’s goals, reflections and coach comments, and the team goals too.',
        'Logan can’t add, change or answer anything. The goals are Jordan’s.',
        'It gives them something better to talk about on the drive home than the score.',
      ] },
    papp(now, `${tag} · In the app`, h, 'Parents of under 18s, in the Family tab',
      shot('goal-family', { hl: [[24, 88, 342, 126, '0:0+3']], tap: [[195, 114, '0+2']] }) +
      shot('goal-child', { at: 'data-cap="0+3"', hl: [[24, 170, 342, 74, '0+3:1']], tap: [[195, 207, '0+4.5']] }) +
      shot('goal-parent-games', { at: 'data-cap="1"', hl: [[24, 184, 342, 138, '1:1+2'], [24, 346, 342, 270, '1+2:2']] }), [
        'Logan opens Jordan’s card in the **Family** tab and taps **Game goals**.',
        'The next game is at the top, and the played games are below it.',
      ]),
  ]],
  [5, 'The next game', (tag, now, h) => [
    papp(now, tag, h, ALL_MINE,
      shot('goal-next-open', { hl: [[24, 78, 342, 140, '0:1']] }) +
      shot('goal-casey-said', { y: 1180, at: 'data-cap="1"', hl: [[40, 1428, 310, 92, '1:1+3']] }) +
      shot('goal-next', { at: 'data-cap="1+3"', hl: [[24, 284, 342, 172, '1+3:2']], tap: [[195, 491, '1+6']] }), [
        'Round 7 is on Saturday, and its goals are already open.',
        'Jordan reads Casey’s comment and sets one goal from it: “Short pass first in the last quarter.”',
      ]),
    { name: `${h}: keep going`,
      html: phead(now, tag, h) + plines([
        ['Each game gives the next one something to work on', '0'],
        ['Played games stay in the list until an admin archives the season', '1'],
        ['A club that removes old records chooses how long to keep goals', '1+5'],
      ], 420),
      captions: [
        'That is the whole idea. Each game gives the next one something to work on.',
        'Played games stay in the list until an admin archives the season. If the club removes old records, it chooses how long to keep goals, from one to five years.',
      ] },
  ]],
];
const SCENES = [
  title(1, 'How game goals work', 'Set them, play,<br>then talk about how they went',
    'Game goals. Set them, play, then talk about how they went.'),
  { name: 'One team, one week',
    html: phead(-1, 'Before we start', 'One team, one week') + plines([
      ['Bayside’s 17 & Under team, Round 6 v Comets, Saturday at 10 am', '0'],
      ['A head coach and four of the athletes', '1'],
      ['Last week: level at half time, then lost the third quarter by six', '2'],
      ['One way to use game goals. Your team may do it differently', '3'],
    ], 400) + `<div class="gpeople">${[['casey', 'Head coach'], ['jordan', 'Wing attack'], ['priya', 'Captain'], ['ella', 'Goal shooter'], ['mia', 'Goal keeper']].map(([k, r], i) =>
      `<div data-cap="1+${i * 1.5}"><b style="background:${PEOPLE[k].c};color:${PEOPLE[k].fg || '#0F172A'}">${PEOPLE[k].n[0]}</b>${PEOPLE[k].n}<small>${r}</small></div>`).join('')}</div>`,
    captions: [
      'This guide follows one made-up team for one week: Bayside’s 17 and Under team, and their Round 6 game against Comets on Saturday at 10 am.',
      'Casey is the head coach. Jordan plays wing attack, Priya is the captain, Ella is the goal shooter and Mia is the goal keeper.',
      'Last week they lost to Rockets. They were level at half time, then lost the third quarter by six goals.',
      'This is one way to use game goals. Your team may do it differently.',
    ] },
  wholeProcess([
    ['Games', 'They come from PlayHQ'],
    ['Goals', 'For the team, and for each athlete'],
    ['Play', 'Goals close when the game starts'],
    ['Reflect', 'Each athlete says how theirs went'],
    ['Comment', 'Coaches review and comment, and parents read'],
    ['Next game', 'What you learned becomes the next goal'],
  ], [
    'There are six stages: the games go in, goals are set, the game is played, athletes reflect, coaches comment, and the next game begins.',
    'The bar along the top always shows which one you are in. For every step, this guide says what happens, who does it, who can see it and what is kept.',
  ]),
  ...LIST.flatMap(([now, heading, make], i) => make(`${STAGES[now]} · Step ${i + 1} of ${LIST.length}`, now, heading)),
  { name: 'Who can see what',
    html: phead(-1, 'Good to know', 'Who can see what') + `<div class="told">${[
      ['Team goals', 'The team’s athletes and coaches, and the parents of those under 18'],
      ['Personal goals', 'The athlete, their coaches, and their parents if they are under 18'],
      ['Game stats', 'The coaches, and the selectors during a selection round'],
      ['Managers, physios, the committee and admins', 'None of these, unless they are also one of the team’s coaches or an athlete’s parent'],
    ].map(([a, b], i) => `<div data-cap="${i}"><b>${a}</b>${b}</div>`).join('')}</div>`,
    captions: [
      'Team goals: the team’s athletes and coaches, and the parents of those under 18.',
      'Personal goals: the athlete, their coaches, and their parents if they are under 18.',
      'Game stats: the coaches, and the selectors during a selection round.',
      'Managers, physios, the committee and admins see none of these, unless they are also one of the team’s coaches or an athlete’s parent.',
    ] },
  { name: 'Recap',
    tail: 2.5,
    html: hdr('Recap', 'In short') + plines([
      ['Set two or three goals you can answer', '0'],
      ['Reflect while you still remember the game', '0+3'],
      ['Use what your coach says to set the next one', '0+6'],
    ], 420) + `<img src="assets/firstpass-hq-dark.svg" data-cap="1" data-move="none" style="position:absolute;width:480px;left:${WIDE ? 720 : 300}px;top:${WIDE ? 660 : 1150}px">`,
    captions: [
      'Set two or three goals you can answer. Reflect while you still remember the game. Then use what your coach says to set the next one.',
      'Thanks for watching.',
    ] },
];
