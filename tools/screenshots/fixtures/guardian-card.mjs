// The Guardian of card on a parent's home screen, and the Your children screen
// it opens (HQ, 20 November 2026). Reuses record-access.mjs's parent, so run
// with MODE=home. Shots: guardian-home-card (full page; crop 120-1520 px to guardian-home.png)
// and guardian-children (crop 0-1400 px). Sample people only.
import * as base from './record-access.mjs';

export const ics = base.ics;
export const user = base.user;

const children = [
  { athlete_id: '00000000-0000-0000-0000-000000000009', full_name: 'Riley Morgan', data: true, health: true, can_consent: true },
  { athlete_id: '00000000-0000-0000-0000-000000000010', full_name: 'Jesse Morgan', data: true, health: true, can_consent: true },
];

export function handle(req) {
  const table = req.path.replace('/rest/v1/', '');
  if (table === 'rpc/my_child_consents') return children;
  if (table === 'rpc/child_activity_new') return [];
  if (table === 'rpc/my_link_requests') return [];
  if (table === 'rpc/my_no_app_child_requests') return [];
  return base.handle(req);
}

export const shots = [
  { name: 'guardian-home-card', path: '/', height: 2400, fullPage: true, settle: 800 },
  { name: 'guardian-children', path: '/children', height: 1600, settle: 800 },
];
