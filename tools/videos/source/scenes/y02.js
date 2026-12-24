SERIES.label = 'Keeping your child safe'; SERIES.total = 2;
const SCENES = [
  title(2, 'Injury photos<br>and documents', 'Proof without<br>photos of your child',
    'What proof to add when your child is injured, when a photo of the injury is allowed, and who sees it.'),
  {
    name: 'The letter',
    html: hdr('Injuries', 'Proof is the letter', role('logan')) + body(phone(
      scr(`${back('Family')}<div class="app-h1" style="font-size:34px">Ask for clearance</div>
        <div class="lbl" data-hl="0+0.5:1">Proof of clearance</div>
        <div class="mini" data-hl="1:2" style="padding:4px 0">📎 physio-letter.jpg</div>
        <div class="btn2" data-hl="1:2">Choose a different file</div>
        <div class="lbl">The photo shows</div>
        <div data-hl="1:2" style="border-radius:16px"><span class="pill on">The letter or report</span><span class="pill">The injury</span></div>
        <div class="card row" data-hl="1+0.5:3"><span style="font-size:22px">This is a photo of the physio’s or doctor’s letter or report, not of the injury.</span><span class="tg on"></span></div>
        <div class="btn">Ask for clearance</div>`), 'Family', undefined, 'Family'), 400),
    captions: [
      'When your child is injured, the proof the club needs is the physio’s or doctor’s letter or report, never a photo of the injury.',
      'Add it as a PDF, or a photo of the letter. Before a photo is sent, switch on the line that says it’s a photo of the letter or report, not of the injury.',
      'That confirmation is kept with the photo, with your name and when. A photo without it is refused.',
    ],
  },
  {
    name: 'The injury',
    html: hdr('Injuries', 'Photos of the injury', role('logan')) + body(stack(
      point('🚫', 'Never from your child', 'athletes under 18 can’t add one', '#E5484D', 0) +
      point('⚙', 'Only if the club allows it', 'an admin decides, under Safeguarding', '#94A3B8', 1) +
      point('✓', 'You consent, it’s kept', 'with the photo, for everyone who opens it', '#4ADE80', 2)), 400),
    captions: [
      'Your child can never add a photo of their injury.',
      'If the club allows it, you can, as a verified parent or guardian. Under **The photo shows**, choose **The injury**, then switch on your consent and add the photo.',
      'Your consent is kept with the photo, and shown with the document.',
    ],
  },
  {
    name: 'Who opened it',
    html: hdr('Injuries', 'Who opened it', role('logan')) + body(phone(
      scr(`${back('Family')}<div class="app-h1" style="font-size:34px">Jordan’s left ankle</div>
        <div class="lbl">History</div>
        <div class="card" style="font-size:22px"><b>Asked for clearance</b> · Logan
        <div style="margin-top:8px">📎 physio-letter.pdf</div>
        <div style="margin:6px 0" data-hl="0+0.5:2"><b style="color:var(--app-accent)">View</b>&nbsp;&nbsp;&nbsp;<b style="color:var(--app-accent)">Share</b></div>
        <div class="k" data-hl="1:2">Viewed by Finley (physio) · Tue 8 Dec 2026, 4:12 pm</div>
        <div class="k" data-hl="1:2">Viewed by Morgan (committee) · Wed 9 Dec 2026, 9:30 am</div>
        <div class="k" data-hl="2:3">Shared by Morgan (committee) · Wed 9 Dec 2026, 9:32 am</div></div>`), 'Family', undefined, 'Family'), 400),
    captions: [
      'A document opens only once the app has recorded who is opening it, their role and when.',
      'Under each document, you see every view and every share. Admins see the list too.',
      'Only a committee member or admin who could accept your child’s clearance can share its documents, while it’s waiting for them, and each share is recorded.',
      'If the club removes old records, a cleared injury’s letters and photos go a year after clearance, or the club’s chosen period. The record of who saw them stays.',
    ],
  },
  end(['Proof is the letter, not the injury', 'Only a verified parent adds an injury photo, with consent', 'You see everyone who opened a document'], ''),
];
