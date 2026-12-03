// Invite members (QR code, club code and link), the Administration menu and
// Delete account, for an admin.
export { user, handle } from './administration.mjs';

export const shots = [
  { name: 'invite', path: '/admin/invite', height: 844 },
  { name: 'administration', path: '/administration', height: 1000 },
  { name: 'delete-account', path: '/delete-account', height: 844, click: ['Delete my account'] },
];
