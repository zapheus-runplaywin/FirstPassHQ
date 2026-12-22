// HQ on a tablet: a coach's home, taking attendance and past sessions on an
// upright iPad (820x1180) and one on its side (1180x820). Reuses attendance.mjs (MODE=coach).
import * as base from './attendance.mjs';
export const user = base.user;
export const handle = base.handle;
export const ics = base.ics;
export const shots = [
  { name: 'tablet-home-upright', path: '/', width: 820, height: 1180 },
  { name: 'tablet-home-sideways', path: '/', width: 1180, height: 820 },
  { name: 'tablet-take-attendance', path: '/attendance/new', width: 820, height: 1180, then: { press: ['Alex Nguyen: Present', 'Lena Ortiz: Present', 'Jordan Kim: Present'] } },
  { name: 'tablet-take-attendance-sideways', path: '/attendance/new', width: 1180, height: 820, then: { press: ['Alex Nguyen: Present', 'Lena Ortiz: Present', 'Jordan Kim: Present'] } },
  { name: 'tablet-sessions', path: '/attendance', width: 820, height: 1180 },
  { name: 'phone-home', path: '/', width: 390, height: 844 },
];
