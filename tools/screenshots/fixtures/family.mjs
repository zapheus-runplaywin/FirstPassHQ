// A parent's Family tab and a child's page (HQ redesign item 4, 25 November 2026).
// Reuses record-access.mjs's parent, so run with MODE=home. Riley is quiet apart
// from two changes; Jesse has a consent to give and medical details to add.
// Shots: family-guardian (/family), child-page (/child/<Riley>), child-page-jesse.
// Each child is in their own squad, with training tomorrow (Riley) and in three
// days (Jesse), and Riley checks in most days.
// Sample people only.
import * as base from './record-access.mjs';
import { thunderProfile } from './thunder-club.mjs';

export const ics = base.ics;
export const user = base.user;

const RILEY = '00000000-0000-0000-0000-000000000009';
const JESSE = '00000000-0000-0000-0000-000000000010';
const children = [
  { athlete_id: RILEY, full_name: 'Riley Morgan', data: true, health: true, publish: false, can_consent: true },
  { athlete_id: JESSE, full_name: 'Jesse Morgan', data: false, health: true, publish: false, can_consent: true },
];

const squad = (n, name) => ({ id: `00000000-0000-0000-0000-000000000${n}`, name, sort_order: n, kind: 'squad', season: 2026, squad_id: null });
const RILEY_SQUAD = squad(101, '17 & Under Squad');
const JESSE_SQUAD = squad(102, '13 & Under Squad');
const pad = (n) => String(n).padStart(2, '0');
const isoDay = (days) => { const d = new Date(Date.now() + days * 86400000); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const training = (group, days) => ({
  id: `00000000-0000-0000-0000-000000000${group.sort_order + 200}`, team_id: group.id, team_name: group.name, team_kind: 'squad', kind: 'training', title: 'Training',
  starts_at: new Date(`${isoDay(days)}T18:00:00+08:00`).toISOString(), ends_at: new Date(`${isoDay(days)}T19:30:00+08:00`).toISOString(), all_day: false,
  day: isoDay(days), end_day: isoDay(days), start_time: '18:00:00', end_time: '19:30:00', location: 'Court 3', note: null, staff_only: false, series_id: null,
  cancelled_at: null, cancelled_by_name: null, created_by_name: 'Jordan Ellis', can_manage: false,
});

export const clubProfile = { ...thunderProfile, features: { ...thunderProfile.features, teamEvents: true } };

export function handle(req) {
  const table = req.path.replace('/rest/v1/', '');
  if (table === 'team_members') return [RILEY_SQUAD, JESSE_SQUAD].map((team) => ({ team_role: 'guardian', coach_title: null, selection: null, team }));
  if (table === 'rpc/team_roster') return [{ profile_id: req.body?.p_team_id === RILEY_SQUAD.id ? RILEY : JESSE, full_name: null, team_role: 'athlete', coach_title: null, selection: null, temporary_until: null }];
  if (table === 'rpc/team_events_between') return [training(RILEY_SQUAD, 1), training(JESSE_SQUAD, 3)];
  if (table === 'check_ins') return [0, 1, 3, 4, 6].map((ago) => ({ athlete_id: RILEY, day: isoDay(-ago) }));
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
