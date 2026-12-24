SERIES.label = 'For athletes';
const SCENES = [
  title(16, 'Being a<br>captain', 'For captains and<br>vice captains',
    'What you can do in HQ as a team captain or vice captain.'),
  {
    name: 'Message your team',
    html: hdr('Captains', 'Message your team', role('priya')) + body(phone(
      scr(`<div class="app-h1" style="font-size:40px">New message</div><div class="lbl">To</div><span class="pill on">17 & Under · Team</span>
        <div class="lbl">Message</div><div class="inp" style="min-height:160px"><span data-type="1+0.3">Team dinner after Sunday’s game. Who’s in?</span></div>
        <div class="lbl">Ask a question</div><span class="pill on" data-hl="2:3">Yes / No / Not sure</span>
        <div class="btn" data-tap="3+0.4">Send</div>`), 'Messages'), 400),
    captions: [
      'Your coach chooses the captains and vice captains. As one, you can message everyone in your team, like a coach. A club captain can message the whole club.',
      'Open **Messages**, tap **New message**, and write it.',
      'You can ask a question with set answers, and see who picked what.',
      'Tap **Send**. Under 18? Your parents get a copy of every message you send.',
    ],
  },
  {
    name: 'Polls and groups',
    html: hdr('Captains', 'Polls and your group', role('priya')) + body(stack(
      point('?', 'Send a poll', 'Team tab, Surveys, New survey: up to 5 questions', 'var(--app-accent)', 0) +
      point('👀', 'Your coaches see it too', 'and can close it', '#2274A5', 1) +
      point('💬', 'Coaches and captains group', 'to talk things through with your coaches', '#4ADE80', 2)), 380),
    captions: [
      'Send a poll, such as which night suits for a team dinner: **Team** tab, **Surveys**, **New survey**. Up to 5 questions.',
      'Your team’s coaches and managers see your poll and its results, and can close it.',
      'If your club uses chat groups, you’re in your team’s **coaches and captains** group too.',
      'You stay captain while you’re in the team, until the season is archived.',
    ],
  },
  end(['Message your whole team', 'Send a poll from <b>Surveys</b>', 'Talk with coaches in your group'], ''),
];
