// Calendars kept in the app, and suggested events (28 November 2026).
// MODE=admin|coach|committee. The phone's clock is pinned to Tuesday 24 November 2026,
// 4:10 pm in Perth, so the shots don't depend on when they are taken. Sample people only.
// PHONE=off|on (with MODE=admin) takes the phone link shots instead.
// Two calendars: "West Coast Thunder" kept in the app (everyone, takes suggestions) and
// "Committee dates", still an Outlook link (for the move-in shots).
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'admin';
const CLOCK = '2026-11-24T08:10:00Z';
export const clubProfile = { ...thunderProfile, features: { ...(thunderProfile.features ?? {}), teamEvents: true } };

const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-02-01T00:00:00Z', status: 'approved', extra_roles: [], preferred_name: null, title: null, head_physio: false, date_of_birth: '1990-05-05', wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-03-01', wwcc_exempt_reason: null, stood_down_at: null };
const people = {
  admin: { ...base, id: uuid(1), email: 'sam@example.com', full_name: 'Sam Taylor', role: 'admin' },
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' },
  committee: { ...base, id: uuid(3), email: 'pat@example.com', full_name: 'Pat Hughes', role: 'committee' },
};
const me = people[mode];
export const user = { id: me.id, email: me.email };

const u20 = { id: uuid(102), name: '20 & Under', sort_order: 2, kind: 'team', season: 2026, squad_id: null, selections_completed_at: null };
const teams = [u20];
const memberships = mode === 'coach' ? [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: u20 }] : [];

const CLUB = uuid(600);
const PHONE_KEY = '5e1f0c9a7b3d4e6f8a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d';
const COMMITTEE = uuid(601);
const everyone = { kind: 'everyone', role: null, post: null, team_id: null, team: null };
const calendars = [
  { id: CLUB, name: 'West Coast Thunder', url: null, in_hq: true, takes_suggestions: true, moved_in_at: '2026-11-20T03:00:00Z', moved_in_by_name: 'Sam Taylor', color: 'yellow', team: null, calendar_audiences: [everyone], hq_calendar_events: [{ count: 14 }] },
  { id: COMMITTEE, name: 'Committee dates', url: 'https://cal.test/committee.ics', in_hq: false, takes_suggestions: true, moved_in_at: null, moved_in_by_name: null, color: 'pink', team: null, calendar_audiences: [{ kind: 'role', role: 'committee', post: null, team_id: null, team: null }], hq_calendar_events: [{ count: 0 }] },
].filter((c) => mode !== 'coach' || c.id === CLUB);

const ROOMS = 'Thunder Clubrooms, 12 Stadium Road, Jolimont';
let n = 900;
const perth = (d, t) => new Date(`${d}T${t}:00+08:00`).toISOString();
const event = (day, start, end, title, extra = {}) => ({
  id: uuid(n++), calendar_id: CLUB, calendar_name: 'West Coast Thunder', kind: 'other', title,
  starts_at: perth(day, start), ends_at: perth(day, end), all_day: false, day, end_day: day,
  start_time: start, end_time: end, location: ROOMS, note: null, series_id: null, status: 'on',
  cancelled_at: null, cancelled_by_name: null, created_by_name: 'Sam Taylor', decided_by_name: null,
  decline_reason: null, mine: false, can_manage: mode === 'admin', ...extra,
});
const camsOwn = mode === 'coach';
const series = uuid(950);
const umpire = (day) => event(day, '18:30', '20:00', 'Umpiring course', {
  kind: 'training', status: 'suggested', series_id: series, created_by_name: 'Pat Hughes',
  mine: mode === 'committee', can_manage: mode !== 'coach', location: 'State Netball Centre, 200 Selby Street, Jolimont',
  note: 'Four weeks, run by Netball WA. Open to anyone 14 and over.',
});
const all = [
  event('2026-11-28', '09:00', '12:00', 'Club presentation day', { kind: 'social' }),
  event('2026-12-02', '19:00', '20:30', 'Annual general meeting', { kind: 'meeting' }),
  event('2026-12-05', '18:00', '21:00', 'Quiz night', {
    kind: 'social', status: 'suggested', created_by_name: 'Cam Roberts', mine: camsOwn, can_manage: mode !== 'committee',
    note: 'Fundraiser for the 20 & Under trip to nationals. Tables of eight, bring a plate.',
  }),
  umpire('2026-12-07'), umpire('2026-12-14'), umpire('2026-12-21'), umpire('2027-01-04'),
  event('2026-12-12', '08:00', '11:00', 'Working bee', { kind: 'other', created_by_name: 'Cam Roberts', decided_by_name: 'Sam Taylor' }),
  event('2026-12-13', '10:00', '13:00', 'Car wash fundraiser', {
    kind: 'social', status: 'declined', created_by_name: 'Cam Roberts', mine: camsOwn, can_manage: false,
    decided_by_name: 'Sam Taylor', decline_reason: 'The car park is closed for resurfacing that weekend. Try the 20th?',
    location: 'Thunder Clubrooms car park',
  }),
  event('2026-12-19', '17:00', '20:00', 'Christmas wind-up', { kind: 'social' }),
];
const visible = all.filter((e) => {
  if (mode === 'admin') return true;
  if (e.status === 'on') return true;
  return e.mine;
});

