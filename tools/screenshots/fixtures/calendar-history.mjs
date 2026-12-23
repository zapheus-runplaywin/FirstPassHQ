// Sample calendar with past events, for the 12-month look-back: the club
// calendar plus a Mixed Open Squad calendar (dates relative to today).
const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const user = { id: uuid(1), email: 'admin@example.com' };

const profile = {
  id: user.id, email: user.email, full_name: 'Matt', playhq_email: null, role: 'admin', status: 'approved',
  requested_role: null, requested_team_id: null, join_requested_at: null,
};

const calendars = [
  { id: uuid(600), name: 'West Coast Thunder', url: 'https://cal.test/club.ics', team: null, committee_only: false, color: null },
  { id: uuid(601), name: 'Squad', url: 'https://cal.test/mixed.ics', team: { name: 'Mixed Open Squad', kind: 'squad' }, committee_only: false, color: null },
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
  vevent('p1', -365, 18, 120, 'Presentation night', 'Floreat Bowling Club'),
  vevent('p2', -352, 9, 240, 'Junior clinic', 'Perry Lakes Reserve'),
  vevent('p3', -5, 18, 90, 'Committee meeting', 'Clubrooms, 12 Beach Rd'),
  vevent('c1', 0, 18, 90, 'Committee meeting', 'Clubrooms, 12 Beach Rd'),
  vevent('c2', 3, 9, 180, 'Come and try day', 'Perry Lakes Reserve'),
  vevent('c3', 10, 19, 120, 'Quiz night fundraiser', 'Floreat Bowling Club'),
  vevent('c4', 24, 8, 480, 'State Championships', 'UWA Sports Park'),
  vevent('c5', 38, 18, 60, 'AGM', 'Clubrooms, 12 Beach Rd'),
];
const mixed = [
  vevent('pm1', -358, 17, 120, 'Mixed Open training', 'Perry Lakes Reserve'),
  vevent('pm2', -6, 17, 120, 'Mixed Open training', 'Perry Lakes Reserve'),
  vevent('pm3', -4, 13, 120, 'Mixed Open scrimmage', 'Perry Lakes Reserve'),
  vevent('m1', 1, 17, 120, 'Mixed Open training', 'Perry Lakes Reserve'),
  vevent('m2', 3, 13, 120, 'Mixed Open scrimmage', 'Perry Lakes Reserve'),
  vevent('m3', 8, 17, 120, 'Mixed Open training', 'Perry Lakes Reserve'),
  vevent('m4', 15, 17, 120, 'Mixed Open training', 'Perry Lakes Reserve'),
  vevent('m5', 29, 17, 120, 'Selection trial', 'UWA Sports Park'),
];

// An all-day trip over three days (the end is the day after), for events over several days.
const dateOnly = (dayOffset) => stamp(dayOffset, 0).slice(0, 8);
const trip = ['BEGIN:VEVENT', 'UID:trip', `DTSTART;VALUE=DATE:${dateOnly(6)}`, `DTEND;VALUE=DATE:${dateOnly(9)}`,
  'SUMMARY:Country trip', 'LOCATION:Albany', 'END:VEVENT'].join('\r\n');

export const ics = (url) => wrap(url.includes('mixed') ? mixed : [...club, trip]);

export function handle({ path }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return profile;
  if (table === 'calendars') return calendars;
  if (table === 'team_members' || table === 'teams') return [];
  return undefined;
}

export const shots = [
  { name: 'calendar-last-week', path: '/calendar', wait: 3500, settle: 3000, then: { press: ['Previous week'] } },
  { name: 'calendar-month-earliest', path: '/calendar', wait: 3500, settle: 3000, click: ['Month'], then: { press: Array(12).fill('Previous month') }, last: { click: ['8'] } },
];
