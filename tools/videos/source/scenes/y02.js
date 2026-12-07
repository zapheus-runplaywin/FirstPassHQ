SERIES.label = 'Keeping your child safe'; SERIES.total = 2;
const SCENES = [
  title(2, 'Injury photos<br>and documents', 'Proof without<br>photos of your child',
    'What proof to add when your child is injured, when a photo of the injury is allowed, and who sees it.'),
  {
    name: 'The letter',
    html: hdr('Injuries', 'Proof is the letter', role('logan')) + body(phone(
      scr(`${back('Injury')}<div class="app-h1" style="font-size:38px">Add proof</div>
        <div class="card row" data-hl="1:2"><span>📄 A PDF of the letter</span><span>›</span></div>
        <div class="card row" data-hl="1:2"><span>📷 A photo of the letter</span><span>›</span></div>
        <div class="lbl">The photo shows</div>
        <div class="seg" data-hl="1:2"><div class="on">The letter or report</div><div>The injury</div></div>
        <div class="card row" data-hl="1+0.5:3"><span style="font-size:22px">This is a photo of the physio’s or doctor’s letter or report, not of the injury.</span><span class="tg on"></span></div>`), 'Family', undefined, 'Family'), 400),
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
      scr(`${back('Injury')}<div class="app-h1" style="font-size:38px">Physio letter.pdf</div>
        <div class="sec" data-hl="0+0.5:2">Views and shares</div>
        <div class="card" style="font-size:22px" data-hl="1:2"><b>Finley</b> · Physio<div class="k">Viewed · Tue 8 Dec, 4:12 PM</div></div>
        <div class="card" style="font-size:22px" data-hl="1:2"><b>Morgan</b> · Committee<div class="k">Viewed · Wed 9 Dec, 9:30 AM</div></div>
        <div class="card" style="font-size:22px" data-hl="2:3"><b>Morgan</b> · Committee<div class="k">Shared · Wed 9 Dec, 9:32 AM</div></div>`), 'Family', undefined, 'Family'), 400),
    captions: [
      'A document opens only once the app has recorded who is opening it, their role and when.',
      'Under each document, you see every view and every share. Admins see the list too.',
      'Only a committee member or admin who could accept your child’s clearance can share its documents, while it’s waiting for them, and each share is recorded.',
      'If the club removes old records, a cleared injury’s letters and photos go a year after clearance, or the club’s chosen period. The record of who saw them stays.',
    ],
  },
  end(['Proof is the letter, not the injury', 'Only a verified parent adds an injury photo, with consent', 'You see everyone who opened a document'], ''),
];
