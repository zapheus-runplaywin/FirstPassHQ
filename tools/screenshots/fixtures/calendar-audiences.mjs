// Who sees each calendar (HQ, 21 November 2026), and guests with an optional
// check who can hold a safeguarding post. Sample people only.
// MODE=admin   Administration > Calendars: cards saying who each is shown to, and Add a calendar
//              with roles, posts and squads chosen (height 2600).
// MODE=edit    Changing who sees an existing calendar (height 2000).
// MODE=physio  A physio's calendar with a calendar shared with physios and statisticians.
// MODE=guest   A guest's Your details with the optional check.
// MODE=member  An admin's view of a guest, with the optional check section (height 2400).
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const MODE = process.env.MODE ?? 'admin';

const who = {
  admin: { id: uuid(1), full_name: 'Sam Admin', role: 'admin' },
  edit: { id: uuid(1), full_name: 'Sam Admin', role: 'admin' },
  member: { id: uuid(1), full_name: 'Sam Admin', role: 'admin' },
  physio: { id: uuid(14), full_name: 'Finley Physio', role: 'physio' },
  guest: { id: uuid(71), full_name: 'Quinn Guest', role: 'guest' },
}[MODE];

export const user = { id: who.id, email: `${who.id}@example.com` };

const base = {
  email: user.email, playhq_email: null, status: 'approved', requested_role: null, requested_team_id: null,
  join_requested_at: null, extra_roles: [], under_17: false, date_of_birth: '1985-04-02', stood_down_at: null,
  wwcc_number: 'WWC0000001', wwcc_expires_on: '2028-06-30', wwcc_validated_at: '2026-01-10T00:00:00Z',
  verified_at: '2026-01-10T00:00:00Z', preferred_name: null, title: null, head_physio: false,
};
const profile = { ...base, ...who, ...(MODE === 'guest' ? { wwcc_number: null, wwcc_expires_on: null, wwcc_validated_at: null } : {}) };
const guestRecord = {
  ...base, id: uuid(71), email: 'quinn@example.com', full_name: 'Quinn Guest', role: 'guest',
  wwcc_number: null, wwcc_expires_on: null, wwcc_validated_at: null,
};

