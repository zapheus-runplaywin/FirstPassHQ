// To-do notifications: the switch in Your details, for a committee member.
// Built on preferred-name.mjs (MODE=committee), so set MODE=committee too.
// TODOS=off shoots the switch turned off.
import * as base from './preferred-name.mjs';

const on = process.env.TODOS !== 'off';

export const user = base.user;
export const ics = base.ics;

export function handle(req) {
  if (req.path === '/rest/v1/rpc/my_push_settings') return req.single ? { todos: on } : [{ todos: on }];
  if (req.path === '/rest/v1/rpc/set_todo_notifications') return null;
  return base.handle(req);
}

export const shots = [{ name: on ? 'todo-notifications' : 'todo-notifications-off', path: '/my-details', height: 844 }];
