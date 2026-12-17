// Holidays and tours above Next up on Today (HQ, 17 December 2026, CAL-12).
// An athlete's Today on Tuesday 24 November 2026, 4:10 pm in Perth: the school
// holidays (a holiday calendar, day 3 of 10) and the team's tour to Nationals
// starting Friday sit in the small card above Next up; Tuesday training stays
// Next up. With ADMIN=1 it shoots Administration > Calendars with the Holiday
// calendar switch on. Reuses session.mjs (MODE=athlete) for the rest of Today.
// Sample people only. For the guide, crop 0-1300 px to today-holidays-tours.png.
import { handle as sessionHandle, user as sessionUser, ics as sessionIcs } from './session.mjs';
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const admin = process.env.ADMIN === '1';
const adminMe = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-02-01T00:00:00Z', status: 'approved', extra_roles: [], preferred_name: null, title: null, head_physio: false, date_of_birth: '1980-05-05', wwcc_number: 'WWC0100001', wwcc_expires_on: '2028-03-01', wwcc_exempt_reason: null, stood_down_at: null, id: uuid(1), email: 'sam@example.com', full_name: 'Sam Taylor', role: 'admin' };

export const user = admin ? { id: adminMe.id, email: adminMe.email } : sessionUser;
export const clubProfile = { ...thunderProfile, features: { tours: true } };

const everyone = [{ kind: 'everyone', role: null, post: null, team_id: null, team: null }];
const calendars = [
  { id: uuid(600), name: 'West Coast Thunder', url: 'https://cal.test/club.ics', color: null, in_hq: false, takes_suggestions: false, holiday: false, moved_in_at: null, moved_in_by_name: null, team: null, calendar_audiences: everyone, hq_calendar_events: [] },
  { id: uuid(601), name: 'Mixed Open Squad', url: 'https://cal.test/squad.ics', color: null, in_hq: false, takes_suggestions: false, holiday: false, moved_in_at: null, moved_in_by_name: null, team: null, calendar_audiences: [{ kind: 'team', role: null, post: null, team_id: uuid(101), team: { kind: 'squad' } }], hq_calendar_events: [] },
  { id: uuid(602), name: 'WA school holidays', url: 'https://cal.test/holidays.ics', color: 'teal', in_hq: false, takes_suggestions: false, holiday: true, moved_in_at: null, moved_in_by_name: null, team: null, calendar_audiences: everyone, hq_calendar_events: [] },
];

const vevent = (uid, from, to, title) => ['BEGIN:VEVENT', `UID:${uid}`, `DTSTART;VALUE=DATE:${from}`, `DTEND;VALUE=DATE:${to}`, `SUMMARY:${title}`, 'END:VEVENT'].join('\r\n');
export const ics = (url) => url.includes('holidays')
  ? ['BEGIN:VCALENDAR', 'VERSION:2.0', vevent('h1', '20261122', '20261202', 'Term 4 break'), 'END:VCALENDAR'].join('\r\n')
  : sessionIcs(url);

const tour = { id: uuid(900), name: 'Nationals', season: 2026, starts_on: '2026-11-27', ends_on: '2026-12-03', teams: [{ id: uuid(101), name: 'Mixed Open Squad', can_run: false }] };

export function handle(req) {
  const table = req.path.replace('/rest/v1/', '');
  if (admin && table === 'profiles') return adminMe;
  if (admin && table === 'team_members') return [];
  if (table === 'calendars') return calendars;
  if (table === 'rpc/tour_list') return [tour];
  if (table === 'rpc/tours_home') return { to_accept: [], today: [], handed_back: [] };
  if (table === 'rpc/admin_calendar_phone_links') return [];
  return sessionHandle(req);
}

const at = { clock: '2026-11-24T08:10:00Z', timezone: 'Australia/Perth' };
export const shots = admin
  ? [{ name: 'admin-calendars-holiday', path: '/admin/calendars', height: 1400, ...at }]
  : [{ name: 'today-holidays-tours', path: '/', height: 844, ...at }];
