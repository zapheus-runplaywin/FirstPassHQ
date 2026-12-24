// Squad and team events added in the app (27 November 2026).
// MODE=coach|athlete|parent|admin. The phone's clock is pinned to Tuesday 24 November 2026,
// 4:10 pm in Perth, so the shots don't depend on when they are taken. Sample people only.
// Three teams and two calendars with picked colours (club yellow, committee pink), so
// the teams take blue, green and orange.
import { thunderProfile } from './thunder-club.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const mode = process.env.MODE ?? 'coach';
const CLOCK = '2026-11-24T08:10:00Z';
export const clubProfile = { ...thunderProfile, features: { ...(thunderProfile.features ?? {}), teamEvents: true } };

const base = { playhq_email: null, requested_role: null, requested_team_id: null, join_requested_at: null, under_17: false, rejection_reason: null, verified_at: '2026-02-01T00:00:00Z', status: 'approved', extra_roles: [], preferred_name: null, title: null, head_physio: false, date_of_birth: '1990-05-05', wwcc_number: 'WWC0100002', wwcc_expires_on: '2028-03-01', wwcc_exempt_reason: null, stood_down_at: null };
const people = {
  coach: { ...base, id: uuid(2), email: 'cam@example.com', full_name: 'Cam Roberts', role: 'coach' },
  athlete: { ...base, id: uuid(5), email: 'alex@example.com', full_name: 'Alex Nguyen', role: 'athlete', date_of_birth: '2001-03-09', wwcc_number: null, wwcc_expires_on: null },
  parent: { ...base, id: uuid(7), email: 'dana@example.com', full_name: 'Dana Morgan', role: 'guardian', wwcc_number: null, wwcc_expires_on: null },
  admin: { ...base, id: uuid(1), email: 'sam@example.com', full_name: 'Sam Taylor', role: 'admin' },
};
const me = people[mode];
export const user = { id: me.id, email: me.email };

const group = (n, name, order) => ({ id: uuid(n), name, sort_order: order, kind: 'team', season: 2026, squad_id: null, selections_completed_at: null });
const u17 = group(101, '17 & Under', 1);
const u20 = group(102, '20 & Under', 2);
const openA = group(103, 'Open A', 3);
const teams = [u17, u20, openA];
const role = { coach: 'coach', athlete: 'athlete', parent: 'guardian', admin: null }[mode];
const mine = { coach: [u20], athlete: [u20], parent: [u17, u20], admin: [] }[mode];
const memberships = mine.map((team) => ({ team_role: role, coach_title: mode === 'coach' ? 'head_coach' : null, selection: null, team }));
const canManage = (team) => mode === 'admin' || (mode === 'coach' && team.id === u20.id);

const VENUE = 'State Netball Centre, 200 Selby Street, Jolimont';
let n = 900;
const event = (team, day, start, end, title, extra = {}) => {
  const perth = (d, t) => new Date(`${d}T${t}:00+08:00`).toISOString();
  return {
    id: uuid(n++), team_id: team.id, team_name: team.name, team_kind: 'team', kind: 'training', title,
    starts_at: perth(day, start), ends_at: perth(day, end), all_day: false, day, end_day: day,
    start_time: start, end_time: end, location: VENUE, note: null, staff_only: false, series_id: null,
    cancelled_at: null, cancelled_by_name: null, created_by_name: 'Cam Roberts', can_manage: canManage(team), ...extra,
  };
};
const series = uuid(950);
const all = [
  event(u20, '2026-11-24', '18:00', '19:30', 'Training', { series_id: series, note: 'Bring both bibs. Centre pass set plays tonight.' }),
  event(u17, '2026-11-25', '17:00', '18:30', 'Training', { created_by_name: 'Jo Franklin' }),
  event(u20, '2026-11-26', '06:00', '07:00', 'Gym session', { kind: 'other', location: 'Thunder Gym, 4 Court Place, Jolimont', cancelled_at: '2026-11-23T02:00:00Z', cancelled_by_name: 'Cam Roberts' }),
  event(u20, '2026-11-27', '19:00', '20:00', 'Selection meeting', { kind: 'meeting', staff_only: true, location: 'Thunder Clubrooms, 12 Stadium Road, Jolimont' }),
  event(openA, '2026-11-28', '09:00', '10:30', 'Training', { created_by_name: 'Lee Parker' }),
  event(u20, '2026-12-01', '18:00', '19:30', 'Training', { series_id: series }),
  event(u17, '2026-12-02', '17:00', '18:30', 'Training', { created_by_name: 'Jo Franklin' }),
  event(u20, '2026-12-05', '00:00', '00:00', 'State championships', { kind: 'game', all_day: true, end_day: '2026-12-06', location: 'Gold Netball Centre, Wembley' }),
];
const visible = all.filter((e) => {
  if (mode === 'admin') return true;
  if (!mine.some((t) => t.id === e.team_id)) return false;
  return !e.staff_only || mode === 'coach';
});

