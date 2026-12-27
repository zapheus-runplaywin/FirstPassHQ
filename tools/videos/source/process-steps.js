// The steps of the selections process guides (pg01, pg02), written once so both guides say the same thing.
// Each step is [heading, four facts [on screen, spoken], its app scenes]; guide() numbers them and draws the map.
// The app screens are taken by ../retake-process-shots.sh. Rules behind each line: docs/specs/selections.md.
const STEP = {
  registerEoi: {
    title: 'Athletes register',
    facts: [
      ['Athletes register for selection in PlayHQ. The club adds everyone who registered to one squad in the app.',
        'Athletes register for selection in PlayHQ. The club then adds everyone who registered to one squad in the app.'],
      ['Athletes, or their parents, register. A club admin sets up the squad.',
        'Athletes, or their parents, do the registering. A club admin sets up the squad.'],
      ['Admins see registrations. The squad’s coaches see who is in it.',
        'Admins see the registrations. The squad’s coaches see who is in it.'],
      ['PlayHQ keeps the registration. The app keeps who is in the squad.',
        'PlayHQ keeps the registration, and the app keeps who is in the squad.'],
    ],
  },
  registerTrials: {
    title: 'Athletes register for trials',
    facts: [
      ['Athletes register for the club’s trials in PlayHQ, as most clubs do now.', 'Athletes register for the club’s trials in PlayHQ, as most clubs do now.'],
      ['Athletes, or their parents.', 'Athletes do this, or their parents do it for them.'],
      ['The club’s PlayHQ administrators.', 'The people who run PlayHQ for the club can see who registered.'],
      ['PlayHQ keeps the registration. Nothing is in the app yet.', 'PlayHQ keeps the registration. Nothing is in the app yet.'],
    ],
  },
  trialsOutside: {
    title: 'Trials are held',
    facts: [
      ['The club runs its trials the way it always has. Trials are phase 1.', 'The club runs its trials the way it always has. The trials are phase 1.'],
      ['The coaches and selectors at the trials.', 'The coaches and selectors at the trials do the watching.'],
      ['Whoever the club gives its trial notes to. The app has no part in this.', 'Whoever the club gives its trial notes to can see them. The app has no part in this stage.'],
      ['The club’s own notes. Decide where they are kept before the first trial.', 'What is kept is the club’s own notes, so decide where those go before the first trial.'],
    ],
  },
  squadAdded: {
    title: 'The squad goes in the app',
    facts: [
      ['The squad is chosen from the trials, and those athletes are added to it in the app.', 'The squad is chosen from the trials. Those athletes are then added to a squad in the app.'],
      ['The selectors choose. An admin adds each athlete, checking their registration first.', 'The selectors choose. An admin adds each athlete, and checks their registration first.'],
      ['Each athlete, their parents if they are under 18, and the squad’s coaches.', 'Each athlete can see the squad they are in. So can their parents if they are under 18, and the squad’s coaches.'],
      ['Who is in the squad. From here on, the app keeps the record.', 'The app keeps who is in the squad. From here on, it keeps the selection record too.'],
    ],
  },
  open: {
    title: 'An admin opens a round',
    facts: [
      ['A round is one set of days when selectors watch. It has dates, criteria, selectors and an auditor before it starts.',
        'A round is one set of days when the selectors watch. Its dates, criteria, selectors and auditor are all settled before it starts.'],
      ['A club admin. Selectors can include someone from outside the club.', 'A club admin opens it. The selectors can include someone independent, from outside the club.'],
      ['Admins see how a round is run. They don’t read what is written unless they are a selector.',
        'Admins see how the round is run. They never read what is written about an athlete unless they are one of its selectors.'],
      ['Who opened it, and every change to its dates, criteria, selectors and auditor.',
        'The app keeps who opened it, and every later change to its dates, criteria, selectors and auditor.'],
    ],
    app: ['Admins',
      () => shot('sel-open-dates', { hl: [[24, 178, 342, 178, '0:1']] }) +
        shot('sel-open-dates', { y: 400, at: 'data-cap="1"', hl: [[24, 552, 342, 500, '1:2']] }) +
        shot('sel-open-check', { y: 70, at: 'data-cap="2"', hl: [[24, 178, 342, 448, '2:3']] }), [
        'The admin chooses the first and last day.',
        'The app suggests the usual dates, and says which ones athletes and parents will see.',
        'Everything is read back before the round opens.',
      ]],
  },
  criteria: {
    title: 'Athletes read the criteria',
    facts: [
      ['Athletes read the criteria and the dates, before they are watched.', 'Before anyone is watched, athletes can read the criteria and the dates.'],
      ['The app shows them as soon as the round is open.', 'The app shows them as soon as the round is open. Nobody has to send anything.'],
      ['Every athlete in the round, and the verified parents of those under 18.', 'Every athlete in the round sees them, and so do the verified parents of those under 18.'],
      ['The round keeps its own copy of the criteria, so they can’t change under an athlete.', 'The round keeps its own copy of the criteria, so a later change to the club’s list never changes what these athletes are assessed against.'],
    ],
    app: ['Athletes, and parents of under 18s',
      () => shot('sel-athlete', { hl: [[24, 88, 342, 140, '0:1'], [24, 286, 342, 200, '1:2']] }), [
        'This is what an athlete sees. It says how selection works, and that there is no score or ranking.',
        'They can open the dates, and what the selectors look for.',
      ]],
  },
  observe: {
    title: 'Selectors write what they see',
    facts: [
      ['Selectors watch each athlete and write what they saw, against the criteria.', 'Selectors watch each athlete and write down what they saw, against the criteria.'],
      ['Every selector, on their own. A selector who is an athlete’s parent never assesses them.', 'Every selector does this on their own. A selector who is an athlete’s parent never assesses them.'],
      ['Only this round’s selectors and its auditor. Not other coaches, admins, athletes or parents.', 'Only this round’s selectors and its auditor can see it. Other coaches, admins, athletes and parents can’t.'],
      ['Who wrote it, where and when. After the next day it can’t be changed, only corrected beside it.', 'The app keeps who wrote it, where, and when. After the next day it can’t be changed. A correction goes beside it.'],
    ],
    app: ['This round’s selectors and its auditor',
      () => shot('sel-observe', { hl: [[24, 184, 342, 144, '0:1'], [24, 464, 342, 80, '1:2']] }) +
        shot('sel-observe', { y: 440, at: 'data-cap="2"', hl: [[24, 780, 342, 260, '2:3']] }), [
        'The selector writes what they saw first, in a sentence or two.',
        'Then where they saw it: training, a game, a trial, or on video.',
        'Then which of the criteria it shows. One is enough.',
      ]],
  },
  sign: {
    title: 'Selectors sign a summary',
    facts: [
      ['At the end of the round, each selector sums up each athlete and recommends a place.', 'At the end of the round, each selector sums up each athlete, and recommends a place.'],
      ['Every selector, separately. Three selectors means three summaries.', 'Every selector does this separately. Three selectors means three summaries, and they are never blended into one.'],
      ['Nobody else until it is signed. Then the selectors who have signed theirs, and the auditor.', 'Nobody else sees it until it is signed. After that, only selectors who have signed their own can read it, and the auditor.'],
      ['Each summary under its selector’s own name, and the day it was signed.', 'The app keeps each one under its selector’s own name, with the day it was signed. The auditor can read them side by side.'],
    ],
    app: ['The selector, until they sign',
      () => shot('sel-recommend', { hl: [[24, 394, 342, 230, '0:1']] }) + shot('sel-sign', { at: 'data-cap="1"', hl: [[24, 310, 342, 232, '1:2'], [204, 636, 168, 50, '2:3']] }), [
        'The selector chooses what they would do for this athlete.',
        'Then checks what they wrote.',
        'And signs it. Nobody can sign for them.',
      ]],
  },
  share: {
    title: 'Athletes hear how they went',
    facts: [
      ['Each athlete hears one clear message: what went well, and what to work on.', 'Each athlete hears one clear message. What went well, and what to work on.'],
      ['The head coach writes it, using what every selector signed.', 'The head coach writes it, using what every selector signed. If an athlete is the head coach’s own child, the club asks someone else to talk to them.'],
      ['The athlete, and the verified parents of those under 18 at the same time.', 'The athlete reads it, and if they are under 18 their verified parents read it at the same time. They never see who said what.'],
      ['When it was shared, by whom, and when it was first read.', 'The app keeps when it was shared, who shared it, and when it was first read.'],
    ],
    app: ['The athlete, and parents of under 18s',
      () => shot('sel-feedback', { hl: [[24, 228, 342, 340, '0:1'], [24, 742, 342, 100, '1:2']] }) + shot('sel-feedback-read', { at: 'data-cap="2"', hl: [[24, 88, 342, 300, '2:3']] }), [
        'The head coach writes two things: what went well, and what to work on.',
        'What the other selectors signed is there to help. The athlete never sees another selector’s words.',
        'This is what the athlete reads. Questions go to the coach, in person.',
      ]],
  },
  fitness: {
    title: 'Fitness testing',
    facts: [
      ['The first and third rounds of phase 2 are fitness testing.', 'The first and third rounds of phase 2 are fitness testing.'],
      ['Coaches run the tests and check each result.', 'Coaches run the tests, and check each result.'],
      ['The athlete sees their own results. The round’s selectors see results from the days of the round.', 'Each athlete sees their own results. The round’s selectors see the results from the days of the round.'],
      ['Each checked result and its date. For under 18s, selectors never see what they lift. Body weight is never shown.', 'The app keeps each checked result and its date. Selectors never see what an under 18 lifts, and never see anyone’s body weight.'],
    ],
    app: ['The athlete and this round’s selectors',
      () => shot('sel-tests', { y: 220, hl: [[24, 496, 342, 100, '0:1'], [24, 616, 342, 64, '1:2']] }), [
        'A selector opens the athlete, then **Tests**, to see their results from this round.',
        'Each result stands on its own. Nobody is ranked or compared.',
      ]],
  },
  match: {
    title: 'Match play',
    facts: [
      ['The second round is match play. The club can add a fourth round of it if it needs to see more.', 'The second round is match play. The club can add a fourth round if the selectors need to see more.'],
      ['Every selector writes and signs, and every athlete hears how they went, as in every round.', 'Every selector writes what they see and signs a summary, and every athlete hears how they went. That happens in every round.'],
      ['Only the round’s selectors and its auditor.', 'Only the round’s selectors and its auditor can see what is written.'],
      ['What each selector wrote. If the game was recorded, the athlete’s own stats sit beside it.', 'The app keeps what each selector wrote. If the club recorded the game, the athlete’s own stats sit beside it.'],
    ],
    app: ['This round’s selectors',
      () => shot('sel-games', { y: 380, hl: [[24, 496, 342, 190, '0:1'], [24, 712, 342, 212, '1:2']] }), [
        'This is one athlete’s own game: time on court, feeds, gains and turnovers.',
        'A selector can tap a moment and write about it.',
      ]],
  },
  discuss: {
    title: 'The selectors discuss it together',
    // The two times it happens, before the squad is chosen and before the teams are.
    scenes: (tag, now, before) => [
      { name: 'Discuss it together',
        html: phead(now, tag, 'The selectors discuss it') + rtablet('sel-signed-tablet') +
          plines([['A tablet, shown on a TV or projector', '1'], ['A screen shared in Teams or Zoom', '2'], ['Each selector’s own phone, during the call', '3']], 1010, true),
        captions: [
          `Before ${before}, the selectors talk it through. This screen shows what each of them signed, with no totals and no ranking.`,
          'Meeting in person? Open it on a tablet, and show it on a TV or projector.',
          'Meeting online? Share the screen in Teams or Zoom.',
          'It works on a phone too, so each selector can follow along during the call.',
        ] },
      { name: 'Four rules for the meeting',
        html: phead(now, tag, 'Four rules for the meeting') + plines([
          ['Share the screen only after every selector has signed, so nobody is swayed', '0'],
          ['Only this round’s selectors are there. The auditor can be too', '1'],
          ['A selector who is an athlete’s parent steps out while that athlete is discussed', '2'],
          ['Nobody records the meeting', '3'],
        ], 420),
        captions: [
          'Share it only after every selector has signed, so nobody is swayed by someone else.',
          'Only this round’s selectors are there. The auditor can be too.',
          'A selector who is an athlete’s parent steps out while that athlete is discussed.',
          'And nobody records the meeting.',
        ] },
    ],
  },
  cut: {
    title: 'The squad is chosen',
    facts: [
      ['After the last round of phase 1, the club decides who stays in the squad. No one is cut before then.', 'After the last round of phase 1, the club decides who stays in the squad. No one is cut before then.'],
      ['The head coach proposes who stays. An admin checks it and confirms.', 'The head coach proposes who stays. An admin checks it, and confirms.'],
      ['Only the head coach and the admins, until it is confirmed. The head coach or a selector talks to those leaving first.', 'Only the head coach and the admins see it until it is confirmed. Before that happens, someone talks to each athlete who is leaving.'],
      ['Who proposed it, who confirmed it and when. Those leaving keep their feedback, and stay members of the club.', 'The app keeps who proposed it, who confirmed it, and when. Those leaving keep their feedback, and they stay members of the club.'],
    ],
    tablet: ['sel-cut-tablet', [[0, 0, [14, 80, 832, 192]], [400, 0, [14, 400, 832, 500]]], [
      'The admin sees who the head coach proposed. A head coach can’t choose for their own child, so that place is left to the admin.',
      'Everyone starts as staying. The admin checks each name, then confirms.',
    ]],
  },
  propose: {
    title: 'The teams are proposed',
    facts: [
      ['Each athlete is proposed for the final team, or as a training partner.', 'Phase 2 is over. Each athlete is proposed for the final team, or as a training partner.'],
      ['The head coach, after the selectors have met.', 'The head coach does this, after the selectors have met.'],
      ['The head coach and the admins. The admins see names and places, never the reasons.', 'Only the head coach and the admins can see it. The admins see names and places, never what a selector wrote.'],
      ['Who sent it and when. Nothing changes and nobody is told yet.', 'The app keeps who sent it, and when. Nothing changes yet, and nobody is told.'],
    ],
    tablet: ['sel-propose-tablet', [[0, 0, [14, 150, 832, 178]], [325, 0, [14, 332, 832, 512]]], [
      'The head coach picks the team, then a place for each athlete.',
      'What each selector signed is beside every name, so the choice can be checked against it.',
    ]],
  },
  confirm: {
    title: 'The teams are named',
    facts: [
      ['The teams and their training partners are confirmed. Together they are the touring team.', 'The teams and their training partners are confirmed. Together, they are the touring team.'],
      ['Only an admin can name a team.', 'Only an admin can name a team. They can change a place first, or send it back to the head coach.'],
      ['Once confirmed, each athlete sees their team, and so do the parents of under 18s.', 'Once it is confirmed, each athlete sees the team they are in. So do the parents of those under 18.'],
      ['Who proposed the team, who confirmed it, when, and whether anything was changed.', 'The app keeps who proposed the team, who confirmed it, when, and whether anything was changed.'],
    ],
    tablet: ['sel-team-tablet', [[0, 0, [14, 80, 832, 192]], [430, 400, [14, 446, 832, 574]]], [
      'The admin sees what the head coach proposed, and any place that was left to them.',
      'They check every place, and save the team.',
    ]],
  },
  audit: {
    title: 'An auditor checks the process',
    facts: [
      ['Someone who took no part in the choice checks how it was made, and signs it off.', 'Someone who took no part in the choice checks how it was made, and signs it off.'],
      ['A committee member with a current Working With Children Check. They are never one of the selectors.', 'It is a committee member with a current Working With Children Check. They are never one of the selectors.'],
      ['The auditor reads everything in the round and changes nothing. They never see their own child’s.', 'The auditor reads everything in the round, and changes nothing. They never see their own child’s assessment.'],
      ['Their finding, their name and the date. If something needs following up, so is what the club did about it.', 'The app keeps their finding, their name, and the date. If something needs following up, it keeps what the club did about it too.'],
    ],
    // First the tablet, then the phone.
    tablet: ['sel-audit-tablet', [[0, 0, [14, 250, 832, 372]], [240, 0, [14, 250, 832, 372]]], [
      'On a tablet, the auditor reads each selector’s summary side by side.',
      'They can see where the selectors agreed, and where they didn’t.',
    ]],
    app: ['The auditor and the admins',
      () => shot('sel-signoff', { y: 320, hl: [[24, 490, 342, 66, '0:1'], [24, 576, 342, 240, '1:2'], [24, 836, 342, 50, '2:3']] }), [
        'Then they choose **No concerns**, or **Something to follow up**.',
        'A note says what needs attention, without naming an athlete.',
        'And they sign it off.',
      ]],
  },
  report: {
    title: 'The committee gets a report',
    facts: [
      ['The committee sees how selections were run, across the whole season.', 'At the end, the committee sees how selections were run, across the whole season.'],
      ['An admin opens the report and shares it, on a screen or as a PDF.', 'An admin opens the report and shares it, on a screen or as a PDF.'],
      ['The whole committee can. It names no athlete, and shows nothing a selector wrote.', 'The whole committee can read it, because it names no athlete and shows nothing a selector wrote.'],
      ['How each round was run, what the auditors found, and who confirmed each team.', 'It brings together how each round was run, what the auditors found, and who confirmed each squad and team.'],
    ],
    tablet: ['sel-committee-tablet', [[0, 0, [14, 396, 832, 160]], [560, 400, [14, 562, 832, 800]]], [
      'On a tablet it opens in full, ready for the meeting. It starts with what needs checking.',
      'Then how each round was run, what the auditors found, and the squads and teams that were put forward.',
    ]],
  },
};
// A step's scenes: its four facts, then the app on a tablet, on a phone, or both.
const steps = (list) => list.flatMap(([key, now, before], i) => {
  const s = STEP[key], tag = `${STAGES[now]} · Step ${i + 1} of ${list.length}`;
  if (s.scenes) return s.scenes(tag, now, before);
  const out = [pfacts(now, tag, s.title, s.facts)];
  if (s.tablet) {
    const [name, views, captions] = s.tablet;
    out.push({ name: `${s.title}: on a tablet`, html: phead(now, `${tag} · In the app`, s.title) + ptablet(name, views), beside: 'narrow', captions });
  }
  if (s.app) out.push(papp(now, `${tag} · In the app`, s.title, s.app[0], s.app[1](), s.app[2]));
  return out;
});
// The whole process on one page: [stage, what it is], with the captions said over it.
const wholeProcess = (lines, captions) => ({
  name: 'The whole process',
  html: phead(-1, 'The whole process', 'Six stages, from start to finish') +
    `<div class="plines" style="top:400px">${lines.map(([a, b], n) => `<div class="pline" data-cap="0+${n * 0.7}"><b>${n + 1}</b><span><strong>${a}</strong><br>${b}</span></div>`).join('')}</div>`,
  captions,
});
