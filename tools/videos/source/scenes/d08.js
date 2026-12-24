SERIES.label = 'For admins'; SERIES.total = 19;
PEOPLE.dana = { n: 'Dana', r: 'Club admin', c: '#94A3B8' };
const adm = (s, on = 'Club') => phone(s, on, undefined, 'Club');
const clubRow = (t, sub, at = '') => `<div class="card row" ${at}><span><b>${t}</b><div class="k" style="font-size:21px">${sub}</div></span><span>›</span></div>`;
const clubTop = () => `<div class="row"><div class="app-h1">Club</div><span class="pill" style="margin:0;border:2px solid var(--app-line);background:var(--app-bg);font-size:21px;padding:8px 16px">🛡 Raise a concern</span></div>`;
const chk = (t, sub, mark = '✓', col = '#4ADE80', at = '') => `<div class="reg" ${at}><span><b style="color:${col}">${mark}</b> ${t}${sub ? `<div class="k" style="font-size:20px">${sub}</div>` : ''}</span></div>`;
const SCENES = [
  title(8, 'A member’s<br>page', 'Roles, squads,<br>titles and removing',
    'How to change a member’s roles, squads and titles, or remove them.'),
  {
    name: 'Tabs',
    html: hdr('People', 'One page, in tabs', role('dana')) + body(adm(
      scr(`${back('Members')}<div class="app-h1" style="font-size:34px">Alex Kim</div><div class="mini">Approved · Coach · 17 & Under Squad</div>
        <div class="seg" data-hl="0+0.5:1"><div>Overview</div><div class="on">Roles</div><div>Checks</div><div>History</div></div>
        <div class="lbl">Roles they hold</div><span class="pill on" data-hl="1:2">Coach</span><span class="pill">Manager</span><span class="pill" data-on="1+1">Committee</span>
        <div class="lbl">Squads</div><span class="pill on">17 & Under Squad</span>
        <div class="lbl">Head or assistant coach in</div><span class="pill">Head Coach</span><span class="pill on" data-hl="2:3">Assistant Coach</span>
        <div class="btn" data-hl="3:4">Save changes</div>`)), 400),
    captions: [
      'A member’s page is in tabs: **Overview**, **Roles**, **Checks**, and **Family** and **History** when they have them. Overview starts with what needs attention.',
      'On **Roles**, tick every role they hold. Ticking one adds it and keeps the others. Guests and temporary helpers hold theirs alone.',
      'Choose their squads and teams, and for a coach, **Head Coach** or **Assistant Coach** in each. A physio can be made **Head Physio**.',
      '**Save changes** sits under every tab and saves the whole page. If something can’t be saved, the page opens the tab that holds it and says why.',
    ],
  },
  {
    name: 'Removing',
    html: hdr('People', 'When someone leaves') + body(stack(
      point('🚪', 'Remove access', 'keeps their account; choose a reason', 'var(--app-accent)', 0) +
      point('🗑', 'Delete member', 'at the end of Overview', '#E5484D', 1) +
      point('2y', 'No team or role for 2 years', 'listed for you to check; never deleted by itself', '#94A3B8', 2)), 400),
    captions: [
      '**Remove access**, at the end of Overview, stops someone using the app but keeps their account.',
      '**Delete member** removes them, when they’ve left the club.',
      '**Members** lists people with no team or role for 2 years, who may have left. The app never deletes anyone by itself.',
    ],
  },
  end(['Tick every role they hold', 'One <b>Save changes</b> for the whole page', 'Remove access, or delete when they leave'], 'Squads, teams and seasons'),
];
