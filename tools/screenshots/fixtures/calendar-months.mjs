// Month view shows only the month on screen, and switching to List keeps that
// month. Same sample calendars as calendar-history.mjs.
export { user, ics, handle } from './calendar-history.mjs';

export const shots = [
  { name: 'calendar-month', path: '/calendar', wait: 3500, click: ['Month'] },
  { name: 'calendar-month-next', path: '/calendar', wait: 3500, settle: 1500, click: ['Month'], then: { press: ['Next month'] } },
  { name: 'calendar-list-next', path: '/calendar', wait: 3500, settle: 1500, click: ['Month'], then: { press: ['Next month'] }, last: { click: ['List'] } },
  { name: 'calendar-list-previous', path: '/calendar', wait: 3500, settle: 3000, click: ['Month'], then: { press: ['Previous month'] }, last: { click: ['List'] } },
];
