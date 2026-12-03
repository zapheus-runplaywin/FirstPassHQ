// A parent's Family tab and a child's page (HQ redesign item 4, 25 November 2026).
// Reuses record-access.mjs's parent, so run with MODE=home. Riley is quiet apart
// from two changes; Jesse has a consent to give and medical details to add.
// Shots: family-guardian (/family), child-page (/child/<Riley>), child-page-jesse.
// Sample people only.
import * as base from './record-access.mjs';

export const ics = base.ics;
export const user = base.user;

const RILEY = '00000000-0000-0000-0000-000000000009';
const JESSE = '00000000-0000-0000-0000-000000000010';
const children = [
  { athlete_id: RILEY, full_name: 'Riley Morgan', data: true, health: true, publish: false, can_consent: true },
  { athlete_id: JESSE, full_name: 'Jesse Morgan', data: false, health: true, publish: false, can_consent: true },
];

export function handle(req) {
  const table = req.path.replace('/rest/v1/', '');
  if (table === 'rpc/my_child_consents') return children;
  if (table === 'rpc/child_activity_new') return [{ athlete_id: RILEY, new_count: 2 }];
  if (table === 'rpc/my_medical_reviews') return [{ athlete_id: JESSE, athlete_name: 'Jesse Morgan', status: 'missing', due_on: null }];
  if (table === 'rpc/visible_injuries') return [];
  // The count on the child's Attendance row: at 11 of the last 12 sessions.
  if (table === 'rpc/athlete_attendance') return Array.from({ length: 12 }, (_, i) => ({ session_id: `s${i}`, team_name: '17 & Under Squad', name: 'Training', held_at: new Date(Date.now() - (i * 2 + 1) * 86400000).toISOString(), present: i !== 4 }));
  if (table === 'rpc/my_link_requests') return [];
  if (table === 'rpc/my_no_app_child_requests') return [];
  return base.handle(req);
}

export const shots = [
  { name: 'family-guardian', path: '/family', height: 700 },
  { name: 'child-page', path: `/child/${RILEY}?name=Riley%20Morgan`, height: 700 },
  { name: 'child-page-jesse', path: `/child/${JESSE}?name=Jesse%20Morgan`, height: 700 },
  { name: 'records-family', path: `/child/${RILEY}?name=Riley%20Morgan`, height: 700, scroll: 2000 },
];