const vevent = (uid, from, to, title, where) => ['BEGIN:VEVENT', `UID:${uid}`, `DTSTART:${from}`, `DTEND:${to}`, `SUMMARY:${title}`, ...(where ? [`LOCATION:${where}`] : []), 'END:VEVENT'].join('\r\n');
export const ics = () => ['BEGIN:VCALENDAR', 'VERSION:2.0',
  vevent('m1', '20260210T110000Z', '20260210T123000Z', 'Committee meeting', ROOMS),
  vevent('m2', '20260414T110000Z', '20260414T123000Z', 'Committee meeting', ROOMS),
  vevent('m3', '20260609T110000Z', '20260609T123000Z', 'Committee meeting', ROOMS),
  vevent('m4', '20260811T110000Z', '20260811T123000Z', 'Committee meeting', ROOMS),
  vevent('m5', '20261013T110000Z', '20261013T123000Z', 'Committee meeting', ROOMS),
  vevent('m6', '20261208T110000Z', '20261208T123000Z', 'Committee meeting', ROOMS),
  vevent('m7', '20270209T110000Z', '20270209T123000Z', 'Committee meeting', ROOMS),
  vevent('m8', '20270316T110000Z', '20270316T130000Z', 'Budget night', ROOMS),
  'END:VCALENDAR'].join('\r\n');

export function handle({ path }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return teams;
  if (table === 'calendars') return calendars;
  if (table === 'rpc/reserved_calendar_colours') return ['pink', 'yellow'];
  if (table === 'rpc/team_events_between') return [];
  if (table === 'rpc/hq_events_between') return visible;
  if (table === 'rpc/hq_calendars_to_add_to') return [{ id: CLUB, name: 'West Coast Thunder', color: 'yellow', everyone: true, suggest: mode !== 'admin' }];
  if (table === 'rpc/save_hq_event') return uuid(999);
  // The phone link of the club calendar (PHONE=on shows it turned on).
  if (table === 'rpc/admin_calendar_phone_links') return process.env.PHONE === 'on' ? [{ calendar_id: CLUB, token: PHONE_KEY, created_at: '2026-11-22T02:00:00Z', created_by_name: 'Sam Taylor' }] : [];
  if (table === 'rpc/admin_set_calendar_phone_link') return PHONE_KEY;
  if (table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'rpc/my_child_consents') return [];
  if (table === 'rpc/child_activity_new') return [];
  if (table === 'rpc/my_medical_reviews') return [];
  if (table === 'rpc/shared_session_plans') return [];
  if (table === 'session_plans') return [];
  if (table === 'rpc/session_plan_summary') return [{ can_add: mode === 'coach', shared: 0, new_shared: 0 }];
  if (table === 'rpc/check_in_summary') return [];
  return undefined;
}

const at = { clock: CLOCK, timezone: 'Australia/Perth', cachedClub: true };
// The phone link shots: PHONE=off (the card, and the question before turning on) or PHONE=on.
const PHONE_SHOTS = {
  off: [
    { name: 'hq-admin-calendars', path: '/admin/calendars', height: 900, ...at },
    { name: 'hq-admin-phone-link-confirm', path: '/admin/calendars', height: 1000, click: ['Turn on'], ...at },
  ],
  on: [{ name: 'hq-admin-phone-link-on', path: '/admin/calendars', height: 900, ...at }],
};
const SHOTS = {
  admin: [
    { name: 'hq-today-admin', path: '/', height: 900, ...at },
    { name: 'hq-calendar-admin', path: '/calendar', height: 1000, ...at },
    { name: 'hq-suggestions', path: '/admin/event-suggestions', height: 600, ...at },
    { name: 'hq-suggestion-admin', path: '/admin/event-suggestions', height: 800, click: ['Quiz night'], ...at },
    { name: 'hq-suggestion-weekly', path: '/admin/event-suggestions', height: 860, click: ['Umpiring course'], ...at },
    { name: 'hq-suggestion-decline', path: '/admin/event-suggestions', height: 900, click: ['Quiz night', 'Decline'], ...at },
    { name: 'hq-event-add-admin', path: `/event/edit?calendar=${CLUB}&day=2026-12-08`, height: 1180, ...at },
    // An all-day event from a first day to a last day picked from the month calendar, up to a year (CAL-13).
    { name: 'hq-event-all-day-admin', path: `/event/edit?calendar=${CLUB}&day=2026-12-08`, height: 1400, toggle: ['All day'], then: { press: ['Next month', 'Next month', 'Next month', 'Thu Mar 18 2027'] }, ...at },
    { name: 'hq-admin-calendars', path: '/admin/calendars', height: 900, ...at },
    { name: 'hq-admin-calendars-app', path: '/admin/calendars', height: 2100, click: ['Add another calendar', 'In the app'], ...at },
    { name: 'hq-admin-move-in', path: '/admin/calendars', height: 1000, click: ['Move into the app'], ...at },
  ],
  coach: [
    { name: 'hq-today-coach', path: '/', height: 900, ...at },
    { name: 'hq-calendar-coach', path: '/calendar', height: 1000, ...at },
    { name: 'hq-suggest-coach', path: `/event/edit?calendar=${CLUB}&day=2026-12-08`, height: 1180, ...at },
    { name: 'hq-suggest-coach-pick', path: '/event/edit?day=2026-12-08', height: 1180, ...at },
    { name: 'hq-suggestion-own', path: '/calendar', height: 800, click: ['Quiz night'], ...at },
    { name: 'hq-suggestion-declined', path: '/calendar', height: 800, click: ['Car wash fundraiser'], ...at },
    { name: 'hq-suggestion-take-back', path: '/calendar', height: 900, click: ['Quiz night', 'Take it back'], ...at },
  ],
  committee: [
    { name: 'hq-calendar-committee', path: '/calendar', height: 1000, ...at },
    { name: 'hq-suggest-committee', path: `/event/edit?day=2026-12-08`, height: 1180, ...at },
  ],
};
export const shots = process.env.PHONE ? PHONE_SHOTS[process.env.PHONE] : SHOTS[mode];
