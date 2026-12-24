SERIES.label = 'For managers'; SERIES.total = 10;
const mtiles = () => `<div class="row" style="gap:12px;align-items:stretch"><div class="card tile"><b>Attendance</b><div class="k">Take attendance and see past sessions</div></div><div class="card tile"><b>Injuries</b><div class="k">Log an injury at training or a game</div></div></div>`;
const SCENES = [
  title(6, 'Surveys<br>and polls', 'Ask your team,<br>and read the results',
    'How to send your team a survey, or a quick one-question poll.'),
  {
    name: 'New survey',
    html: hdr('Surveys', 'Make a survey or poll', role('sam')) + body(phone(
      scr(`<div class="row"><div class="app-h1">Team</div></div>${mtiles()}<div class="card row" style="margin-top:16px" data-hl="0+0.5:1" data-tap="1"><span><b>Surveys</b><div class="k" style="font-size:22px">Send a survey and see results</div></span><span>›</span></div>`) +
      scr(`<div class="app-h1" style="font-size:40px">New survey</div>
        <div class="lbl">Title</div><div class="inp"><span data-type="1+0.8">Team dinner: which night?</span></div>
        <div class="lbl">Answers</div><span class="pill">Anonymous</span><span class="pill on" data-hl="2:3">Named</span><span class="pill">Name optional</span>
        <div class="lbl">Send to</div><span class="pill on">17 & Under · Team</span>
        <div class="lbl">Question</div><div class="inp">Which night suits you for the team dinner?</div><span class="pill on" data-hl="3:4">One choice</span><span class="pill">Several choices</span><span class="pill">Rating</span><span class="pill">Written answer</span>`, 'data-cap="1+0.4"'), 'Team'), 400),
    captions: [
      'In the **Team** tab, tap **Surveys**, then **New survey**.',
      'Give it a title. **Send to** offers only your own teams.',
      'Choose how answers are kept: **Anonymous**, **Named** or **Name optional**.',
      'A **Named** survey with one **One choice** question makes a quick poll, and shows who hasn’t answered yet.',
    ],
  },
  {
    name: 'Who else sees it',
    html: hdr('Surveys', 'Who else sees it?', role('sam')) + body(stack(
      point('1', 'Just me', 'a quick poll: up to 5 questions, no written answers', '#4ADE80', 0) +
      point('2', 'Admins', 'needed for anything longer, or with a written answer', 'var(--app-accent)', 1) +
      point('3', 'Admins and committee', 'for a survey the committee should read', '#2274A5', 2)), 400),
    captions: [
      '**Just me** keeps a quick poll in the team: up to 5 questions with choices or ratings, and no written answers.',
      'Anything longer, or with a written answer, goes to **Admins** too, so the club knows what members are asked.',
      '**Admins and committee** shares it with the committee as well. You can’t change this once it’s sent.',
    ],
  },
  {
    name: 'Answering and results',
    html: hdr('Surveys', 'Answers and results', role('sam')) + body(phone(
      scr(`<div class="lbl">Answering</div><span class="pill on">Optional</span><span class="pill" data-hl="0:1">Everyone must answer</span>
        <div class="lbl">Share results with the squad or team</div><span class="pill">No</span><span class="pill on" data-hl="1:2">Yes, the totals</span>
        <div class="btn" data-tap="2">Send survey</div>`) +
      scr(`${back('Surveys')}<div class="app-h1" style="font-size:36px">Team dinner: which night?</div><div class="app-sub">9 of 12 answered</div>
        <div class="card"><div class="row"><b>Friday</b><span>7</span></div><div class="bar"><i style="width:78%"></i></div></div>
        <div class="card"><div class="row"><b>Saturday</b><span>2</span></div><div class="bar"><i style="width:22%"></i></div></div>
        <div class="card" data-hl="3:4"><b>Not answered yet</b><div class="k">Tom Ward · Priya Shah · Ella Brooks</div></div>
        <div class="btn2" data-hl="4:5">Download PDF summary</div><div class="btn2">Download spreadsheet</div>`, 'data-cap="2+0.8"'), 'Team'), 400),
    captions: [
      'Under **Answering**, choose **Optional** or **Everyone must answer**.',
      'Choose **Yes, the totals** to let the team see how many picked each choice. Never names or who answered.',
      'Tap **Send survey**.',
      'Open it from **My groups** to see the results, and who hasn’t answered so you can remind them.',
      'Download the results as a PDF summary or a spreadsheet. Files with names leave the app, so keep them safe.',
    ],
  },
  end(['<b>Surveys</b> in the Team tab, then <b>New survey</b>', 'One named question makes a quick poll', 'Anything longer is seen by admins too'], 'Logging an injury'),
];