const teams = [
  { id: uuid(101), name: 'Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null, archived: false },
  { id: uuid(102), name: '20 & Under Squad', sort_order: 2, kind: 'squad', season: 2026, squad_id: null, archived: false },
  { id: uuid(201), name: 'Open A', sort_order: 3, kind: 'team', season: 2026, squad_id: uuid(101), archived: false },
];
const everyone = { kind: 'everyone', role: null, post: null, team_id: null, team: null };
const role = (r) => ({ kind: 'role', role: r, post: null, team_id: null, team: null });
const post = (p) => ({ kind: 'post', role: null, post: p, team_id: null, team: null });
const group = (id, kind) => ({ kind: 'team', role: null, post: null, team_id: id, team: { kind } });

// in_hq and the rest: every calendar here is still an Outlook link.
const linked = { in_hq: false, takes_suggestions: true, moved_in_at: null, moved_in_by_name: null, hq_calendar_events: [{ count: 0 }] };
const calendars = [
  { id: uuid(600), name: 'West Coast Thunder', url: 'https://outlook.office365.com/owa/calendar/club/calendar.ics', color: null, team: null, calendar_audiences: [everyone], ...linked },
  { id: uuid(601), name: 'Physio and stats', url: 'https://outlook.office365.com/owa/calendar/physio/calendar.ics', color: 'orange', team: null, calendar_audiences: [role('physio'), role('statistician')], ...linked },
  { id: uuid(602), name: 'Safeguarding', url: 'https://outlook.office365.com/owa/calendar/safe/calendar.ics', color: 'violet', team: null, calendar_audiences: [post('child_safety_officer'), post('complaints_manager')], ...linked },
  { id: uuid(603), name: 'Committee', url: 'https://outlook.office365.com/owa/calendar/committee/calendar.ics', color: null, team: null, calendar_audiences: [role('committee')], ...linked },
  { id: uuid(604), name: 'Open Squad', url: 'https://outlook.office365.com/owa/calendar/open/calendar.ics', color: null, team: { name: 'Open Squad', kind: 'squad' }, calendar_audiences: [group(uuid(101), 'squad')], ...linked },
];
// The physio's app downloads each calendar, which the shooter serves from https://cal.test.
const visible =
  MODE === 'physio'
    ? calendars
        .filter((c) => ['West Coast Thunder', 'Physio and stats'].includes(c.name))
        .map((c) => ({ ...c, url: c.name === 'West Coast Thunder' ? 'https://cal.test/club.ics' : 'https://cal.test/physio.ics' }))
    : MODE === 'edit'
      ? [calendars[1], ...calendars.filter((c, i) => i !== 1)]
      : calendars;

const pad = (n) => String(n).padStart(2, '0');
function stamp(dayOffset, hour, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(hour)}${pad(minute)}00`;
}
const vevent = (uid, day, hour, mins, title, location) =>
  ['BEGIN:VEVENT', `UID:${uid}`, `DTSTART:${stamp(day, hour)}`, `DTEND:${stamp(day, hour + Math.floor(mins / 60), mins % 60)}`,
    `SUMMARY:${title}`, location ? `LOCATION:${location}` : null, 'END:VEVENT'].filter(Boolean).join('\r\n');
const wrap = (events) => ['BEGIN:VCALENDAR', 'VERSION:2.0', ...events, 'END:VCALENDAR'].join('\r\n');
const feeds = {
  club: [vevent('c1', 2, 9, 180, 'Come and try day', 'Perry Lakes Reserve'), vevent('c2', 9, 19, 120, 'Quiz night fundraiser', 'Floreat Bowling Club')],
  physio: [vevent('p1', 1, 17, 90, 'Pre-season screening', 'Clubrooms physio room'), vevent('p2', 5, 8, 240, 'Stats and strapping: State League round 1', 'State Netball Centre')],
};
export const ics = (url) => wrap(url.includes('physio') ? feeds.physio : feeds.club);

export function handle({ path, params }) {
  const name = path.replace('/rest/v1/', '').replace('rpc/', '');
  switch (name) {
    case 'profiles':
      if (MODE === 'member' && (params.get('id') ?? '').includes(uuid(71))) return guestRecord;
      if ((params.get('status') ?? '').includes('approved')) return [profile, guestRecord];
      return profile;
    case 'calendars':
      return visible;
    case 'teams':
      return teams;
    case 'team_members':
      return MODE === 'physio' ? [{ team_id: uuid(101), profile_id: who.id, team_role: 'physio', coach_title: null, selection: null, team: teams[0] }] : [];
    case 'fixtures':
      return [];
    case 'my_wwcc_submission':
      return null;
    case 'my_safeguarding_posts':
      return [{ child_safety_officer: false, complaints_manager: false, wwc_registration_officer: false }];
    default:
      return undefined;
  }
}

const shotsByMode = {
  admin: [
    {
      name: 'admin-calendars',
      path: '/admin/calendars',
      height: 2600,
      wait: 2500,
      // Since calendars can be kept in the app (27 November 2026) the add form is folded away behind Add another calendar.
      click: ['Add another calendar'],
      then: {
        fill: [['https://outlook.office365.com/…/calendar.ics', 'https://outlook.office365.com/owa/calendar/match-day/calendar.ics']],
        click: ['Physios', 'Statisticians', 'Child Safety Officers', '20 & Under Squad'],
      },
    },
  ],
  edit: [{ name: 'admin-calendar-edit', path: '/admin/calendars', height: 2000, wait: 2500, click: ['Change name, link or who sees it'] }],
  physio: [{ name: 'calendar-shared', path: '/calendar', wait: 3500 }],
  guest: [{ name: 'guest-details-check', path: '/my-details', wait: 2500 }],
  member: [{ name: 'member-guest-check', path: `/admin/${uuid(71)}`, height: 2400, wait: 3000 }],
};
export const shots = shotsByMode[MODE];
