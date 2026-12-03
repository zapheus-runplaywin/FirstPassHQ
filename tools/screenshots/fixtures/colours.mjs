// Sample calendar: the club calendar plus a Mixed Open Squad calendar, with
// events spread over the next two months (dates relative to today).
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const user = { id: uuid(1), email: 'admin@example.com' };

const profile = {
  id: user.id, email: user.email, full_name: 'Matt', playhq_email: null, role: 'admin', status: 'approved',
  requested_role: null, requested_team_id: null, join_requested_at: null,
};

const calendars = [
  { id: uuid(600), name: 'West Coast Thunder', url: 'https://cal.test/club.ics', team: null, team_id: null, committee_only: false, color: null },
  { id: uuid(601), name: 'Squad', url: 'https://cal.test/mixed.ics', team: { name: 'Mixed Open Squad', kind: 'squad' }, team_id: uuid(101), committee_only: false, color: null },
  { id: uuid(603), name: 'Team', url: 'https://cal.test/team.ics', team: { name: 'Mixed Open', kind: 'team' }, team_id: uuid(201), committee_only: false, color: null },
  { id: uuid(602), name: 'Committee', url: 'https://cal.test/committee.ics', team: null, team_id: null, committee_only: true, color: null },
];

const pad = (n) => String(n).padStart(2, '0');
function stamp(dayOffset, hour, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(hour)}${pad(minute)}00`;
}
const vevent = (uid, day, hour, mins, title, location) =>
  ['BEGIN:VEVENT', `UID:${uid}`, `DTSTART:${stamp(day, hour)}`, `DTEND:${stamp(day, hour + Math.floor(mins / 60), mins % 60)}`,
    `SUMMARY:${title}`, location ? `LOCATION:${location}` : null, 'END:VEVENT'].filter(Boolean).join('\r\n');
const wrap = (events) => ['BEGIN:VCALENDAR', 'VERSION:2.0', ...events, 'END:VCALENDAR'].join('\r\n');

const club = [
  vevent('c1', 0, 18, 90, 'Committee meeting', 'Clubrooms, 12 Beach Rd'),
  vevent('c2', 3, 9, 180, 'Come and try day', 'Perry Lakes Reserve'),
  vevent('c3', 10, 19, 120, 'Quiz night fundraiser', 'Floreat Bowling Club'),
  vevent('c4', 24, 8, 480, 'State Championships', 'UWA Sports Park'),
  vevent('c5', 38, 18, 60, 'AGM', 'Clubrooms, 12 Beach Rd'),
];
const mixed = [
  vevent('m1', 1, 17, 120, 'Mixed Open training', 'Perry Lakes Reserve'),
  vevent('m2', 3, 13, 120, 'Mixed Open scrimmage', 'Perry Lakes Reserve'),
  vevent('m3', 8, 17, 120, 'Mixed Open training', 'Perry Lakes Reserve'),
  vevent('m4', 15, 17, 120, 'Mixed Open training', 'Perry Lakes Reserve'),
  vevent('m5', 29, 17, 120, 'Selection trial', 'UWA Sports Park'),
];

const committee = [
  vevent('k1', 2, 19, 60, 'Selections sub-committee', 'Online'),
  vevent('k2', 9, 18, 90, 'Committee meeting', 'Clubrooms, 12 Beach Rd'),
];

const team = [
  vevent('t1', 1, 19, 60, 'Mixed Open team meeting', 'Online'),
  vevent('t2', 4, 10, 240, 'Mixed Open tour practice match', 'UWA Sports Park'),
];

export const ics = (url) =>
  wrap(url.includes('mixed') ? mixed : url.includes('committee') ? committee : url.includes('team') ? team : club);

export function handle({ path }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return profile;
  if (table === 'calendars') return calendars;
  if (table === 'teams') return [
    { id: uuid(101), name: 'Mixed Open Squad', sort_order: 1, kind: 'squad', season: 2026, squad_id: null },
    { id: uuid(201), name: 'Mixed Open', sort_order: 1, kind: 'team', season: 2026, squad_id: uuid(101) },
  ];
  if (table === 'team_members') return [];
  return undefined;
}

export const shots = [
  { name: '1-calendar-list', path: '/calendar', wait: 3500 },
  { name: '2-calendar-month', path: '/calendar', wait: 3500, click: ['Month'] },
  { name: '3-home', path: '/', wait: 3500 },
  { name: '4-admin-calendars', path: '/admin/calendars', height: 2000 },
  { name: '5-admin-edit', path: '/admin/calendars', height: 1100, click: ['Edit name or link'] },
];
