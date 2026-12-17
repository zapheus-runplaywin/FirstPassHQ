// Emoji pictures (HQ 20261217300000_picture_emoji.sql, UI-13), built on
// messages.mjs with MODE=member: Alex Nguyen (an adult athlete) has picked the
// dog. Shoots Your picture (your-picture.png), Today with the dog before the
// name, Me, and the inbox with senders' emoji in place of their initials.
// MODE must be set in the environment because messages.mjs reads it on import.
import * as messages from './messages.mjs';

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
let mine = process.env.PICTURE ?? '🐶';
// Cam Roberts the coach and Jess Patel on the committee picked one; Matt didn't.
const others = { [uuid(2)]: '🔥', [uuid(3)]: '🌻' };

export const user = messages.user;

export function handle(req) {
  const table = req.path.replace('/rest/v1/', '');
  if (table === 'profiles') {
    const row = messages.handle(req);
    return row && !Array.isArray(row) ? { ...row, picture_emoji: mine } : row;
  }
  if (table === 'rpc/set_my_picture_emoji') {
    mine = req.body?.p_emoji ?? null;
    return null;
  }
  if (table === 'rpc/member_picture_emojis') {
    const ids = req.body?.p_ids ?? [];
    return ids.filter((id) => others[id]).map((id) => ({ id, emoji: others[id] }));
  }
  return messages.handle(req);
}

export const ics = messages.ics;

export const shots = [
  { name: 'your-picture', path: '/my-picture', height: 760 },
  { name: 'today-picture', path: '/', height: 700 },
  { name: 'me-picture', path: '/me', height: 700 },
  { name: 'inbox-pictures', path: '/messages', height: 700 },
];