const vevent = (uid, from, to, title, where) => ['BEGIN:VEVENT', `UID:${uid}`, `DTSTART:${from}`, `DTEND:${to}`, `SUMMARY:${title}`, ...(where ? [`LOCATION:${where}`] : []), 'END:VEVENT'].join('\r\n');
export const ics = () => ['BEGIN:VCALENDAR', 'VERSION:2.0',
  vevent('c1', '20261128T010000Z', '20261128T040000Z', 'Club presentation day', 'Thunder Clubrooms, 12 Stadium Road, Jolimont'),
  'END:VCALENDAR'].join('\r\n');

export function handle({ path, body }) {
  const table = path.replace('/rest/v1/', '');
  if (table === 'profiles') return me;
  if (table === 'team_members') return memberships;
  if (table === 'teams') return teams;
  if (table === 'calendars') return [
    { id: uuid(600), name: 'West Coast Thunder', url: 'https://cal.test/club.ics', color: 'yellow', team: null, calendar_audiences: [{ kind: 'everyone', role: null, post: null, team_id: null, team: null }] },
  ];
  if (table === 'rpc/reserved_calendar_colours') return ['pink', 'yellow'];
  if (table === 'rpc/team_events_between') return visible;
  if (table === 'rpc/save_team_event') return uuid(999);
  if (table === 'rpc/hq_calendars_to_add_to') return mode === 'admin'
    ? [{ id: uuid(601), name: 'Club events', color: 'yellow', everyone: true, suggest: false }]
    : [];
  if (table === 'message_recipients') return [];
  if (table === 'rpc/visible_injuries') return [];
  if (table === 'rpc/my_child_consents') return mode === 'parent'
    ? [{ athlete_id: uuid(9), full_name: 'Riley Morgan', data: true, health: true, publish: false, can_consent: true }, { athlete_id: uuid(10), full_name: 'Jesse Morgan', data: true, health: true, publish: false, can_consent: true }]
    : [];
  if (table === 'rpc/child_activity_new') return [];
  if (table === 'rpc/my_medical_reviews') return [];
  if (table === 'rpc/shared_session_plans') return [];
  if (table === 'session_plans') return [];
  if (table === 'rpc/session_plan_summary') return [{ can_add: mode === 'coach', shared: 0, new_shared: 0 }];
  if (table === 'rpc/check_in_summary') return [];
  return undefined;
}

const at = { clock: CLOCK, timezone: 'Australia/Perth', cachedClub: true };
const SHOTS = {
  coach: [
    { name: 'calendar-coach', path: '/calendar', height: 700, ...at },
    { name: 'event-add', path: '/event/edit?day=2026-12-08', height: 1180, ...at },
    { name: 'event-add-weekly', path: '/event/edit?day=2026-12-08', height: 1260, click: ['Every week'], ...at },
    { name: 'event-all-day', path: '/event/edit?day=2026-12-08', height: 1180, toggle: ['All day'], then: { press: ['Last day'] }, ...at },
    { name: 'event-coach', path: '/calendar', height: 800, click: ['Training'], ...at },
    { name: 'event-cancel', path: '/calendar', height: 1000, click: ['Training', 'Cancel event'], ...at },
    { name: 'event-cancelled', path: '/calendar', height: 640, click: ['Gym session'], ...at },
    { name: 'event-change-weekly', path: `/event/edit?id=team-event%3A${uuid(900)}`, height: 1400, click: ['Save changes'], ...at },
  ],
  athlete: [
    { name: 'calendar-athlete', path: '/calendar', height: 844, ...at },
    { name: 'event-athlete', path: '/calendar', height: 700, click: ['Training'], ...at },
  ],
  parent: [{ name: 'calendar-parent', path: '/calendar', height: 844, ...at }],
  admin: [
    { name: 'calendar-admin', path: '/calendar', height: 1000, ...at },
    { name: 'event-add-admin', path: '/event/edit', height: 1240, ...at },
    { name: 'event-copy-move', path: `/event/copy?id=team-event%3A${uuid(900)}`, height: 900, click: ['Move', '17 & Under', 'All events'], ...at },
  ],
};
export const shots = SHOTS[mode];
