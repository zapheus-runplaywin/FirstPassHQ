SERIES.label = 'More for admins'; SERIES.total = 2;
PEOPLE.dana = { n: 'Dana', r: 'Admin', c: '#94A3B8' };
const SCENES = [
  title(2, 'The injury<br>report', 'Every injury,<br>for your records',
    'What the injury report covers, and how to save it as a PDF or a spreadsheet.'),
  {
    name: 'The totals',
    html: hdr('Reports', 'Injury report', role('dana')) + body(phone(
      scr(`${back('Reports')}<div class="app-h1" style="font-size:38px">Injury report</div>
        <div class="app-sub" data-hl="1:2">Reported or cleared in the last 3 months, and every injury not yet cleared</div>
        <div class="row" style="gap:12px;align-items:stretch" data-hl="2:3">
          <div class="card tile" data-tap="2+1"><b>Injuries</b><div class="big">9</div></div>
          <div class="card tile"><b>Not cleared</b><div class="big">4</div></div>
          <div class="card tile"><b>Cleared</b><div class="big">5</div></div></div>
        <div class="btn2" style="margin-top:30px" data-hl="3:4">Export PDF</div>
        <div class="btn2" data-hl="4:5">Export CSV</div>`), 'Club', undefined, 'Club'), 400),
    captions: [
      'With Injuries switched on, **Injuries** under **Reports** opens the **Injury report**.',
      'It covers injuries reported or cleared in the last few months, 3 by default, plus every injury not yet cleared.',
      'It leads with the totals: **Injuries**, **Not cleared** and **Cleared**. Tap a total to list those injuries, and tap one to open it. **Back to the injury report** returns to the totals.',
      '**Export PDF** saves it as a PDF: injuries not yet cleared first, then those cleared, each with its restrictions, expected return, and who endorsed and cleared it. Medical documents aren’t included.',
      '**Export CSV** saves the same list for a spreadsheet, with each athlete’s email, when they left, when the injury was cleared, and how many updates and documents it has.',
      'Both open the share sheet, so you can save to OneDrive or attach it to an email.',
    ],
  },
  end(['Totals first, then tap one for the injuries', '<b>Export PDF</b> for the record, <b>Export CSV</b> for a spreadsheet', 'Medical documents are never in it'], ''),
];
