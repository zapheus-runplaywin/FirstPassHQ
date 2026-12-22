// Up next with events at the same time and straight after (HQ, 1 December 2026).
// An athlete's Today on Tuesday 24 November 2026, 4:10 pm in Perth: training 6:00 to
// 7:30 pm, a gym session 6:30 to 7:15 pm (same time), a squad meeting 7:30 pm (straight
// after), and Thursday's training under Later this week. Sample people only.
// Reuses session.mjs (MODE=athlete). For the guide, crop 288-1688 px to today-up-next-together.png (no Can't make it on Today since 23 December 2026).
import { handle as sessionHandle, user as sessionUser } from './session.mjs';

export const user = sessionUser;
export const handle = sessionHandle;

const vevent = (uid, from, to, title, where) => ['BEGIN:VEVENT', `UID:${uid}`, `DTSTART:${from}`, `DTEND:${to}`, `SUMMARY:${title}`, ...(where ? [`LOCATION:${where}`] : []), 'END:VEVENT'].join('\r\n');
export const ics = (url) => ['BEGIN:VCALENDAR', 'VERSION:2.0',
  ...(url.includes('club')
    ? [vevent('c1', '20261128T010000Z', '20261128T040000Z', 'Club presentation day', 'Thunder Clubrooms, 12 Stadium Road, Jolimont')]
    : [
      vevent('s1', '20261124T100000Z', '20261124T113000Z', 'Tuesday training', 'State Netball Centre, 200 Selby Street, Jolimont'),
      vevent('s3', '20261124T103000Z', '20261124T111500Z', 'Strength session', 'Gym, State Netball Centre'),
      vevent('s4', '20261124T113000Z', '20261124T120000Z', 'Squad meeting', 'Meeting room 2'),
      vevent('s2', '20261126T100000Z', '20261126T113000Z', 'Thursday training', 'State Netball Centre, 200 Selby Street, Jolimont'),
    ]),
  'END:VCALENDAR'].join('\r\n');

const at = { clock: '2026-11-24T08:10:00Z', timezone: 'Australia/Perth' };
export const shots = [
  { name: 'today-up-next-together', path: '/', height: 844, ...at },
];
